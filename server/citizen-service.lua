MtaTabletCitizens = {}

function MtaTabletCitizens.getPlayerByCharId(charId)
    local targetId = tonumber(charId)
    if not targetId or targetId <= 0 then
        return nil
    end
    for _, player in ipairs(getElementsByType("player")) do
        if tonumber(getElementData(player, "char:id")) == targetId then
            return player
        end
    end
    return nil
end

function MtaTabletCitizens.resolveCustodyStatus(charRow, onlinePlayer)
    local validOnline = MtaTabletUtils.isValidPlayer(onlinePlayer)
    local isAdminJail = (validOnline and tonumber(getElementData(onlinePlayer, "adminjail")) == 1)
        or (charRow and tonumber(charRow.adminjail) == 1)
    if isAdminJail then
        local remaining = (validOnline and tonumber(getElementData(onlinePlayer, "jail:remaining")))
            or (charRow and tonumber(charRow.adminjail_remaining))
            or 0
        local reason = (validOnline and getElementData(onlinePlayer, "adminjail:reason"))
            or (charRow and charRow.adminjail_reason)
            or ""
        return "admin_jail", math.max(0, math.floor(remaining)), MtaTabletUtils.sanitizeText(reason, 180)
    end
    local isPoliceJail = (validOnline and (tonumber(getElementData(onlinePlayer, "jailed")) == 1 or getElementData(onlinePlayer, "player:preso") == true))
        or (charRow and tonumber(charRow.jailed) == 1)
    if isPoliceJail then
        local remaining = (validOnline and tonumber(getElementData(onlinePlayer, "jailed:remaining")))
            or (charRow and tonumber(charRow.jailed_remaining))
            or 0
        local reason = (validOnline and getElementData(onlinePlayer, "jailed:reason"))
            or (charRow and charRow.jailed_reason)
            or ""
        return "police_jail", math.max(0, math.floor(remaining)), MtaTabletUtils.sanitizeText(reason, 180)
    end
    return "free", 0, ""
end

local function buildCitizenSummary(row, vehiclesCountOverride)
    local charId = tonumber(row.id) or 0
    local onlinePlayer = MtaTabletCitizens.getPlayerByCharId(charId)
    local isOnline = onlinePlayer ~= nil or tonumber(row.online) == 1
    local licenses = MtaTabletUtils.parseLicenseFlags(row.License)
    local custodyStatus, jailMinutesRemaining, jailReason = MtaTabletCitizens.resolveCustodyStatus(row, onlinePlayer)
    local isVip = onlinePlayer ~= nil and MtaTabletIntegrations.isPlayerVip(onlinePlayer) or false
    local vehiclesCount = tonumber(vehiclesCountOverride) or tonumber(row.vehicles) or 0
    return {
        id = charId,
        name = MtaTabletUtils.sanitizeText(row.charname or ("Cidadão #" .. tostring(charId)), 64),
        online = isOnline,
        job = MtaTabletUtils.formatJobName(row.job),
        vehiclesCount = vehiclesCount,
        hasDriverLicense = licenses.driver,
        hasWeaponLicense = licenses.weapon,
        isVip = isVip,
        custodyStatus = custodyStatus,
        jailMinutesRemaining = jailMinutesRemaining,
        jailReason = jailReason,
    }
end

function MtaTabletCitizens.searchCitizens(officer, queryText)
    if not MtaTabletUtils.isValidPlayer(officer) then
        return
    end
    local cleanQuery = MtaTabletUtils.sanitizeText(queryText, 64)
    if cleanQuery == "" then
        MtaTabletUtils.sendFeedback(officer, false, "Informe um ID numérico ou nome para consultar.")
        return
    end
    local numericId = cleanQuery:match("^%d+$") and tonumber(cleanQuery) or nil
    if numericId and numericId > 0 then
        MtaTabletDB.queryAsync(function(rows)
            if not MtaTabletUtils.isValidPlayer(officer) then
                return
            end
            local row = type(rows) == "table" and rows[1] or nil
            if not row or not tonumber(row.id) then
                triggerClientEvent(officer, "mta_tablet:receiveSearchResults", officer, {})
                triggerClientEvent(officer, "mta_tablet:receiveDossier", officer, false)
                MtaTabletUtils.sendFeedback(officer, false, "Nenhum cidadão encontrado.")
                return
            end
            local summary = buildCitizenSummary(row)
            triggerClientEvent(officer, "mta_tablet:receiveSearchResults", officer, { summary })
            MtaTabletCitizens.fetchFullDossier(officer, summary.id)
        end, "SELECT c.id, c.charname, c.License, c.playedTime, c.job, c.adminjail, c.adminjail_reason, c.adminjail_remaining, c.jailed, c.jailed_reason, c.jailed_remaining, a.online, (SELECT COUNT(*) FROM vehicle v WHERE v.owner = c.id) AS vehicles FROM characters c LEFT JOIN accounts a ON c.id = a.id WHERE c.id = ? LIMIT 1", numericId)
        return
    end
    if #cleanQuery < 2 then
        MtaTabletUtils.sendFeedback(officer, false, "Digite pelo menos 2 caracteres para buscar por nome.")
        return
    end
    MtaTabletDB.queryAsync(function(rows)
        if not MtaTabletUtils.isValidPlayer(officer) then
            return
        end
        local results = {}
        if type(rows) == "table" then
            for _, row in ipairs(rows) do
                if row and tonumber(row.id) then
                    table.insert(results, buildCitizenSummary(row))
                end
            end
        end
        triggerClientEvent(officer, "mta_tablet:receiveSearchResults", officer, results)
        if #results == 1 then
            MtaTabletCitizens.fetchFullDossier(officer, results[1].id)
        elseif #results == 0 then
            MtaTabletUtils.sendFeedback(officer, false, "Nenhum cidadão encontrado.")
        end
    end, "SELECT c.id, c.charname, c.License, c.playedTime, c.job, c.adminjail, c.adminjail_reason, c.adminjail_remaining, c.jailed, c.jailed_reason, c.jailed_remaining, a.online, (SELECT COUNT(*) FROM vehicle v WHERE v.owner = c.id) AS vehicles FROM characters c LEFT JOIN accounts a ON c.id = a.id WHERE c.charname LIKE ? ORDER BY a.online DESC, c.id ASC LIMIT 12", "%" .. cleanQuery .. "%")
end

function MtaTabletCitizens.fetchFullDossier(officer, charId)
    if not MtaTabletUtils.isValidPlayer(officer) then
        return
    end
    local targetId = tonumber(charId)
    if not targetId or targetId <= 0 then
        MtaTabletUtils.sendFeedback(officer, false, "ID de cidadão inválido.")
        return
    end
    local state = {
        remaining = 4,
        charRow = nil,
        vehicles = {},
        fines = {},
        records = {},
    }
    local function finalizeIfReady()
        state.remaining = state.remaining - 1
        if state.remaining > 0 then
            return
        end
        if not MtaTabletUtils.isValidPlayer(officer) then
            return
        end
        if not state.charRow or not tonumber(state.charRow.id) then
            triggerClientEvent(officer, "mta_tablet:receiveDossier", officer, false)
            MtaTabletUtils.sendFeedback(officer, false, "Nenhum cidadão encontrado.")
            return
        end
        local rgInfo = MtaTabletUtils.parseRgInfo(state.charRow.inforg)
        local lastRecord = MtaTabletUtils.sanitizeText(state.charRow.data or "", 64)
        local summary = buildCitizenSummary(state.charRow, #state.vehicles)
        local dossier = {
            citizen = summary,
            rg = {
                documentNumber = rgInfo.documentNumber,
                issueDate = rgInfo.issueDate,
                lastRecord = lastRecord ~= "" and lastRecord or "—",
                gender = MtaTabletUtils.formatGender(state.charRow.gender),
                nationality = "Brasileiro",
                city = "Los Santos",
                playedMinutes = tonumber(state.charRow.playedTime) or 0,
            },
            vehicles = state.vehicles,
            fines = state.fines,
            records = state.records,
        }
        triggerClientEvent(officer, "mta_tablet:receiveDossier", officer, dossier)
    end
    MtaTabletDB.queryAsync(function(rows)
        if type(rows) == "table" and rows[1] and tonumber(rows[1].id) then
            state.charRow = rows[1]
        end
        finalizeIfReady()
    end, "SELECT c.id, c.charname, c.License, c.playedTime, c.job, c.gender, c.inforg, c.data, c.adminjail, c.adminjail_reason, c.adminjail_remaining, c.jailed, c.jailed_reason, c.jailed_remaining, a.online FROM characters c LEFT JOIN accounts a ON c.id = a.id WHERE c.id = ? LIMIT 1", targetId)
    MtaTabletDB.queryAsync(function(rows)
        if type(rows) == "table" then
            for _, row in ipairs(rows) do
                if row and tonumber(row.id) then
                    local meta = MtaTabletIntegrations.getVehicleMetadata(row.model)
                    local plate = MtaTabletUtils.sanitizeText(row.plate or "", 24)
                    table.insert(state.vehicles, {
                        id = tonumber(row.id) or 0,
                        model = tonumber(row.model) or 0,
                        realName = meta.realName,
                        plate = plate ~= "" and plate or Config.Fines.defaultPlate,
                        estimatedValue = meta.estimatedValue,
                        rgb = MtaTabletUtils.parseVehicleRgb(row.color),
                    })
                end
            end
        end
        finalizeIfReady()
    end, "SELECT id, model, plate, color FROM vehicle WHERE owner = ? ORDER BY id ASC", targetId)
    MtaTabletDB.queryAsync(function(rows)
        if type(rows) == "table" then
            for _, row in ipairs(rows) do
                if row and tonumber(row.id) then
                    local issuer = MtaTabletUtils.sanitizeText(row.drvv or "", 64)
                    local plate = MtaTabletUtils.sanitizeText(row.placa or "", 24)
                    table.insert(state.fines, {
                        id = tonumber(row.id) or 0,
                        issuer = issuer ~= "" and issuer or "Sistema",
                        ownerId = tonumber(row.dono) or targetId,
                        citizenName = MtaTabletUtils.sanitizeText(row.nome or "", 64),
                        reason = MtaTabletUtils.sanitizeText(row.motivo or "", 180),
                        plate = plate ~= "" and plate or Config.Fines.defaultPlate,
                        amount = tonumber(row.valor) or 0,
                    })
                end
            end
        end
        finalizeIfReady()
    end, "SELECT id, drvv, dono, motivo, placa, valor, nome FROM multas WHERE dono = ? ORDER BY id DESC", targetId)
    MtaTabletDB.queryAsync(function(rows)
        if type(rows) == "table" then
            for _, row in ipairs(rows) do
                if row and tonumber(row.id) then
                    local officerName = MtaTabletUtils.sanitizeText(row.officer or "", 64)
                    table.insert(state.records, {
                        id = tonumber(row.id) or 0,
                        userId = tonumber(row.userid) or targetId,
                        prisonTime = tonumber(row.prisontime) or 0,
                        articles = MtaTabletUtils.sanitizeText(row.artigos or "", 120),
                        description = MtaTabletUtils.sanitizeText(row.description or "", 255),
                        officer = officerName ~= "" and officerName or "Sistema",
                        citizenName = MtaTabletUtils.sanitizeText(row.name or "", 64),
                    })
                end
            end
        end
        finalizeIfReady()
    end, "SELECT id, userid, prisontime, artigos, description, officer, name FROM antecedentes WHERE userid = ? ORDER BY id DESC", targetId)
end

function MtaTabletCitizens.getNearbyPlayers(officer)
    if not MtaTabletUtils.isValidPlayer(officer) then
        return
    end
    local ox, oy, oz = getElementPosition(officer)
    local officerInterior = getElementInterior(officer)
    local officerDimension = getElementDimension(officer)
    local maxDist = tonumber(Config.Radar.nearbyRadiusMeters) or 15
    local includeSelf = Config.Radar.includeSelf == true
    local nearby = {}
    for _, player in ipairs(getElementsByType("player")) do
        if player ~= officer or includeSelf then
            local charId = tonumber(getElementData(player, "char:id"))
            if charId and charId > 0 and getElementInterior(player) == officerInterior and getElementDimension(player) == officerDimension then
                local px, py, pz = getElementPosition(player)
                local dist = getDistanceBetweenPoints3D(ox, oy, oz, px, py, pz)
                if dist <= maxDist then
                    local vehicle = getPedOccupiedVehicle(player)
                    local vehiclePlate = nil
                    if vehicle and isElement(vehicle) then
                        local rawPlate = MtaTabletUtils.sanitizeText(getVehiclePlateText(vehicle) or "", 24)
                        if rawPlate ~= "" then
                            vehiclePlate = rawPlate
                        end
                    end
                    local handcuffVal = getElementData(player, "algemado")
                    local isHandcuffed = handcuffVal == true or tonumber(handcuffVal) == 1
                    local custodyStatus = MtaTabletCitizens.resolveCustodyStatus(nil, player)
                    local playerName = MtaTabletUtils.sanitizeText(getElementData(player, "char:name") or getPlayerName(player), 64)
                    table.insert(nearby, {
                        charId = charId,
                        name = playerName,
                        distance = math.floor(dist + 0.5),
                        isHandcuffed = isHandcuffed,
                        custodyStatus = custodyStatus,
                        vehiclePlate = vehiclePlate,
                    })
                end
            end
        end
    end
    table.sort(nearby, function(a, b)
        return a.distance < b.distance
    end)
    triggerClientEvent(officer, "mta_tablet:receiveNearby", officer, nearby)
end

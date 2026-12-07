MtaTabletFines = {}

function MtaTabletFines.issueFine(officer, targetCharId, plate, amount, reason)
    if not MtaTabletUtils.isValidPlayer(officer) or not MtaTabletPerms.isAuthorized(officer) then
        return
    end
    if not Config.Fines or not Config.Fines.allowIssueFine then
        MtaTabletUtils.sendFeedback(officer, false, "Emissão de multas desativada na configuração.", "issueFine")
        return
    end
    local targetId = tonumber(targetCharId)
    if not targetId or targetId <= 0 then
        MtaTabletUtils.sendFeedback(officer, false, "Selecione um cidadão válido.", "issueFine")
        return
    end
    local fineAmount = math.floor(tonumber(amount) or 0)
    local minAmount = tonumber(Config.Fines.minAmount) or 100
    local maxAmount = tonumber(Config.Fines.maxAmount) or 250000
    if fineAmount < minAmount or fineAmount > maxAmount then
        MtaTabletUtils.sendFeedback(officer, false, "O valor da multa deve estar entre R$ " .. tostring(minAmount) .. " e R$ " .. tostring(maxAmount) .. ".", "issueFine")
        return
    end
    local cleanReason = MtaTabletUtils.sanitizeText(reason, 160)
    if cleanReason == "" then
        MtaTabletUtils.sendFeedback(officer, false, "Informe o motivo da autuação.", "issueFine")
        return
    end
    local cleanPlate = string.upper(MtaTabletUtils.sanitizeText(plate, 20))
    if cleanPlate == "" then
        cleanPlate = Config.Fines.defaultPlate or "SEM-PLACA"
    end
    local officerName = MtaTabletUtils.sanitizeText(getElementData(officer, "char:name") or getPlayerName(officer), 64)
    MtaTabletDB.queryAsync(function(rows)
        if not MtaTabletUtils.isValidPlayer(officer) then
            return
        end
        local row = type(rows) == "table" and rows[1] or nil
        if not row or not tonumber(row.id) then
            MtaTabletUtils.sendFeedback(officer, false, "Cidadão não encontrado no banco de dados.", "issueFine")
            return
        end
        local citizenName = MtaTabletUtils.sanitizeText(row.charname or ("Cidadão #" .. tostring(targetId)), 64)
        MtaTabletDB.queryAsync(function(insertResult)
            if not MtaTabletUtils.isValidPlayer(officer) then
                return
            end
            if insertResult == nil then
                MtaTabletUtils.sendFeedback(officer, false, "Falha ao registrar multa no banco de dados.", "issueFine")
                return
            end
            local onlineTarget = MtaTabletCitizens.getPlayerByCharId(targetId)
            if onlineTarget then
                outputChatBox(
                    Config.General.chatTag .. "Você recebeu uma multa de R$ " .. tostring(fineAmount) .. " (" .. cleanPlate .. ") — " .. cleanReason,
                    onlineTarget,
                    255,
                    255,
                    255,
                    true
                )
                MtaTabletIntegrations.notifyPlayer(
                    onlineTarget,
                    "Autuação Policial",
                    "Multa de R$ " .. tostring(fineAmount) .. " aplicada por " .. officerName .. ".",
                    "info"
                )
                MtaTabletIntegrations.refreshOnlineFines(onlineTarget)
            end
            MtaTabletIntegrations.logAnalyticsEvent(onlineTarget or officer, "fine_issued", {
                targetCharId = targetId,
                amount = fineAmount,
                plate = cleanPlate,
                reason = cleanReason,
            })
            MtaTabletUtils.sendFeedback(officer, true, "Autuação de R$ " .. tostring(fineAmount) .. " emitida para " .. citizenName .. ".", "issueFine")
            MtaTabletCitizens.fetchFullDossier(officer, targetId)
        end, "INSERT INTO multas SET drvv = ?, dono = ?, motivo = ?, placa = ?, valor = ?, nome = ?", officerName, targetId, cleanReason, cleanPlate, fineAmount, citizenName)
    end, "SELECT id, charname FROM characters WHERE id = ? LIMIT 1", targetId)
end

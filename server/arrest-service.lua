MtaTabletArrest = {}

local activeJailTimers = {}

local function killTargetJailTimer(targetPlayer)
    local timer = activeJailTimers[targetPlayer]
    if timer and isTimer(timer) then
        killTimer(timer)
    end
    activeJailTimers[targetPlayer] = nil
end

local function releasePlayerFromJail(targetPlayer, releasedByOfficer)
    if not MtaTabletUtils.isValidPlayer(targetPlayer) then
        return
    end
    killTargetJailTimer(targetPlayer)
    setElementData(targetPlayer, "player:preso", false)
    setElementData(targetPlayer, "adminjail", 0)
    setElementData(targetPlayer, "adminjail:theTimer", 0)
    setElementData(targetPlayer, "adminjail:reason", "")
    setElementData(targetPlayer, "jail:startedAt", "")
    setElementData(targetPlayer, "jail:total", 0)
    setElementData(targetPlayer, "adminjail:admin", "")
    setElementData(targetPlayer, "adminjail:adminSerial", "")
    setElementData(targetPlayer, "jail:remaining", 0)
    setElementData(targetPlayer, "jail:elapsed", 0)
    setElementData(targetPlayer, "jailed", 0)
    setElementData(targetPlayer, "jailed:remaining", 0)
    local targetCharId = tonumber(getElementData(targetPlayer, "char:id"))
    if targetCharId and targetCharId > 0 then
        MtaTabletDB.exec(
            "UPDATE characters SET adminjail = 0, adminjail_reason = '', adminjail_remaining = 0, adminjail_total = 0, adminjail_admin = '', adminjail_adminSerial = '', jailed = 0, jailed_reason = '', jailed_remaining = 0, jailed_total = 0 WHERE id = ?",
            targetCharId
        )
    end
    local releasePos = Config.Arrest.releasePosition
    setElementInterior(targetPlayer, 0)
    setElementDimension(targetPlayer, 0)
    setElementPosition(targetPlayer, releasePos[1], releasePos[2], releasePos[3])
    outputChatBox(Config.General.chatTag .. "Sua pena foi concluída e você foi liberado.", targetPlayer, 255, 255, 255, true)
    if MtaTabletUtils.isValidPlayer(releasedByOfficer) and targetCharId and targetCharId > 0 then
        MtaTabletCitizens.fetchFullDossier(releasedByOfficer, targetCharId)
    end
end

local function tickJailSentence(targetPlayer)
    if not MtaTabletUtils.isValidPlayer(targetPlayer) then
        killTargetJailTimer(targetPlayer)
        return
    end
    if tonumber(getElementData(targetPlayer, "adminjail")) ~= 1 then
        killTargetJailTimer(targetPlayer)
        return
    end
    local remaining = tonumber(getElementData(targetPlayer, "jail:remaining")) or 0
    local elapsed = tonumber(getElementData(targetPlayer, "jail:elapsed")) or 0
    if remaining <= 1 then
        releasePlayerFromJail(targetPlayer, nil)
        return
    end
    local nextRemaining = remaining - 1
    local nextElapsed = elapsed + 1
    setElementData(targetPlayer, "jail:remaining", nextRemaining)
    setElementData(targetPlayer, "adminjail:theTimer", nextRemaining)
    setElementData(targetPlayer, "jail:elapsed", nextElapsed)
    local targetCharId = tonumber(getElementData(targetPlayer, "char:id"))
    if targetCharId and targetCharId > 0 then
        MtaTabletDB.exec("UPDATE characters SET adminjail_remaining = ? WHERE id = ?", nextRemaining, targetCharId)
    end
end

function MtaTabletArrest.arrestCitizen(officer, targetCharId, rawMinutes, articles, description)
    if not MtaTabletUtils.isValidPlayer(officer) or not MtaTabletPerms.isAuthorized(officer) then
        return
    end
    local targetId = tonumber(targetCharId)
    if not targetId or targetId <= 0 then
        MtaTabletUtils.sendFeedback(officer, false, "Selecione um cidadão válido.", "arrestCitizen")
        return
    end
    local targetPlayer = MtaTabletCitizens.getPlayerByCharId(targetId)
    if not targetPlayer then
        MtaTabletUtils.sendFeedback(officer, false, "O cidadão precisa estar online para ser recolhido.", "arrestCitizen")
        return
    end
    local minutes = MtaTabletUtils.clampNumber(
        math.floor(tonumber(rawMinutes) or 0),
        Config.Arrest.minMinutes,
        Config.Arrest.maxMinutes
    )
    if not minutes or minutes <= 0 then
        MtaTabletUtils.sendFeedback(officer, false, "Informe um tempo de prisão válido.", "arrestCitizen")
        return
    end
    local cleanArticles = MtaTabletUtils.sanitizeText(articles, 120)
    local cleanDescription = MtaTabletUtils.sanitizeText(description, 255)
    if cleanArticles == "" or cleanDescription == "" then
        MtaTabletUtils.sendFeedback(officer, false, "Informe os artigos e a descrição da ocorrência.", "arrestCitizen")
        return
    end
    local isVip = MtaTabletIntegrations.isPlayerVip(targetPlayer)
    local appliedMinutes = minutes
    if isVip then
        local factor = tonumber(Config.Arrest.vipDiscountFactor) or 0.5
        appliedMinutes = math.max(1, math.floor(minutes * factor))
    end
    local officerName = MtaTabletUtils.sanitizeText(getElementData(officer, "char:name") or getPlayerName(officer), 64)
    local targetName = MtaTabletUtils.sanitizeText(getElementData(targetPlayer, "char:name") or getPlayerName(targetPlayer), 64)
    local officerSerial = getPlayerSerial(officer) or ""
    local fullReason = cleanArticles .. " — " .. cleanDescription
    local timestamp = os.date("%Y-%m-%d %H:%M:%S")
    killTargetJailTimer(targetPlayer)
    setElementData(targetPlayer, "player:preso", true)
    setElementData(targetPlayer, "algemado", false)
    if Config.Arrest.clearDirtyMoney then
        setElementData(targetPlayer, "char:moneysujo", 0)
    end
    if isPedInVehicle(targetPlayer) then
        removePedFromVehicle(targetPlayer)
    end
    fadeCamera(targetPlayer, false, 0.5)
    setElementFrozen(targetPlayer, true)
    setTimer(function(p)
        if MtaTabletUtils.isValidPlayer(p) then
            setElementFrozen(p, false)
            fadeCamera(p, true, 0.5)
        end
    end, 1200, 1, targetPlayer)
    MtaTabletIntegrations.notifyPrisonOverlay(targetPlayer, officer, fullReason, appliedMinutes)
    MtaTabletIntegrations.confiscateItems(targetPlayer)
    local cells = Config.Arrest.cellPositions
    local cell = cells[math.random(1, #cells)]
    setElementInterior(targetPlayer, 0)
    setElementDimension(targetPlayer, 0)
    setElementPosition(targetPlayer, cell[1], cell[2], cell[3])
    setElementData(targetPlayer, "adminjail", 1)
    setElementData(targetPlayer, "adminjail:theTimer", appliedMinutes)
    setElementData(targetPlayer, "adminjail:reason", fullReason)
    setElementData(targetPlayer, "jail:startedAt", timestamp)
    setElementData(targetPlayer, "jail:total", appliedMinutes)
    setElementData(targetPlayer, "adminjail:admin", officerName)
    setElementData(targetPlayer, "adminjail:adminSerial", officerSerial)
    setElementData(targetPlayer, "jail:remaining", appliedMinutes)
    setElementData(targetPlayer, "jail:elapsed", 0)
    MtaTabletDB.exec(
        "UPDATE characters SET adminjail = 1, adminjail_reason = ?, adminjail_remaining = ?, adminjail_total = ?, adminjail_admin = ?, adminjail_adminSerial = ? WHERE id = ?",
        fullReason,
        appliedMinutes,
        appliedMinutes,
        officerName,
        officerSerial,
        targetId
    )
    MtaTabletDB.queryAsync(function()
        if MtaTabletUtils.isValidPlayer(officer) then
            MtaTabletCitizens.fetchFullDossier(officer, targetId)
        end
    end, "INSERT INTO antecedentes (userid, prisontime, artigos, description, officer, name) VALUES (?, ?, ?, ?, ?, ?)", targetId, appliedMinutes, cleanArticles, cleanDescription, officerName, targetName)
    if Config.Arrest.useTimeCountdown then
        activeJailTimers[targetPlayer] = setTimer(tickJailSentence, 60000, 0, targetPlayer)
    end
    if Config.Arrest.useBoxGpsOnArrest then
        MtaTabletIntegrations.setBoxDeliveryGps(targetPlayer)
    end
    outputChatBox(
        Config.General.chatTag .. "Você foi preso por " .. officerName .. " (" .. tostring(appliedMinutes) .. " min) — " .. cleanArticles,
        targetPlayer,
        255,
        255,
        255,
        true
    )
    MtaTabletIntegrations.logAnalyticsEvent(officer, "player_arrested", {
        targetCharId = targetId,
        minutes = appliedMinutes,
        articles = cleanArticles,
        isVip = isVip,
    })
    MtaTabletUtils.sendFeedback(officer, true, targetName .. " recolhido por " .. tostring(appliedMinutes) .. " min.", "arrestCitizen")
end

function MtaTabletArrest.releaseCitizen(officer, targetCharId)
    if not MtaTabletUtils.isValidPlayer(officer) or not MtaTabletPerms.isAuthorized(officer) then
        return
    end
    local targetId = tonumber(targetCharId)
    if not targetId or targetId <= 0 then
        MtaTabletUtils.sendFeedback(officer, false, "Selecione um cidadão válido.", "releaseCitizen")
        return
    end
    MtaTabletPerms.fetchLeaderStatus(officer, function(canRelease)
        if not MtaTabletUtils.isValidPlayer(officer) then
            return
        end
        if not canRelease then
            MtaTabletUtils.sendFeedback(officer, false, "Apenas comando ou administração pode conceder alvará de soltura.", "releaseCitizen")
            return
        end
        local onlineTarget = MtaTabletCitizens.getPlayerByCharId(targetId)
        if onlineTarget then
            releasePlayerFromJail(onlineTarget, officer)
            local targetName = MtaTabletUtils.sanitizeText(getElementData(onlineTarget, "char:name") or getPlayerName(onlineTarget), 64)
            MtaTabletIntegrations.logAnalyticsEvent(officer, "player_released", {
                targetCharId = targetId,
                online = true,
            })
            MtaTabletUtils.sendFeedback(officer, true, "Alvará de soltura cumprido para " .. targetName .. ".", "releaseCitizen")
            return
        end
        MtaTabletDB.queryAsync(function(result)
            if not MtaTabletUtils.isValidPlayer(officer) then
                return
            end
            if result == nil then
                MtaTabletUtils.sendFeedback(officer, false, "Falha ao atualizar situação prisional no banco de dados.", "releaseCitizen")
                return
            end
            MtaTabletIntegrations.logAnalyticsEvent(officer, "player_released", {
                targetCharId = targetId,
                online = false,
            })
            MtaTabletUtils.sendFeedback(officer, true, "Alvará de soltura cumprido no banco de dados.", "releaseCitizen")
            MtaTabletCitizens.fetchFullDossier(officer, targetId)
        end, "UPDATE characters SET adminjail = 0, adminjail_reason = '', adminjail_remaining = 0, adminjail_total = 0, adminjail_admin = '', adminjail_adminSerial = '', jailed = 0, jailed_reason = '', jailed_remaining = 0, jailed_total = 0 WHERE id = ?", targetId)
    end)
end

addEventHandler("onPlayerQuit", root, function()
    killTargetJailTimer(source)
end)

addEventHandler("onResourceStop", resourceRoot, function()
    for player, timer in pairs(activeJailTimers) do
        if isTimer(timer) then
            killTimer(timer)
        end
        activeJailTimers[player] = nil
    end
end)

local rateLimitBuckets = {}

local function isRateLimited(player, actionKey)
    local cooldownMs = (Config.RateLimits and tonumber(Config.RateLimits[actionKey])) or 300
    if cooldownMs <= 0 then
        return false
    end
    local bucket = rateLimitBuckets[player]
    if not bucket then
        bucket = {}
        rateLimitBuckets[player] = bucket
    end
    local now = getTickCount()
    local last = bucket[actionKey] or 0
    if now - last < cooldownMs then
        return true
    end
    bucket[actionKey] = now
    return false
end

local function handleToggleRequest(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return
    end
    if not MtaTabletPerms.isAuthorized(player) then
        return
    end
    if isRateLimited(player, "requestOpen") then
        return
    end
    triggerClientEvent(player, "mta_tablet:togglePanel", player)
end

function openTablet(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return false
    end
    if not MtaTabletPerms.isAuthorized(player) then
        return false
    end
    triggerClientEvent(player, "mta_tablet:togglePanel", player)
    return true
end

function isAuthorized(player)
    return MtaTabletPerms.isAuthorized(player)
end

local function bindPlayerToggleKey(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return
    end
    local key = (Config.Keys and Config.Keys.toggleKey) or "n"
    unbindKey(player, key, "down", handleToggleRequest)
    bindKey(player, key, "down", handleToggleRequest)
end

local function unbindPlayerToggleKey(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return
    end
    local key = (Config.Keys and Config.Keys.toggleKey) or "n"
    unbindKey(player, key, "down", handleToggleRequest)
end

local function sendSession(officer)
    if not MtaTabletUtils.isValidPlayer(officer) or not MtaTabletPerms.isAuthorized(officer) then
        return
    end
    MtaTabletPerms.fetchLeaderStatus(officer, function(isLeader)
        if not MtaTabletUtils.isValidPlayer(officer) or not MtaTabletPerms.isAuthorized(officer) then
            return
        end
        local session = {
            officer = {
                charId = tonumber(getElementData(officer, "char:id")) or 0,
                name = MtaTabletUtils.sanitizeText(getElementData(officer, "char:name") or getPlayerName(officer), 64),
                isLeader = isLeader == true,
                canRelease = isLeader == true,
                rankLabel = MtaTabletPerms.getOfficerRankLabel(officer, isLeader == true),
            },
            penalCode = Config.PenalCode,
            config = {
                brandTitle = Config.General.brandTitle,
                brandSubtitle = Config.General.brandSubtitle,
                nearbyRadiusMeters = Config.Radar.nearbyRadiusMeters,
                allowIssueFine = Config.Fines.allowIssueFine,
                minFineAmount = Config.Fines.minAmount,
                maxFineAmount = Config.Fines.maxAmount,
                defaultPlate = Config.Fines.defaultPlate,
                minArrestMinutes = Config.Arrest.minMinutes,
                maxArrestMinutes = Config.Arrest.maxMinutes,
                vipDiscountFactor = Config.Arrest.vipDiscountFactor,
            },
        }
        triggerClientEvent(officer, "mta_tablet:receiveSession", officer, session)
    end)
end

addEventHandler("onResourceStart", resourceRoot, function()
    for _, player in ipairs(getElementsByType("player")) do
        local account = getPlayerAccount(player)
        if account and not isGuestAccount(account) then
            bindPlayerToggleKey(player)
        end
    end
end)

addEventHandler("onResourceStop", resourceRoot, function()
    for _, player in ipairs(getElementsByType("player")) do
        unbindPlayerToggleKey(player)
    end
    rateLimitBuckets = {}
end)

addEventHandler("onPlayerLogin", root, function()
    bindPlayerToggleKey(source)
end)

addEventHandler("onPlayerLogout", root, function()
    unbindPlayerToggleKey(source)
    rateLimitBuckets[source] = nil
end)

addEventHandler("onPlayerQuit", root, function()
    rateLimitBuckets[source] = nil
end)

addEvent("mta_tablet:requestOpen", true)
addEventHandler("mta_tablet:requestOpen", root, function()
    if not MtaTabletUtils.isValidPlayer(client) then
        return
    end
    if isRateLimited(client, "requestOpen") then
        return
    end
    if not MtaTabletPerms.isAuthorized(client) then
        outputChatBox(Config.General.chatTag .. "Você não possui autorização para acessar o terminal policial.", client, 255, 255, 255, true)
        return
    end
    triggerClientEvent(client, "mta_tablet:togglePanel", client)
end)

addEvent("mta_tablet:panelClosed", true)
addEventHandler("mta_tablet:panelClosed", root, function()
    if not MtaTabletUtils.isValidPlayer(client) then
        return
    end
    local bucket = rateLimitBuckets[client]
    if bucket then
        bucket.session = nil
        bucket.nearby = nil
    end
end)

addEvent("mta_tablet:requestSession", true)
addEventHandler("mta_tablet:requestSession", root, function()
    if not MtaTabletUtils.isValidPlayer(client) or not MtaTabletPerms.isAuthorized(client) then
        return
    end
    if isRateLimited(client, "session") then
        return
    end
    sendSession(client)
end)

addEvent("mta_tablet:searchCitizens", true)
addEventHandler("mta_tablet:searchCitizens", root, function(queryText)
    if not MtaTabletUtils.isValidPlayer(client) or not MtaTabletPerms.isAuthorized(client) then
        return
    end
    if isRateLimited(client, "search") then
        MtaTabletUtils.sendFeedback(client, false, "Aguarde um instante antes de realizar outra consulta.")
        return
    end
    MtaTabletCitizens.searchCitizens(client, queryText)
end)

addEvent("mta_tablet:loadDossier", true)
addEventHandler("mta_tablet:loadDossier", root, function(charId)
    if not MtaTabletUtils.isValidPlayer(client) or not MtaTabletPerms.isAuthorized(client) then
        return
    end
    if isRateLimited(client, "dossier") then
        return
    end
    MtaTabletCitizens.fetchFullDossier(client, charId)
end)

addEvent("mta_tablet:requestNearby", true)
addEventHandler("mta_tablet:requestNearby", root, function()
    if not MtaTabletUtils.isValidPlayer(client) or not MtaTabletPerms.isAuthorized(client) then
        return
    end
    if isRateLimited(client, "nearby") then
        return
    end
    MtaTabletCitizens.getNearbyPlayers(client)
end)

addEvent("mta_tablet:issueFine", true)
addEventHandler("mta_tablet:issueFine", root, function(targetCharId, plate, amount, reason)
    if not MtaTabletUtils.isValidPlayer(client) or not MtaTabletPerms.isAuthorized(client) then
        return
    end
    if isRateLimited(client, "issueFine") then
        MtaTabletUtils.sendFeedback(client, false, "Aguarde antes de emitir outra multa.", "issueFine")
        return
    end
    MtaTabletFines.issueFine(client, targetCharId, plate, amount, reason)
end)

addEvent("mta_tablet:arrestCitizen", true)
addEventHandler("mta_tablet:arrestCitizen", root, function(targetCharId, minutes, articles, description)
    if not MtaTabletUtils.isValidPlayer(client) or not MtaTabletPerms.isAuthorized(client) then
        return
    end
    if isRateLimited(client, "arrest") then
        MtaTabletUtils.sendFeedback(client, false, "Aguarde antes de registrar outra prisão.", "arrestCitizen")
        return
    end
    MtaTabletArrest.arrestCitizen(client, targetCharId, minutes, articles, description)
end)

addEvent("mta_tablet:releaseCitizen", true)
addEventHandler("mta_tablet:releaseCitizen", root, function(targetCharId)
    if not MtaTabletUtils.isValidPlayer(client) or not MtaTabletPerms.isAuthorized(client) then
        return
    end
    if isRateLimited(client, "release") then
        MtaTabletUtils.sendFeedback(client, false, "Aguarde antes de emitir outro alvará de soltura.", "releaseCitizen")
        return
    end
    MtaTabletArrest.releaseCitizen(client, targetCharId)
end)

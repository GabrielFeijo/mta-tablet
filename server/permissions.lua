MtaTabletPerms = {}

local function isPlayerInAnyAcl(accountName, aclList)
    if type(accountName) ~= "string" or accountName == "" or type(aclList) ~= "table" then
        return false
    end
    local objectName = "user." .. accountName
    for _, groupName in ipairs(aclList) do
        if type(groupName) == "string" and groupName ~= "" then
            local group = aclGetGroup(groupName)
            if group and isObjectInACLGroup(objectName, group) then
                return true
            end
        end
    end
    return false
end

function MtaTabletPerms.isAuthorized(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return false
    end
    local account = getPlayerAccount(player)
    if not account or isGuestAccount(account) then
        return false
    end
    local accountName = getAccountName(account)
    if isPlayerInAnyAcl(accountName, Config.Permissions.authorizedAcls) then
        return true
    end
    local dutyFaction = tonumber(getElementData(player, "char:dutyfaction"))
    for _, factionId in ipairs(Config.Permissions.authorizedFactions or {}) do
        if MtaTabletIntegrations.isPlayerInFaction(player, factionId) then
            return true
        end
        if dutyFaction ~= nil and dutyFaction == tonumber(factionId) then
            return true
        end
    end
    return false
end

function MtaTabletPerms.isLeaderOrAdmin(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return false
    end
    local account = getPlayerAccount(player)
    if not account or isGuestAccount(account) then
        return false
    end
    local accountName = getAccountName(account)
    if isPlayerInAnyAcl(accountName, Config.Permissions.leaderAcls) then
        return true
    end
    local adminLevel = tonumber(getElementData(player, "acc:admin")) or 0
    local minLevel = tonumber(Config.Permissions.minAdminLevelForRelease) or 5
    return adminLevel >= minLevel
end

function MtaTabletPerms.fetchLeaderStatus(player, callback)
    if type(callback) ~= "function" then
        return
    end
    if not MtaTabletUtils.isValidPlayer(player) then
        callback(false)
        return
    end
    if MtaTabletPerms.isLeaderOrAdmin(player) then
        callback(true)
        return
    end
    local charId = tonumber(getElementData(player, "char:id"))
    if not charId or charId <= 0 then
        callback(false)
        return
    end
    local factions = Config.Permissions.authorizedFactions or {}
    local placeholders = {}
    local params = { charId }
    for _, factionId in ipairs(factions) do
        local fid = tonumber(factionId)
        if fid then
            table.insert(placeholders, "?")
            table.insert(params, fid)
        end
    end
    if #placeholders == 0 then
        callback(false)
        return
    end
    local query = "SELECT isLeader FROM groupattach WHERE characterID = ? AND groupID IN (" .. table.concat(placeholders, ", ") .. ")"
    MtaTabletDB.queryAsync(function(rows)
        if not MtaTabletUtils.isValidPlayer(player) or type(rows) ~= "table" then
            callback(false)
            return
        end
        for _, row in ipairs(rows) do
            if tonumber(row.isLeader) == 1 or row.isLeader == true then
                callback(true)
                return
            end
        end
        callback(false)
    end, query, unpack(params))
end

function MtaTabletPerms.getOfficerRankLabel(player, isLeaderOverride)
    local isLeader = isLeaderOverride
    if isLeader == nil then
        isLeader = MtaTabletPerms.isLeaderOrAdmin(player)
    end
    if isLeader then
        return "Comando / Liderança"
    end
    return "Agente Corporativo"
end

MtaTabletIntegrations = {}

local function resolveResourceName(key, fallback)
    if Config and Config.Resources and type(Config.Resources[key]) == "string" and Config.Resources[key] ~= "" then
        return Config.Resources[key]
    end
    return fallback
end

function MtaTabletIntegrations.isResourceRunning(name)
    if type(name) ~= "string" or name == "" then
        return false
    end
    local res = getResourceFromName(name)
    return res ~= false and getResourceState(res) == "running"
end

function MtaTabletIntegrations.isPlayerInFaction(player, factionId)
    if not MtaTabletUtils.isValidPlayer(player) then
        return false
    end
    local targetFaction = tonumber(factionId)
    if not targetFaction then
        return false
    end
    local dashboardRes = resolveResourceName("dashboard", "spc_dashboard")
    if Config.Integrations and Config.Integrations.useDashboardFactions and MtaTabletIntegrations.isResourceRunning(dashboardRes) then
        local ok, inFaction = pcall(function()
            return exports[dashboardRes]:isPlayerInFaction(player, targetFaction)
        end)
        if ok and inFaction == true then
            return true
        end
    end
    local dutyFaction = tonumber(getElementData(player, "char:dutyfaction"))
    return dutyFaction ~= nil and dutyFaction == targetFaction
end

function MtaTabletIntegrations.getVehicleMetadata(modelId)
    local model = tonumber(modelId) or 0
    local realName = ""
    local baseCost = 0
    local carshopRes = resolveResourceName("carshop", "spc_carshop")
    if Config.Integrations and Config.Integrations.useCarshop and MtaTabletIntegrations.isResourceRunning(carshopRes) and model > 0 then
        local okName, carshopName = pcall(function()
            return exports[carshopRes]:getVehicleRealName(model)
        end)
        if okName and type(carshopName) == "string" and carshopName ~= "" then
            realName = MtaTabletUtils.sanitizeText(carshopName, 80)
        end
        local okCost, carshopCost = pcall(function()
            return exports[carshopRes]:getVehicleShopCost(model)
        end)
        if okCost and tonumber(carshopCost) and tonumber(carshopCost) > 0 then
            baseCost = tonumber(carshopCost)
        end
    end
    if realName == "" and model > 0 then
        local gtaName = getVehicleNameFromModel(model)
        if type(gtaName) == "string" and gtaName ~= "" then
            realName = gtaName
        end
    end
    if realName == "" then
        realName = "Veículo #" .. tostring(model)
    end
    local ratio = (Config.Vehicles and tonumber(Config.Vehicles.estimatedValueRatio)) or 0.10
    local estimatedValue = math.max(0, math.floor(baseCost * ratio))
    return {
        realName = realName,
        baseCost = baseCost,
        estimatedValue = estimatedValue,
    }
end

function MtaTabletIntegrations.isPlayerVip(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return false
    end
    local vipData = getElementData(player, "VIP")
    if vipData == true or (tonumber(vipData) or 0) > 0 then
        return true
    end
    local vipRes = resolveResourceName("vip", "serialVip")
    if Config.Integrations and Config.Integrations.useSerialVip and MtaTabletIntegrations.isResourceRunning(vipRes) then
        local ok, isVip = pcall(function()
            return exports[vipRes]:isPlayerVip(player)
        end)
        if ok and isVip == true then
            return true
        end
    end
    return false
end

function MtaTabletIntegrations.confiscateItems(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return
    end
    if Config.Arrest and Config.Arrest.removeWeapons then
        takeAllWeapons(player)
    end
    local adminRes = resolveResourceName("admin", "spc_admin")
    if Config.Arrest and Config.Arrest.removeIllegalItems and Config.Integrations and Config.Integrations.useAdminItems and MtaTabletIntegrations.isResourceRunning(adminRes) then
        pcall(function()
            exports[adminRes]:iniciarRemocaoItems(player)
        end)
        if not MtaTabletIntegrations.isPlayerVip(player) then
            pcall(function()
                exports[adminRes]:iniciarRemocaoItemsVIP(player)
            end)
        end
    end
end

function MtaTabletIntegrations.logAnalyticsEvent(player, eventType, data)
    if not Config.Integrations or not Config.Integrations.useAnalytics then
        return
    end
    local analyticsRes = resolveResourceName("analytics", "mta_analytics_resource")
    if not MtaTabletIntegrations.isResourceRunning(analyticsRes) then
        return
    end
    pcall(function()
        exports[analyticsRes]:logEvent(player, eventType, data or {})
    end)
end

function MtaTabletIntegrations.notifyPlayer(player, title, message, level)
    if not MtaTabletUtils.isValidPlayer(player) then
        return
    end
    local notifyEvent = Config.Integrations and Config.Integrations.notifyEvent
    if type(notifyEvent) ~= "string" or notifyEvent == "" then
        return
    end
    pcall(function()
        triggerClientEvent(player, notifyEvent, player, tostring(title or ""), tostring(message or ""), tostring(level or "info"))
    end)
end

function MtaTabletIntegrations.notifyPrisonOverlay(targetPlayer, officer, reason, minutes)
    if not MtaTabletUtils.isValidPlayer(targetPlayer) then
        return
    end
    if Config.Integrations and Config.Integrations.usePrisonOverlay == false then
        return
    end
    pcall(function()
        triggerClientEvent(targetPlayer, "triggerAdminjail", targetPlayer, officer, reason, minutes, 1, false)
    end)
end

function MtaTabletIntegrations.refreshOnlineFines(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return
    end
    pcall(function()
        triggerEvent("getListDataMultas", player)
    end)
end

function MtaTabletIntegrations.setBoxDeliveryGps(player)
    if not MtaTabletUtils.isValidPlayer(player) then
        return
    end
    if not Config.Arrest or not Config.Arrest.useBoxGpsOnArrest then
        return
    end
    if not Config.Integrations or not Config.Integrations.useGpsFuteis then
        return
    end
    local gpsRes = resolveResourceName("gps", "Script_futeis")
    if not MtaTabletIntegrations.isResourceRunning(gpsRes) then
        return
    end
    local coords = Config.Arrest.boxGpsCoords
    if type(coords) ~= "table" or #coords < 3 then
        return
    end
    pcall(function()
        exports[gpsRes]:setGPS(player, coords[1], coords[2], coords[3])
    end)
end

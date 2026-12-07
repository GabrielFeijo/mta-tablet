MtaTabletUI = {}

local browser = nil
local isOpen = false
local isReady = false
local pendingMessages = {}
local lastToggleTick = 0
local mouseDownInside = false
local lastScreenW = 0
local lastScreenH = 0
local panelRect = { x = 0, y = 0, w = 1280, h = 760 }

local function computePanelRect(screenW, screenH)
    local uiCfg = Config.UI
    local maxW = (uiCfg and uiCfg.maxPanelWidth) or 1280
    local maxH = (uiCfg and uiCfg.maxPanelHeight) or 760
    local wRatio = (uiCfg and uiCfg.widthRatio) or 0.88
    local hRatio = (uiCfg and uiCfg.heightRatio) or 0.88
    local w = math.min(maxW, math.floor(screenW * wRatio))
    local h = math.min(maxH, math.floor(screenH * hRatio))
    local x = math.floor((screenW - w) / 2)
    local y = math.floor((screenH - h) / 2)
    return { x = x, y = y, w = w, h = h }
end

local function pushToJS(msgType, payload)
    local jsonPayload
    if msgType == "dossier" and (payload == nil or payload == false) then
        jsonPayload = '{"type":"dossier","data":null}'
    elseif (msgType == "searchResults" or msgType == "nearby") and type(payload) == "table" and #payload == 0 then
        jsonPayload = string.format('{"type":%q,"data":[]}', msgType)
    else
        jsonPayload = MtaTabletUtils.encodeJsonObject({
            type = msgType,
            data = payload,
        })
    end
    if type(jsonPayload) ~= "string" then
        return
    end
    if not browser or not isReady then
        table.insert(pendingMessages, jsonPayload)
        return
    end
    executeBrowserJavascript(browser, "window.mtaReceiveData && window.mtaReceiveData(" .. jsonPayload .. ");")
end

local function flushPendingMessages()
    if not browser or not isReady or #pendingMessages == 0 then
        return
    end
    for _, jsonPayload in ipairs(pendingMessages) do
        executeBrowserJavascript(browser, "window.mtaReceiveData && window.mtaReceiveData(" .. jsonPayload .. ");")
    end
    pendingMessages = {}
end

local function isPointInsidePanel(absX, absY)
    return absX >= panelRect.x
        and absX <= (panelRect.x + panelRect.w)
        and absY >= panelRect.y
        and absY <= (panelRect.y + panelRect.h)
end

local function onRenderPanel()
    if not isOpen or not isElement(browser) then
        return
    end
    local screenW, screenH = guiGetScreenSize()
    if screenW ~= lastScreenW or screenH ~= lastScreenH then
        lastScreenW = screenW
        lastScreenH = screenH
        panelRect = computePanelRect(screenW, screenH)
        if type(resizeBrowser) == "function" then
            resizeBrowser(browser, panelRect.w, panelRect.h)
        end
    end
    dxDrawImage(panelRect.x, panelRect.y, panelRect.w, panelRect.h, browser, 0, 0, 0, tocolor(255, 255, 255, 255), true)
end

local function onClickPanel(button, state, absX, absY)
    if not isOpen or not isElement(browser) then
        return
    end
    if button ~= "left" and button ~= "right" then
        return
    end
    local inside = isPointInsidePanel(absX, absY)
    if state == "down" then
        if not inside then
            return
        end
        mouseDownInside = true
        injectBrowserMouseDown(browser, button)
        focusBrowser(browser)
        cancelEvent()
    else
        if inside or mouseDownInside then
            mouseDownInside = false
            injectBrowserMouseUp(browser, button)
            if inside then
                cancelEvent()
            end
        end
    end
end

local function onCursorMovePanel(_, _, absX, absY)
    if not isOpen or not isElement(browser) then
        return
    end
    if isPointInsidePanel(absX, absY) then
        injectBrowserMouseMove(browser, absX - panelRect.x, absY - panelRect.y)
    end
end

local function onKeyPanel(key, pressed)
    if not isOpen or not isElement(browser) then
        return
    end
    if key == "mouse_wheel_down" and pressed then
        injectBrowserMouseWheel(browser, -45, 0)
        cancelEvent()
        return
    end
    if key == "mouse_wheel_up" and pressed then
        injectBrowserMouseWheel(browser, 45, 0)
        cancelEvent()
        return
    end
    if key == "escape" and pressed then
        if isReady then
            pushToJS("escapePressed", {})
        else
            MtaTabletUI.close()
        end
        cancelEvent()
        return
    end
    local toggleKey = Config.Keys and Config.Keys.toggleKey
    if type(toggleKey) == "string" and string.match(string.lower(toggleKey), "^f%d+$") and string.lower(key) == string.lower(toggleKey) and pressed then
        MtaTabletUI.close()
        cancelEvent()
    end
end

local function onRestorePanel(didClearRenderTargets)
    if isOpen and didClearRenderTargets then
        MtaTabletUI.close()
        MtaTabletUI.open()
    end
end

function MtaTabletUI.close()
    if not isOpen then
        return
    end
    lastToggleTick = getTickCount()
    isOpen = false
    isReady = false
    pendingMessages = {}
    mouseDownInside = false

    removeEventHandler("onClientRender", root, onRenderPanel)
    removeEventHandler("onClientClick", root, onClickPanel)
    removeEventHandler("onClientCursorMove", root, onCursorMovePanel)
    removeEventHandler("onClientKey", root, onKeyPanel)
    removeEventHandler("onClientRestore", root, onRestorePanel)

    if isElement(browser) then
        destroyElement(browser)
    end
    browser = nil

    focusBrowser(nil)
    showCursor(false)
    guiSetInputMode("allow_binds")
    setElementData(localPlayer, "mta_tablet:open", false)
    triggerServerEvent("mta_tablet:panelClosed", localPlayer)
end

function MtaTabletUI.open()
    if isOpen then
        MtaTabletUI.close()
        return
    end
    if isElement(browser) then
        destroyElement(browser)
        browser = nil
    end

    local screenW, screenH = guiGetScreenSize()
    lastScreenW = screenW
    lastScreenH = screenH
    panelRect = computePanelRect(screenW, screenH)
    browser = createBrowser(panelRect.w, panelRect.h, true, true)
    if not isElement(browser) then
        outputChatBox(Config.General.chatTag .. "Erro ao inicializar interface do terminal.", 255, 80, 80, true)
        return
    end

    lastToggleTick = getTickCount()
    isOpen = true
    isReady = false
    mouseDownInside = false
    pendingMessages = {}
    setElementData(localPlayer, "mta_tablet:open", true)
    showCursor(true)
    guiSetInputMode("no_binds")

    addEventHandler("onClientRender", root, onRenderPanel)
    addEventHandler("onClientClick", root, onClickPanel)
    addEventHandler("onClientCursorMove", root, onCursorMovePanel)
    addEventHandler("onClientKey", root, onKeyPanel)
    addEventHandler("onClientRestore", root, onRestorePanel)

    addEventHandler("onClientBrowserCreated", browser, function()
        loadBrowserURL(source, Config.UI.panelUrl)
        focusBrowser(source)
    end)

    addEventHandler("onClientBrowserDocumentReady", browser, function()
        focusBrowser(source)
    end)
end

function MtaTabletUI.toggle()
    if isOpen then
        MtaTabletUI.close()
    else
        MtaTabletUI.open()
    end
end

local actionHandlers = {
    uiReady = function()
        isReady = true
        if isElement(browser) then
            focusBrowser(browser)
        end
        flushPendingMessages()
        triggerServerEvent("mta_tablet:requestSession", localPlayer)
        triggerServerEvent("mta_tablet:requestNearby", localPlayer)
    end,
    refreshSession = function()
        triggerServerEvent("mta_tablet:requestSession", localPlayer)
        triggerServerEvent("mta_tablet:requestNearby", localPlayer)
    end,
    searchCitizens = function(msg)
        triggerServerEvent("mta_tablet:searchCitizens", localPlayer, tostring(msg.query or ""))
    end,
    loadDossier = function(msg)
        triggerServerEvent("mta_tablet:loadDossier", localPlayer, tonumber(msg.charId) or 0)
    end,
    requestNearby = function()
        triggerServerEvent("mta_tablet:requestNearby", localPlayer)
    end,
    issueFine = function(msg)
        triggerServerEvent(
            "mta_tablet:issueFine",
            localPlayer,
            tonumber(msg.charId) or 0,
            tostring(msg.plate or ""),
            tonumber(msg.amount) or 0,
            tostring(msg.reason or "")
        )
    end,
    arrestCitizen = function(msg)
        triggerServerEvent(
            "mta_tablet:arrestCitizen",
            localPlayer,
            tonumber(msg.charId) or 0,
            tonumber(msg.minutes) or 0,
            tostring(msg.articles or ""),
            tostring(msg.description or "")
        )
    end,
    releaseCitizen = function(msg)
        triggerServerEvent("mta_tablet:releaseCitizen", localPlayer, tonumber(msg.charId) or 0)
    end,
    closeTablet = function()
        MtaTabletUI.close()
    end,
}

local function handleRawBridgeJson(rawJson)
    if type(rawJson) ~= "string" or rawJson == "" then
        return
    end
    local parsed = fromJSON(rawJson)
    if type(parsed) ~= "table" then
        return
    end
    local msg = (type(parsed[1]) == "table" and not parsed.action) and parsed[1] or parsed
    local handler = actionHandlers[tostring(msg.action or "")]
    if handler then
        handler(msg)
    end
end

addEvent("mta_tablet:cefAction", true)
addEventHandler("mta_tablet:cefAction", root, handleRawBridgeJson)

addEvent("mta_tablet:togglePanel", true)
addEventHandler("mta_tablet:togglePanel", root, function()
    local now = getTickCount()
    if (now - lastToggleTick) < 250 then
        return
    end
    lastToggleTick = now
    if isOpen then
        MtaTabletUI.close()
    else
        MtaTabletUI.open()
    end
end)

addEvent("mta_tablet:closePanel", true)
addEventHandler("mta_tablet:closePanel", root, MtaTabletUI.close)

addEvent("mta_tablet:receiveSession", true)
addEventHandler("mta_tablet:receiveSession", root, function(session)
    pushToJS("session", session)
end)

addEvent("mta_tablet:receiveSearchResults", true)
addEventHandler("mta_tablet:receiveSearchResults", root, function(results)
    pushToJS("searchResults", results)
end)

addEvent("mta_tablet:receiveDossier", true)
addEventHandler("mta_tablet:receiveDossier", root, function(dossier)
    pushToJS("dossier", dossier)
end)

addEvent("mta_tablet:receiveNearby", true)
addEventHandler("mta_tablet:receiveNearby", root, function(nearby)
    pushToJS("nearby", nearby)
end)

addEvent("mta_tablet:actionFeedback", true)
addEventHandler("mta_tablet:actionFeedback", root, function(feedback)
    pushToJS("feedback", feedback)
end)

addCommandHandler((Config.Keys and Config.Keys.command) or "tablet", function()
    triggerServerEvent("mta_tablet:requestOpen", localPlayer)
end)

addEventHandler("onClientResourceStop", resourceRoot, function()
    MtaTabletUI.close()
    if isElement(browser) then
        destroyElement(browser)
        browser = nil
    end
    guiSetInputMode("allow_binds")
    showCursor(false)
    setElementData(localPlayer, "mta_tablet:open", false)
end)
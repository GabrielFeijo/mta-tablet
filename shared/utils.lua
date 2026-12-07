MtaTabletUtils = {}

function MtaTabletUtils.isValidPlayer(player)
    return player ~= nil and isElement(player) and getElementType(player) == "player"
end

function MtaTabletUtils.stripHex(text)
    if type(text) ~= "string" then
        return ""
    end
    return text:gsub("#%x%x%x%x%x%x", "")
end

function MtaTabletUtils.trim(text)
    if type(text) ~= "string" then
        return ""
    end
    local cleaned = text:match("^%s*(.-)%s*$")
    return cleaned or ""
end

function MtaTabletUtils.sanitizeText(text, maxLen)
    local cleaned = MtaTabletUtils.stripHex(MtaTabletUtils.trim(tostring(text or "")))
    cleaned = cleaned:gsub("[%c]", " ")
    cleaned = MtaTabletUtils.trim(cleaned)
    if maxLen and maxLen > 0 and #cleaned > maxLen then
        cleaned = cleaned:sub(1, maxLen)
    end
    return cleaned
end

function MtaTabletUtils.clampNumber(value, minVal, maxVal)
    local num = tonumber(value)
    if not num then
        return nil
    end
    if minVal and num < minVal then
        return minVal
    end
    if maxVal and num > maxVal then
        return maxVal
    end
    return num
end

function MtaTabletUtils.encodeJsonObject(payload)
    local serialized = toJSON(payload, true)
    if type(serialized) ~= "string" or serialized == "" then
        return "{}"
    end
    if serialized:sub(1, 1) == "[" and serialized:sub(-1) == "]" then
        return serialized:sub(2, -2)
    end
    return serialized
end

function MtaTabletUtils.parseLicenseFlags(rawLicense)
    if type(rawLicense) ~= "string" or rawLicense == "" then
        return { driver = false, weapon = false }
    end
    local parsed = fromJSON(rawLicense)
    if type(parsed) ~= "table" then
        return { driver = false, weapon = false }
    end
    local inner = type(parsed[1]) == "table" and parsed[1] or parsed
    return {
        driver = tonumber(inner[1]) == 1 or inner[1] == true,
        weapon = tonumber(inner[2]) == 1 or inner[2] == true,
    }
end

function MtaTabletUtils.parseRgInfo(rawInfo)
    if type(rawInfo) ~= "string" or rawInfo == "" then
        return { documentNumber = "Não emitido", issueDate = "—" }
    end
    local parsed = fromJSON(rawInfo)
    if type(parsed) ~= "table" then
        return { documentNumber = "Não emitido", issueDate = "—" }
    end
    local inner = type(parsed[1]) == "table" and parsed[1] or parsed
    local docNumber = MtaTabletUtils.trim(tostring(inner[2] or ""))
    local issueDate = MtaTabletUtils.trim(tostring(inner[4] or ""))
    return {
        documentNumber = docNumber ~= "" and docNumber or "Não emitido",
        issueDate = issueDate ~= "" and issueDate or "—",
    }
end

function MtaTabletUtils.formatGender(rawGender)
    local normalized = string.lower(MtaTabletUtils.trim(tostring(rawGender or "")))
    if normalized == "masculino" or normalized == "male" or normalized == "m" or normalized == "homem" then
        return "Masculino"
    end
    if normalized == "feminino" or normalized == "female" or normalized == "f" or normalized == "mulher" then
        return "Feminino"
    end
    return "Não informado"
end

function MtaTabletUtils.formatJobName(rawJob)
    local cleaned = MtaTabletUtils.sanitizeText(rawJob, 64)
    if cleaned == "" or cleaned == "Desempregado" or cleaned == "Sem Emprego" then
        return "Sem emprego"
    end
    return cleaned:gsub("(%l)(%u)", "%1 %2")
end

function MtaTabletUtils.parseVehicleRgb(rawColor)
    if type(rawColor) ~= "string" or rawColor == "" then
        return { 30, 32, 36 }
    end
    local parsed = fromJSON(rawColor)
    if type(parsed) ~= "table" then
        return { 30, 32, 36 }
    end
    local primary = type(parsed[1]) == "table" and parsed[1] or parsed
    local r = MtaTabletUtils.clampNumber(primary[1], 0, 255) or 30
    local g = MtaTabletUtils.clampNumber(primary[2], 0, 255) or 32
    local b = MtaTabletUtils.clampNumber(primary[3], 0, 255) or 36
    return { math.floor(r), math.floor(g), math.floor(b) }
end

function MtaTabletUtils.debugLog(message)
    if Config and Config.General and Config.General.debug then
        outputDebugString("[mta_tablet] " .. tostring(message), 3)
    end
end

function MtaTabletUtils.sendFeedback(officer, ok, message, action)
    if not MtaTabletUtils.isValidPlayer(officer) then
        return
    end
    local payload = {
        ok = ok == true,
        message = tostring(message or ""),
    }
    if action and action ~= "" then
        payload.action = action
    end
    triggerClientEvent(officer, "mta_tablet:actionFeedback", officer, payload)
end

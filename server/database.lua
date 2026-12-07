MtaTabletDB = {}

local connection = nil

local function acquireConnection()
    if isElement(connection) then
        return connection
    end
    local mysqlResName = (Config and Config.Resources and Config.Resources.mysql) or "spc_mysql"
    local mysqlRes = getResourceFromName(mysqlResName)
    if not mysqlRes or getResourceState(mysqlRes) ~= "running" then
        return nil
    end
    local ok, conn = pcall(function()
        return exports[mysqlResName]:getConnection()
    end)
    if ok and isElement(conn) then
        connection = conn
        return connection
    end
    connection = nil
    return nil
end

function MtaTabletDB.getConnection()
    return acquireConnection()
end

function MtaTabletDB.queryAsync(callback, query, ...)
    local conn = acquireConnection()
    if not conn or type(query) ~= "string" then
        if type(callback) == "function" then
            callback(nil)
        end
        return false
    end
    local argCount = select("#", ...)
    local args = { ... }
    local qh = dbQuery(function(handle)
        local result, numAffectedRows, lastInsertId = dbPoll(handle, 0)
        if type(callback) == "function" then
            if result == false or result == nil then
                callback(nil)
            else
                callback(result, numAffectedRows, lastInsertId)
            end
        end
    end, conn, query, unpack(args, 1, argCount))
    if not qh then
        if type(callback) == "function" then
            callback(nil)
        end
        return false
    end
    return true
end

function MtaTabletDB.exec(query, ...)
    local conn = acquireConnection()
    if not conn or type(query) ~= "string" then
        return false
    end
    return dbExec(conn, query, ...) == true
end

local function ensureIndex(tableName, indexName, columnName)
    MtaTabletDB.queryAsync(function(rows)
        if type(rows) ~= "table" then
            return
        end
        for _, row in ipairs(rows) do
            if row.Key_name == indexName or row.Column_name == columnName then
                return
            end
        end
        MtaTabletDB.queryAsync(function() end, "ALTER TABLE " .. tableName .. " ADD INDEX " .. indexName .. " (" .. columnName .. ")")
    end, "SHOW INDEX FROM " .. tableName)
end

addEventHandler("onResourceStart", resourceRoot, function()
    acquireConnection()
    ensureIndex("antecedentes", "idx_antecedentes_userid", "userid")
    ensureIndex("multas", "idx_multas_dono", "dono")
end)

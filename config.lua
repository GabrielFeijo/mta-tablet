Config = {}

-- Identidade visual, prefixo no chat e logs de depuração no console
Config.General = {
    chatTag = "#D9482F[Terminal Policial] #ECE8DC", -- Prefixo colorido nas mensagens de chat
    brandTitle = "Terminal Policial", -- Título principal exibido na barra lateral
    brandSubtitle = "Copom • Garage Night", -- Subtítulo operacional exibido no painel
    debug = false, -- Ativa logs detalhados no outputDebugString
}

-- Dimensões do navegador CEF (1280x760 máximo, alinhado ao ecossistema Garage Night)
Config.UI = {
    panelUrl = "http://mta/local/frontend/dist/index.html", -- URL interna servida pelo meta.xml
    maxPanelWidth = 1280, -- Largura máxima do painel em pixels
    maxPanelHeight = 760, -- Altura máxima do painel em pixels
    widthRatio = 0.88, -- Proporção da largura em telas menores
    heightRatio = 0.88, -- Proporção da altura em telas menores
}

-- Tecla de atalho e comando principal
Config.Keys = {
    toggleKey = "n", -- Tecla para abrir/fechar o tablet (bind server-side no login/start)
    command = "tablet", -- Comando via chat/F8 para alternar o painel
}

-- Controle de acesso (ACL, nível administrativo e facções autorizadas)
Config.Permissions = {
    authorizedAcls = { "Console", "Police", "Admin" }, -- Grupos ACL com acesso ao terminal
    leaderAcls = { "Console", "Admin" }, -- Grupos ACL com privilégios de chefia/soltura
    authorizedFactions = { 20 }, -- IDs de facção policial no spc_dashboard
    minAdminLevelForRelease = 5, -- Nível acc:admin mínimo para conceder alvará de soltura
}

-- Parâmetros do radar de cidadãos próximos
Config.Radar = {
    nearbyRadiusMeters = 15, -- Raio em metros para listar cidadãos próximos
    includeSelf = false, -- Inclui ou não o próprio oficial na listagem
}

-- Cálculo de valor patrimonial de veículos (spc_carshop)
Config.Vehicles = {
    estimatedValueRatio = 0.10, -- Percentual aplicado sobre o preço base da concessionária
}

-- Regras para emissão de multas pelo terminal
Config.Fines = {
    allowIssueFine = true, -- Permite autuar cidadãos diretamente pela aba Multas
    minAmount = 100, -- Valor mínimo de uma multa
    maxAmount = 250000, -- Valor máximo de uma multa
    defaultPlate = "SEM-PLACA", -- Placa padrão quando não houver veículo envolvido
}

-- Regras de prisão, redução VIP, remoção de itens e teleporte de cela
Config.Arrest = {
    minMinutes = 1, -- Tempo mínimo de sentença (minutos)
    maxMinutes = 999, -- Tempo máximo de sentença (minutos)
    vipDiscountFactor = 0.5, -- Fator aplicado à pena de presos VIP (0.5 = 50% de redução)
    useTimeCountdown = true, -- Ativa contagem regressiva local minuto a minuto com liberação automática
    clearDirtyMoney = true, -- Zera dinheiro sujo (char:moneysujo) na apreensão
    removeWeapons = true, -- Remove todas as armas do cidadão preso
    removeIllegalItems = true, -- Aciona rotina de apreensão do spc_admin
    useBoxGpsOnArrest = false, -- Marca GPS de entrega de caixas ao prender
    boxGpsCoords = { 2996.228, -1965.444, 11.069 }, -- Coordenada da área de trabalho penal
    releasePosition = { 1571.639, -1692.993, 13.590 }, -- Coordenada de saída na porta do DP
    cellPositions = {
        { 3053.858, -1972.624, 11.069 },
        { 3052.577, -1960.969, 11.069 },
        { 3050.488, -1993.808, 11.069 },
    },
}

-- Código Penal pré-configurado exibido na Central de Prisão
Config.PenalCode = {
    { code = "Art. 155", title = "Furto qualificado", minutes = 20, defaultFine = 3500 },
    { code = "Art. 157", title = "Roubo a mão armada", minutes = 45, defaultFine = 8000 },
    { code = "Art. 33", title = "Tráfico de entorpecentes", minutes = 40, defaultFine = 7500 },
    { code = "Art. 14", title = "Porte ilegal de arma de fogo", minutes = 35, defaultFine = 6000 },
    { code = "Art. 329", title = "Resistência / fuga à prisão", minutes = 25, defaultFine = 4500 },
    { code = "Art. 331", title = "Desacato a autoridade", minutes = 15, defaultFine = 2500 },
    { code = "Art. 308", title = "Racha clandestino em via pública", minutes = 30, defaultFine = 9000 },
    { code = "Art. 121", title = "Homicídio doloso", minutes = 75, defaultFine = 15000 },
}

-- Integrações opcionais com resources externos do servidor
Config.Integrations = {
    useAnalytics = true, -- Envia eventos fine_issued / player_arrested para mta_analytics_resource
    useCarshop = true, -- Resolve nome real e valor base de veículos via spc_carshop
    useAdminItems = true, -- Remove itens ilegais na prisão via spc_admin
    useSerialVip = true, -- Valida status VIP complementar via serialVip
    useDashboardFactions = true, -- Valida vínculo de facção policial via spc_dashboard
    useGpsFuteis = true, -- Roteamento opcional via Script_futeis
    usePrisonOverlay = true, -- Exibe aviso visual de detenção no cliente do cidadão preso
    notifyEvent = "addBox", -- Evento de notificação externa ao cidadão multado (addBox / false)
}

-- Nomes dos resources externos integrados ao terminal policial
Config.Resources = {
    mysql = "spc_mysql", -- Recurso fornecedor da conexão MySQL (getConnection)
    carshop = "spc_carshop", -- Recurso de concessionária para nome real e valor de veículos
    admin = "spc_admin", -- Recurso administrativo responsável por apreensão e overlay prisional
    vip = "serialVip", -- Recurso de validação VIP por serial/conta
    dashboard = "spc_dashboard", -- Recurso de gerenciamento de facções
    gps = "Script_futeis", -- Recurso utilitário de marcação de GPS
    analytics = "mta_analytics_resource", -- Recurso de telemetria executiva do servidor
}

-- Intervalos mínimos (ms) por jogador entre chamadas ao servidor
Config.RateLimits = {
    requestOpen = 250, -- Cooldown para alternar abertura pelo comando
    session = 150, -- Cooldown para recarregar sessão
    search = 350, -- Cooldown entre buscas nominais/ID
    dossier = 300, -- Cooldown ao abrir dossiê completo
    nearby = 250, -- Cooldown ao atualizar radar de proximidade
    issueFine = 1500, -- Cooldown entre emissões de multas
    arrest = 2000, -- Cooldown entre ordens de prisão
    release = 1500, -- Cooldown para alvará de soltura
}

MtaTabletConfig = Config

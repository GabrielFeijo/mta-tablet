# Terminal Policial (`mta_tablet`)

![Garage Night](https://img.shields.io/badge/Design_System-Garage_Night-D9482F?style=flat-square)
![MTA:SA](https://img.shields.io/badge/MTA%3ASA-CEF_%2B_Lua-1A1D24?style=flat-square)
![React 18 + TypeScript](https://img.shields.io/badge/Frontend-React_18_%2B_TS-38A169?style=flat-square)
![Offline Fonts](https://img.shields.io/badge/Fonts-100%25_Offline-C8A455?style=flat-square)

Sistema completo de **Terminal Policial (MDT)** para Multi Theft Auto (MTA:SA), projetado com arquitetura modular Lua, eventos autorizados `mta_tablet:*`, queries SQL parametrizadas, rate limit server-side e interface **Garage Night** em React 18 com fontes offline.

---

## Prévia da Interface

| Busca & Resumo Cadastral | Radar de Cidadãos Próximos (15m) |
| --- | --- |
| ![Busca](docs/images/search.png) | ![Próximos](docs/images/nearby.png) |

| Registro Geral (RG) & Credenciais | Frota de Veículos |
| --- | --- |
| ![RG](docs/images/rg.png) | ![Veículos](docs/images/vehicles.png) |

| Gestão e Emissão de Multas | Histórico de Antecedentes |
| --- | --- |
| ![Multas](docs/images/fines.png) | ![Antecedentes](docs/images/history.png) |

| Dosimetria Penal & Custódia | |
| --- | --- |
| ![Prisão](docs/images/prison.png) | |

---

## Funcionalidades Principais

- **Busca Rápida & Parametrizada**: consulta por ID numérico exato ou nome parcial (`LIKE`), com atalho direto no topo do tablet e resumo cadastral completo.
- **Radar Local Configurável**: lista cidadãos no raio configurado (`Config.Radar.nearbyRadiusMeters`, padrão `15m`) indicando distância, algemas, placa do veículo ocupado e status prisional.
- **Registro Geral (RG) & Status Civil**: leitura de documento, data de expedição, gênero (`male` / `female`), ocupação, CNH, porte de arma, tempo jogado e situação VIP.
- **Frota de Veículos**: listagem dos veículos do cidadão com resolução do nome real (`Config.Resources.carshop`), placa (`vehicle.plate`), cor RGB e valor estimado + atalho para autuação rápida por placa.
- **Sistema de Multas**: histórico completo (`RADAR` + oficiais), soma acumulada, seletor de placa via **Portal Dropdown** seguro para CEF, modal de confirmação e limites configuráveis (`Config.Fines`).
- **Antecedentes Criminais**: prontuário histórico completo armazenado em `antecedentes` com tempo acumulado e oficial responsável.
- **Dosimetria Penal & Prisão**:
  - Checklist interativa de artigos do Código Penal (`Config.PenalCode`) com soma automática de minutos e artigos.
  - Redução automática server-side de pena VIP (`-50%`), confisco de armas/itens e contagem regressiva com limpeza garantida em `onPlayerQuit` e `onResourceStop`.
  - **Alvará de soltura** restrito à chefia das facções policiais autorizadas (`Config.Permissions.authorizedFactions` em `groupattach`) ou ACL administrativa.
- **Integrações Configuráveis & Telemetria**: nomes de resources centralizados em `Config.Resources`, proteção com `pcall`, notificação configurável (`Config.Integrations.notifyEvent`) e telemetria para `mta_analytics_resource`.

---

## Arquitetura do Projeto

```text
mta_tablet/
├── config.lua                 Configurações gerais, permissões, Código Penal, Resources e RateLimits
├── meta.xml                   Manifesto MTA com runtime scripts, exports e frontend/dist/
├── DESIGN.md                  Especificação visual Garage Night e regras de CEF
├── AGENTS.md                  Diretrizes de engenharia e esquema MySQL padronizado
├── design/
│   ├── tokens.json            Tokens centrais de cor, fonte, raio e espaçamento
│   └── build-tokens.mjs       Gera tokens.css, client/theme.lua e fontes offline
├── shared/
│   └── utils.lua              Sanitizadores, feedback e parsers de JSON/RG/RGB
├── client/
│   ├── theme.lua              Tokens compilados para uso no cliente Lua
│   └── ui-bridge.lua          Controle do CEF, cursor, ESC em cascata e ponte mta_tablet:*
├── server/
│   ├── database.lua           Conexão MySQL, queryAsync/exec e índices automáticos
│   ├── integrations.lua       Bridges seguras via Config.Resources e mta_analytics_resource
│   ├── permissions.lua        ACL, facções autorizadas e validação estrita de liderança policial
│   ├── citizen-service.lua    Consultas SQL paralelas e montagem do dossiê completo
│   ├── fine-service.lua       Validação, inserção em multas e notificação ao cidadão
│   ├── arrest-service.lua     Execução de prisão, timer por minuto e alvará de soltura
│   └── main.lua               Eventos autorizados, rate limit por jogador e funções exportadas
└── frontend/
    ├── dist/                  Bundle compilado pronto para produção no MTA
    └── src/                   Aplicação React 18 + Tailwind + Lucide + fontes offline
```

---

## Configuração, Permissões & Exports (`config.lua`)

- **Tecla / Comando padrão**: `N` (`Config.Keys.toggleKey = "n"`) e comando `/tablet` (`Config.Keys.command = "tablet"`).
- **Exports Server-Side**:
  - `exports.mta_tablet:openTablet(player)` → abre/alterna o tablet para oficiais autorizados (`boolean`).
  - `exports.mta_tablet:isAuthorized(player)` → retorna se o jogador possui acesso ao terminal (`boolean`).
- **Rate Limits**: cooldown configurável por ação em `Config.RateLimits` para evitar flood de queries/mutações.
- **Código Penal customizável**: adicione ou edite artigos diretamente em `Config.PenalCode`.

---

## Desenvolvimento & Build

Requer **Node.js 18+** para recompilar tokens ou interface React:

```bash
# 1. Atualizar tokens (caso altere design/tokens.json)
node design/build-tokens.mjs

# 2. Instalar dependências (se necessário) e compilar bundle do CEF
cd frontend
npm install
npm run build
```

No servidor MTA, utilize a migração SQL única (caso venha de colunas antigas) e reinicie com os novos nomes:

```text
refresh
stop tablet_system
start mta_tablet
```

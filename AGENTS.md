# AGENTS.md — Guia de Engenharia (`mta_tablet`)

Regras obrigatórias para agentes e desenvolvedores que mantiverem este recurso.

## 1. Arquitetura do Recurso

```text
[GG]/mta_tablet/
├── config.lua                 Configuração central (único Lua com comentários --)
├── meta.xml                   Manifesto MTA (somente runtime assets + dist)
├── design/
│   ├── tokens.json            Fonte única de tokens Garage Night
│   └── build-tokens.mjs       Gerador de CSS tokens, theme.lua e fontes
├── shared/
│   └── utils.lua              MtaTabletUtils (sanitização, feedback, parsers JSON/RGB)
├── client/
│   ├── theme.lua              Gerado por build-tokens.mjs
│   └── ui-bridge.lua          CEF lifecycle, binds, radar local, bridge Lua <-> JS
├── server/
│   ├── database.lua           Conexão MySQL parametrizada e índices automáticos
│   ├── integrations.lua       Bridges seguras configuráveis via Config.Resources
│   ├── permissions.lua        Whitelist ACL/facções + checagem de chefia em groupattach
│   ├── citizen-service.lua    Busca parametrizada e dossiê paralelo completo
│   ├── fine-service.lua       Emissão de multa com clamp, sanitização e log analytics
│   ├── arrest-service.lua     Recolhimento, desconto VIP -50%, confisco, timer e alvará
│   └── main.lua               Eventos autorizados, rate limit por jogador e exports
└── frontend/
    ├── index.html             Shell offline (@font-face + favicon data URI)
    ├── vite.config.ts         Build fixo para dist/assets/app.js e dist/assets/app.css
    └── src/
        ├── styles/tokens.css  Gerado por build-tokens.mjs
        ├── types/tablet.ts    Contratos TypeScript do snapshot/dossiê
        ├── lib/               cn.ts, formatters.ts, mta-bridge.ts, dev-mock-snapshot.ts
        ├── components/        Kit ui/ + componentes de domínio + ConfirmModal
        └── pages/             7 páginas da aplicação
```

## 2. Regras Rígidas de Código & Segurança

1. **Zero comentários inline (`--` ou `//`)**: não adicione comentários em nenhum arquivo `.lua` (exceto `config.lua`) nem `.ts`/`.tsx`/`.css` (exceto `vite-env.d.ts`).
2. **Nomenclatura de arquivos**: sempre `kebab-case` (`citizen-service.lua`, `fines-tab.tsx`).
3. **Sem identificadores estrangeiros / legados**: todos os símbolos, eventos (`mta_tablet:*`), elementData (`jail:remaining`, `jail:elapsed`, `jail:startedAt`, `jail:total`, `jailed:remaining`, `mta_tablet:open`) e colunas padronizadas seguem nomenclatura limpa em Inglês.
4. **Autorização & Rate Limiting no Servidor**: toda validação (`MtaTabletPerms.isAuthorized(client)`), cooldown por jogador (`isRateLimited`), filtragem de chefia apenas dentro de `Config.Permissions.authorizedFactions` e redução VIP são executados exclusivamente no servidor.
5. **Limpeza de timers e memória**: `activeJailTimers` (`server/arrest-service.lua`) e `rateLimitBuckets` (`server/main.lua`) devem sempre liberar entradas em `onPlayerQuit`, `onPlayerLogout` e `onResourceStop`.
6. **Ciclo de vida CEF padrão (`client/ui-bridge.lua`)**: seguir estritamente o modelo `mta_racing` — criar uma nova instância `createBrowser(..., true, true)` a cada `open()`, destruir com `destroyElement(browser)` e remover todos os listeners (`onClientRender`, `onClientClick`, `onClientCursorMove`, `onClientKey`, `onClientRestore`) no `close()`, aguardar `uiReady` do React antes de hidratar a UI e reiniciar o browser caso `onClientRestore(didClearRenderTargets)` ocorra com o painel aberto. Nunca reutilizar browser transparente oculto nem chamar `resizeBrowser` em reabertura.
7. **Prevenção de SQL Injection**: usar exclusivamente placeholders `?` com `MtaTabletDB.queryAsync` / `MtaTabletDB.exec`.
8. **Zero `<select>` nativo / zero gradientes / zero blur**: respeitar integralmente `DESIGN.md`.

## 3. Esquema Padronizado das Tabelas MySQL

- `characters`: `id`, `charname`, `License`, `playedTime`, `job`, `gender` (`"male"` / `"female"`), `inforg` (JSON array, `[2]` = RG, `[4]` = expedição), `data`, `adminjail`, `adminjail_reason`, `adminjail_remaining`, `adminjail_total`, `adminjail_admin`, `adminjail_adminSerial`, `jailed`, `jailed_reason`, `jailed_remaining`, `jailed_total`.
- `accounts`: `id`, `online`.
- `vehicle`: `id`, `owner`, `model`, **`plate`**, `color`.
- `multas`: `id`, `drvv`, `dono`, `motivo`, `placa`, `valor`, `nome`.
- `antecedentes`: `id`, `userid`, `prisontime`, `artigos`, `description`, `officer`, `name`.
- `groupattach`: `groupID`, `characterID`, `isLeader`.

## 4. Comandos de Build & QA

```bash
# Regenerar CSS tokens, theme.lua e fontes em frontend/public/fonts/
node design/build-tokens.mjs

# Type-check + build de produção em frontend/dist/
cd frontend && npm run build
```

Ao alterar o bundle `frontend/dist/`, confirme que todos os arquivos gerados em `frontend/dist/` estão declarados como `<file src="..." />` no `meta.xml`. Nunca declare `docs/`, `design/`, `README.md`, `AGENTS.md` ou `DESIGN.md` no `meta.xml`.

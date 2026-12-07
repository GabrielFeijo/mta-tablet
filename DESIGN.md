# Design System — Terminal Policial (`mta_tablet`)

Este documento define o padrão visual **Garage Night** aplicado ao recurso `mta_tablet` em consonância com os projetos da suíte (`mta_racing`, `mta_analytics_resource`, `mta_radar` e `mta_speedometer`).

## 1. Pipeline de Tokens (Single Source of Truth)

Todos os tokens de cor, superfície, borda, tipografia, raios e espaçamentos residem exclusivamente em:

- Fonte única: `design/tokens.json`
- Gerador: `design/build-tokens.mjs` (`node design/build-tokens.mjs`)
- Saídas geradas automaticamente:
  - `frontend/src/styles/tokens.css` (custom properties CSS consumidas pelo Tailwind)
  - `client/theme.lua` (`MtaTabletTheme` para rendering nativo Lua quando aplicável)
  - `frontend/public/fonts/*.ttf` (copiadas de `assets/fonts/` para carregamento 100% offline no CEF)

## 2. Paleta Garage Night

| Token | Hex / Valor | Uso Semântico |
| --- | --- | --- |
| `--bg0` (`bg0`) | `#0D0E12` | Canvas base do terminal / fundo raiz |
| `--bg1` (`bg1`) | `#13151B` | Superfície de cards, sidebar e modais |
| `--bg2` (`bg2`) | `#1A1D24` | Inputs, cabeçalhos de tabela, tags e botões secondary |
| `--bg3` (`bg3`) | `#222630` | Hover sutil e divisor de alto contraste |
| `--line` (`line`) | `rgba(255, 255, 255, 0.08)` | Bordas estruturais 1px hairline |
| `--line-strong` (`line-strong`) | `rgba(255, 255, 255, 0.16)` | Bordas de destaque, placas e seleções |
| `--ink` (`ink`) | `#F3F4F6` | Texto principal |
| `--ink-dim` (`ink-dim`) | `#9CA3AF` | Rótulos secundários e descrições |
| `--ink-faint` (`ink-faint`) | `#6B7280` | Metadados, placeholders e cabeçalhos sutis |
| `--signal` (`signal`) | `#D9482F` | Acento primário, ações de comando/autuação e foco |
| `--signal-deep` (`signal-deep`) | `#9F2E1A` | Bordas/estados profundos do acento primário |
| `--brass` (`brass`) | `#C8A455` | Valores monetários, placas veiculares, IDs e alertas VIP |
| `--ok` (`ok`) | `#38A169` | Status `Livre`, cidadão online e CNH regular |
| `--warn` (`warn`) | `#D69E2E` | Advertências operacionais e status algemado/custódia |

## 3. Tipografia & Números Tabulares

Carregamento offline via `@font-face` (`font-display: block`) em `frontend/index.html`:

- **UI / Corpo (`font-sans`)**: `Inter Tight` (`./fonts/ui.ttf`, weights `100..900`)
- **Display (`font-display`)**: `Barlow Condensed` (`./fonts/display-medium.ttf` weight `500`, `./fonts/display.ttf` weight `600`)
- **Monospace (`font-mono`)**: `JetBrains Mono` (`./fonts/mono.ttf`, weights `100..800`) — obrigatório com `tabular-nums` em IDs (`#1`), placas (`R34-9981`), valores monetários (`R$ 13.800`), tempo de pena (`70 min`) e RGB.

## 4. Regras Rígidas de CEF (Multi Theft Auto)

1. **Zero gradientes / zero blur / zero box-shadow exagerado**: superfícies sólidas separadas exclusivamente por bordas 1px `border-line`.
2. **Raios contidos (`rounded-sm` / `rounded-md`)**: `2px` e `4px` (definidos em `design/tokens.json` e `tailwind.config.js`). Evitar `rounded-xl`, `rounded-2xl` ou pílulas genéricas.
3. **Zero `<select>` nativo no CEF**: o componente `Select` (`frontend/src/components/ui/select.tsx`) utiliza **React Portal (`createPortal` em `document.body`)** com cálculo dinâmico de coordenadas (`getBoundingClientRect`), fechamento por clique externo e integração com a cascata `mta:escape`.
4. **Cascata de fechamento no `ESC`**:
   - Prioridade 1: `Select` dropdown aberto consome `mta:escape` e fecha apenas o menu.
   - Prioridade 2: `ConfirmModal` aberto consome `mta:escape` e cancela apenas a confirmação.
   - Prioridade 3: Nenhum overlay ativo -> fecha o CEF do tablet enviando `closeTablet`.
5. **Layout viewport-locked**: resolução máxima configurável em `Config.UI` (`1280×760`), sidebar fixa `220px`, área principal rolável apenas verticalmente (`overflow-x-hidden`).
6. **Ciclo de vida CEF isolado por abertura**: `MtaTabletUI.open()` sempre instancia um `createBrowser` novo e `MtaTabletUI.close()` destrói o elemento e desregistra os handlers (`onClientRender`, `onClientClick`, `onClientCursorMove`, `onClientKey`, `onClientRestore`), evitando corrupção de textura transparente no D3D9 ao fechar e reabrir o painel.

## 5. Inventário de Componentes

- **Kit base (`frontend/src/components/ui/`)**: `Button`, `Card`, `Stat`, `Tag`, `Table`, `Tabs`, `ToastProvider`, `EmptyState`, `Meter`, `Select`, `tone.ts`.
- **Componentes de domínio (`frontend/src/components/`)**:
  - `TabletEmblem`: emblema tático SVG inline do departamento.
  - `NoticeBanner`: faixas de estado prisional, sucesso e erro.
  - `CitizenContextBar`: barra persistente com cidadão consultado, status online/prisional e atalhos rápidos.
  - `ConfirmModal`: confirmação explícita antes de mutações críticas (autuar, prender, conceder alvará de soltura).
- **7 Abas (`frontend/src/pages/`)**: `SearchTab`, `NearbyTab`, `RgTab`, `VehiclesTab`, `FinesTab`, `HistoryTab`, `PrisonTab`.

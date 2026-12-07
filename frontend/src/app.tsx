import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  Car,
  FileText,
  FileWarning,
  History,
  Lock,
  Radar,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type {
  ActionFeedback,
  CitizenDossier,
  CitizenSummary,
  NearbyCitizen,
  TabKey,
  TabletSession,
} from '@/types/tablet';
import { normalizeArray } from '@/lib/formatters';
import { sendMtaAction, subscribeMtaMessages } from '@/lib/mta-bridge';
import { SearchTab } from '@/pages/search-tab';
import { NearbyTab } from '@/pages/nearby-tab';
import { RgTab } from '@/pages/rg-tab';
import { VehiclesTab } from '@/pages/vehicles-tab';
import { FinesTab } from '@/pages/fines-tab';
import { HistoryTab } from '@/pages/history-tab';
import { PrisonTab } from '@/pages/prison-tab';
import { CitizenContextBar } from '@/components/citizen-context-bar';
import { ConfirmModal, type ConfirmRequest } from '@/components/confirm-modal';
import { TabletEmblem } from '@/components/tablet-emblem';
import { Button, Tabs, Tag, Toast } from '@/components/ui';

const NAV_TABS: Array<{ key: TabKey; label: string; icon: typeof Search }> = [
  { key: 'search', label: 'Busca', icon: Search },
  { key: 'nearby', label: 'Próximos', icon: Radar },
  { key: 'rg', label: 'Registro Geral', icon: FileText },
  { key: 'vehicles', label: 'Veículos', icon: Car },
  { key: 'fines', label: 'Multas', icon: FileWarning },
  { key: 'history', label: 'Antecedentes', icon: History },
  { key: 'prison', label: 'Prisão', icon: Lock },
];

const DOSSIER_TABS = new Set<TabKey>(['rg', 'vehicles', 'fines', 'history', 'prison']);

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('search');
  const [session, setSession] = useState<TabletSession | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [headerQuery, setHeaderQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CitizenSummary[]>([]);
  const [dossier, setDossier] = useState<CitizenDossier | null>(null);
  const [nearby, setNearby] = useState<NearbyCitizen[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [prefilledPlate, setPrefilledPlate] = useState<string | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

  const confirmOpenRef = useRef(false);
  confirmOpenRef.current = confirmRequest !== null;
  const searchFromHeaderRef = useRef(false);

  useEffect(() => {
    const unsubscribe = subscribeMtaMessages((msg) => {
      if (msg.type === 'session') {
        setSession({
          ...msg.data,
          penalCode: normalizeArray(msg.data.penalCode),
        });
      } else if (msg.type === 'searchResults') {
        const list = normalizeArray(msg.data);
        setSearchResults(list);
        if (searchFromHeaderRef.current) {
          searchFromHeaderRef.current = false;
          if (list.length !== 1) {
            setActiveTab('search');
          }
        }
      } else if (msg.type === 'dossier') {
        if (msg.data) {
          setDossier({
            ...msg.data,
            vehicles: normalizeArray(msg.data.vehicles),
            fines: normalizeArray(msg.data.fines),
            records: normalizeArray(msg.data.records),
          });
        } else {
          setDossier(null);
        }
      } else if (msg.type === 'nearby') {
        setNearby(normalizeArray(msg.data));
        setLoadingNearby(false);
      } else if (msg.type === 'feedback') {
        setFeedback(msg.data);
        if (!msg.data.ok) {
          setLoadingNearby(false);
        }
      } else if (msg.type === 'escapePressed') {
        if (document.querySelector('[role="listbox"]')) {
          window.dispatchEvent(new Event('mta:escape'));
          return;
        }
        if (confirmOpenRef.current) {
          setConfirmRequest(null);
          return;
        }
        sendMtaAction('closeTablet');
      }
    });

    sendMtaAction('uiReady');
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(id);
  }, [feedback]);

  const handleSearch = (queryOverride?: string) => {
    const q = (queryOverride ?? searchQuery).trim();
    if (!q) {
      setFeedback({ ok: false, message: 'Informe um ID numérico ou nome para consultar.' });
      return;
    }
    sendMtaAction('searchCitizens', { query: q });
  };

  const handleHeaderSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const q = headerQuery.trim();
    if (!q) {
      setFeedback({ ok: false, message: 'Informe um ID numérico ou nome para consultar.' });
      return;
    }
    setSearchQuery(q);
    searchFromHeaderRef.current = true;
    sendMtaAction('searchCitizens', { query: q });
  };

  const handleSelectCitizen = (charId: number) => {
    setPrefilledPlate(null);
    sendMtaAction('loadDossier', { charId });
  };

  const handleConsultCitizen = (charId: number) => {
    setPrefilledPlate(null);
    sendMtaAction('loadDossier', { charId });
    setActiveTab('rg');
  };

  const handleGoToPrison = (charId: number) => {
    setPrefilledPlate(null);
    sendMtaAction('loadDossier', { charId });
    setActiveTab('prison');
  };

  const handleRefreshNearby = () => {
    setLoadingNearby(true);
    sendMtaAction('requestNearby');
  };

  const handleFinePlate = (plate: string) => {
    setPrefilledPlate(plate);
    setActiveTab('fines');
  };

  const handleCloseDossier = () => {
    setDossier(null);
    setPrefilledPlate(null);
    setActiveTab('search');
  };

  const handleRefreshAll = () => {
    sendMtaAction('refreshSession');
    setLoadingNearby(true);
    sendMtaAction('requestNearby');
    if (dossier) {
      sendMtaAction('loadDossier', { charId: dossier.citizen.id });
    }
  };

  if (!session) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-md border border-line bg-bg0 text-ink-dim">
        <div className="flex items-center gap-2.5 text-[13px]">
          <RefreshCw className="h-4 w-4 animate-spin text-ink-faint" strokeWidth={1.75} />
          Sincronizando terminal policial…
        </div>
      </div>
    );
  }

  const { officer, config, penalCode } = session;
  const activeTabLabel = NAV_TABS.find((t) => t.key === activeTab)?.label ?? 'Terminal';
  const showContextBar = dossier !== null && DOSSIER_TABS.has(activeTab);

  return (
    <div className="relative flex h-full w-full overflow-hidden rounded-md border border-line-strong bg-bg0 text-ink">
      <aside className="flex w-56 shrink-0 flex-col border-r border-line bg-bg1">
        <div className="space-y-2.5 px-4 py-4">
          <div className="flex items-center gap-3">
            <TabletEmblem className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold leading-5 text-ink">
                {config.brandTitle}
              </h1>
              <p className="truncate text-2xs text-ink-faint">{officer.name}</p>
            </div>
          </div>
          <Tag tone={officer.isLeader ? 'brass' : 'neutral'}>{officer.rankLabel}</Tag>
        </div>

        <div className="flex-1 px-2.5">
          <Tabs
            orientation="vertical"
            items={NAV_TABS.map((tab) => {
              let badge = undefined;
              if (tab.key === 'nearby' && nearby.length > 0) {
                badge = <span className="font-mono text-2xs tabular-nums text-ink-faint">{nearby.length}</span>;
              } else if (tab.key === 'vehicles' && dossier && dossier.vehicles.length > 0) {
                badge = (
                  <span className="font-mono text-2xs tabular-nums text-ink-faint">
                    {dossier.vehicles.length}
                  </span>
                );
              } else if (tab.key === 'fines' && dossier && dossier.fines.length > 0) {
                badge = (
                  <span className="font-mono text-2xs tabular-nums text-warn">
                    {dossier.fines.length}
                  </span>
                );
              } else if (tab.key === 'history' && dossier && dossier.records.length > 0) {
                badge = (
                  <span className="font-mono text-2xs tabular-nums text-ink-faint">
                    {dossier.records.length}
                  </span>
                );
              } else if (tab.key === 'prison' && dossier && dossier.citizen.custodyStatus !== 'free') {
                badge = <Tag tone="signal">Preso</Tag>;
              }
              return {
                key: tab.key,
                label: tab.label,
                icon: tab.icon,
                badge,
              };
            })}
            value={activeTab}
            onChange={setActiveTab}
          />
        </div>

        {dossier && (
          <div className="space-y-1.5 border-t border-line px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[13px] font-medium text-ink">
                {dossier.citizen.name}
              </span>
              <span className="shrink-0 font-mono text-2xs tabular-nums text-ink-faint">
                #{dossier.citizen.id}
              </span>
            </div>
            <div className="flex items-center justify-between text-2xs">
              <span className="text-ink-dim">Veículos</span>
              <span className="font-mono tabular-nums text-ink">{dossier.vehicles.length}</span>
            </div>
            <div className="flex items-center justify-between text-2xs">
              <span className="text-ink-dim">Multas</span>
              <span
                className={`font-mono tabular-nums ${
                  dossier.fines.length > 0 ? 'text-warn' : 'text-ink'
                }`}
              >
                {dossier.fines.length}
              </span>
            </div>
            <div className="flex items-center justify-between text-2xs">
              <span className="text-ink-dim">Pena</span>
              <span
                className={`font-mono tabular-nums ${
                  dossier.citizen.custodyStatus !== 'free' ? 'text-signal' : 'text-ok'
                }`}
              >
                {dossier.citizen.custodyStatus !== 'free' &&
                dossier.citizen.jailMinutesRemaining > 0
                  ? `${dossier.citizen.jailMinutesRemaining} min`
                  : 'Livre'}
              </span>
            </div>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-3">
          <h2 className="truncate text-[15px] font-semibold text-ink">{activeTabLabel}</h2>

          <div className="flex shrink-0 items-center gap-3">
            <form onSubmit={handleHeaderSearchSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="ID ou nome…"
                className="h-7 w-48 rounded-sm border border-line bg-bg2 px-2.5 text-xs text-ink placeholder:text-ink-faint outline-none transition-colors focus:border-line-strong"
              />
              <Button type="submit" variant="secondary" size="sm" icon={Search}>
                Consultar
              </Button>
            </form>

            <div className="flex items-center gap-1 border-l border-line pl-2">
              <Button variant="ghost" size="sm" title="Atualizar" onClick={handleRefreshAll}>
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                title="Fechar (ESC)"
                onClick={() => sendMtaAction('closeTablet')}
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {showContextBar && dossier && (
            <CitizenContextBar
              dossier={dossier}
              activeTab={activeTab}
              onGoToFines={() => setActiveTab('fines')}
              onGoToPrison={() => setActiveTab('prison')}
              onCloseDossier={handleCloseDossier}
            />
          )}

          {activeTab === 'search' && (
            <SearchTab
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              searchResults={searchResults}
              dossier={dossier}
              onSearch={handleSearch}
              onSelectCitizen={handleSelectCitizen}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'nearby' && (
            <NearbyTab
              nearby={nearby}
              radiusMeters={config.nearbyRadiusMeters}
              loadingNearby={loadingNearby}
              onRefreshNearby={handleRefreshNearby}
              onConsultCitizen={handleConsultCitizen}
              onGoToPrison={handleGoToPrison}
            />
          )}

          {activeTab === 'rg' && (
            <RgTab dossier={dossier} onGoToSearch={() => setActiveTab('search')} />
          )}

          {activeTab === 'vehicles' && (
            <VehiclesTab
              dossier={dossier}
              onFinePlate={handleFinePlate}
              onGoToSearch={() => setActiveTab('search')}
            />
          )}

          {activeTab === 'fines' && (
            <FinesTab
              dossier={dossier}
              config={config}
              prefilledPlate={prefilledPlate}
              onClearPrefilledPlate={() => setPrefilledPlate(null)}
              onRequestConfirm={setConfirmRequest}
              onGoToSearch={() => setActiveTab('search')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryTab
              dossier={dossier}
              isLeader={officer.isLeader}
              onGoToSearch={() => setActiveTab('search')}
            />
          )}

          {activeTab === 'prison' && (
            <PrisonTab
              dossier={dossier}
              penalCode={penalCode}
              config={config}
              canRelease={officer.canRelease}
              onRequestConfirm={setConfirmRequest}
              onGoToSearch={() => setActiveTab('search')}
            />
          )}
        </main>
      </div>

      {feedback && <Toast message={feedback.message} ok={feedback.ok} />}

      <ConfirmModal request={confirmRequest} onClose={() => setConfirmRequest(null)} />
    </div>
  );
}

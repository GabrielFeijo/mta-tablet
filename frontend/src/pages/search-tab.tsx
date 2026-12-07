import type { FormEvent } from 'react';
import {
  ArrowRight,
  Car,
  FileText,
  Lock,
  Receipt,
  Scale,
  Search,
  Users,
} from 'lucide-react';
import { Button, Card, EmptyState, Stat, Tag } from '@/components/ui';
import { NoticeBanner } from '@/components/notice-banner';
import { CUSTODY_META, formatMoney, formatPlaytime, normalizeArray } from '@/lib/formatters';
import { cn } from '@/lib/cn';
import type { CitizenDossier, CitizenSummary, TabKey } from '@/types/tablet';

export interface SearchTabProps {
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  searchResults: CitizenSummary[];
  dossier: CitizenDossier | null;
  onSearch: (q: string) => void;
  onSelectCitizen: (charId: number) => void;
  onNavigateTab: (tab: TabKey) => void;
}

export function SearchTab({
  searchQuery,
  onSearchQueryChange,
  searchResults,
  dossier,
  onSearch,
  onSelectCitizen,
  onNavigateTab,
}: SearchTabProps) {
  const results = normalizeArray(searchResults);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  const vehicles = dossier ? normalizeArray(dossier.vehicles) : [];
  const fines = dossier ? normalizeArray(dossier.fines) : [];
  const records = dossier ? normalizeArray(dossier.records) : [];
  const totalDebt = fines.reduce((sum, fine) => sum + (Number(fine.amount) || 0), 0);
  const totalPrisonMinutes = records.reduce(
    (sum, rec) => sum + (Number(rec.prisonTime) || 0),
    0,
  );

  const citizen = dossier?.citizen ?? null;
  const custodyMeta = citizen
    ? CUSTODY_META[citizen.custodyStatus] ?? CUSTODY_META.free
    : null;

  return (
    <div className="space-y-4">
      <Card title="Consultar cidadão">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="ID numérico ou nome parcial do cidadão (ex: 1 ou Rafa)"
              className="w-full rounded-sm border border-line bg-bg0 px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-line-strong focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md" icon={Search} className="shrink-0">
            Buscar
          </Button>
        </form>
      </Card>

      {results.length > 1 && (
        <Card
          title="Resultados encontrados"
          action={<Tag tone="brass">{results.length} cidadãos</Tag>}
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((item) => {
              const itemCustody = CUSTODY_META[item.custodyStatus] ?? CUSTODY_META.free;
              const isSelected = citizen?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectCitizen(item.id)}
                  className={cn(
                    'flex flex-col gap-2 rounded-md border bg-bg2 p-3 text-left transition-colors hover:border-line-strong hover:bg-bg3',
                    isSelected ? 'border-brass' : 'border-line',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium tabular-nums text-brass">
                      #{item.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Tag tone={item.online ? 'ok' : 'neutral'}>
                        {item.online ? 'Online' : 'Offline'}
                      </Tag>
                      <Tag tone={itemCustody.tone}>{itemCustody.label}</Tag>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="truncate text-xs text-ink-dim">
                      {item.job || 'Sem ocupação declarada'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {dossier && citizen && custodyMeta ? (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat
              label="Veículos"
              value={vehicles.length}
              hint={vehicles.length === 1 ? '1 veículo no DETRAN' : 'Frota registrada'}
              tone="neutral"
            />
            <Stat
              label="Multas abertas"
              value={fines.length}
              hint={formatMoney(totalDebt)}
              tone="brass"
            />
            <Stat
              label="Antecedentes"
              value={records.length}
              hint={
                records.length > 0
                  ? `${totalPrisonMinutes} min acumulados`
                  : 'Sem passagens registradas'
              }
              tone={records.length > 0 ? 'signal' : 'neutral'}
            />
            <Stat
              label="Tempo na cidade"
              value={formatPlaytime(dossier.rg.playedMinutes)}
              hint={dossier.rg.city || 'Los Santos'}
              tone="neutral"
            />
          </div>

          <Card
            title="Resumo cadastral"
            action={
              <span className="font-mono text-xs font-medium tabular-nums text-brass">
                ID #{citizen.id}
              </span>
            }
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-medium text-ink">{citizen.name}</p>
                  <p className="text-xs text-ink-dim">
                    RG: <span className="font-mono tabular-nums">{dossier.rg.documentNumber || '—'}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={citizen.online ? 'ok' : 'neutral'}>
                    {citizen.online ? 'Online' : 'Offline'}
                  </Tag>
                  <Tag tone={custodyMeta.tone}>{custodyMeta.label}</Tag>
                </div>
              </div>

              {citizen.custodyStatus !== 'free' && (
                <NoticeBanner
                  tone={
                    custodyMeta.tone === 'signal'
                      ? 'signal'
                      : custodyMeta.tone === 'warn'
                        ? 'warn'
                        : 'ok'
                  }
                >
                  <span className="font-medium">{custodyMeta.label}</span> —{' '}
                  <span className="font-mono tabular-nums">
                    {citizen.jailMinutesRemaining} min
                  </span>{' '}
                  restantes
                  {citizen.jailReason ? ` (${citizen.jailReason})` : '.'}
                </NoticeBanner>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-sm border border-line bg-bg2 px-3 py-2.5">
                  <p className="text-2xs text-ink-faint">Ocupação</p>
                  <p className="mt-1 truncate text-xs font-medium text-ink">
                    {citizen.job || 'Desempregado'}
                  </p>
                </div>
                <div className="rounded-sm border border-line bg-bg2 px-3 py-2.5">
                  <p className="text-2xs text-ink-faint">CNH</p>
                  <div className="mt-1">
                    <Tag tone={citizen.hasDriverLicense ? 'ok' : 'neutral'}>
                      {citizen.hasDriverLicense ? 'Habilitado' : 'Não possui'}
                    </Tag>
                  </div>
                </div>
                <div className="rounded-sm border border-line bg-bg2 px-3 py-2.5">
                  <p className="text-2xs text-ink-faint">Porte de arma</p>
                  <div className="mt-1">
                    <Tag tone={citizen.hasWeaponLicense ? 'brass' : 'neutral'}>
                      {citizen.hasWeaponLicense ? 'Autorizado' : 'Sem porte'}
                    </Tag>
                  </div>
                </div>
                <div className="rounded-sm border border-line bg-bg2 px-3 py-2.5">
                  <p className="text-2xs text-ink-faint">Status VIP</p>
                  <div className="mt-1">
                    <Tag tone={citizen.isVip ? 'brass' : 'neutral'}>
                      {citizen.isVip ? 'VIP ativo' : 'Padrão'}
                    </Tag>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={FileText}
                  onClick={() => onNavigateTab('rg')}
                >
                  Registro Geral
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Car}
                  onClick={() => onNavigateTab('vehicles')}
                >
                  Veículos
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Receipt}
                  onClick={() => onNavigateTab('fines')}
                >
                  Multas
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Scale}
                  onClick={() => onNavigateTab('history')}
                >
                  Antecedentes
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={Lock}
                  onClick={() => onNavigateTab('prison')}
                >
                  Prender / Custódia
                </Button>
              </div>
            </div>
          </Card>
        </>
      ) : (
        <Card>
          <EmptyState
            icon={Search}
            title={
              results.length > 1
                ? 'Selecione um cidadão na lista acima'
                : 'Nenhum dossiê carregado'
            }
            hint={
              results.length > 1
                ? 'Clique em um dos registros encontrados para abrir o prontuário completo.'
                : 'Pesquise por ID numérico ou nome parcial acima, ou abra a aba Próximos para consultar cidadãos ao redor.'
            }
            action={
              <Button
                variant="secondary"
                size="sm"
                icon={Users}
                onClick={() => onNavigateTab('nearby')}
              >
                Abrir Próximos
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            }
          />
        </Card>
      )}
    </div>
  );
}

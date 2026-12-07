import { Scale, Search } from 'lucide-react';
import { Button, Card, EmptyState, Stat, Table, Tag } from '@/components/ui';
import { CUSTODY_META, normalizeArray } from '@/lib/formatters';
import type { CitizenDossier } from '@/types/tablet';

export interface HistoryTabProps {
  dossier: CitizenDossier | null;
  isLeader: boolean;
  onGoToSearch: () => void;
}

export function HistoryTab({ dossier, isLeader, onGoToSearch }: HistoryTabProps) {
  if (!dossier) {
    return (
      <Card>
        <EmptyState
          icon={Scale}
          title="Nenhum cidadão selecionado"
          hint="Consulte um cidadão na aba Busca para consultar os antecedentes criminais."
          action={
            <Button variant="primary" size="sm" icon={Search} onClick={onGoToSearch}>
              Ir para Busca
            </Button>
          }
        />
      </Card>
    );
  }

  const records = normalizeArray(dossier.records);
  const totalMinutes = records.reduce(
    (sum, rec) => sum + (Number(rec.prisonTime) || 0),
    0,
  );
  const custody = CUSTODY_META[dossier.citizen.custodyStatus] ?? CUSTODY_META.free;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Stat
          label="Passagens registradas"
          value={records.length}
          hint={records.length === 1 ? '1 ocorrência' : 'Registros no prontuário'}
          tone={records.length > 0 ? 'signal' : 'neutral'}
        />
        <Stat
          label="Pena acumulada"
          value={`${totalMinutes} min`}
          hint="Total histórico cumprido"
          tone="brass"
        />
        <Stat
          label="Situação atual"
          value={custody.label}
          hint={
            dossier.citizen.custodyStatus !== 'free'
              ? `${dossier.citizen.jailMinutesRemaining} min restantes`
              : 'Sem pendência prisional'
          }
          tone={custody.tone}
        />
      </div>

      <Card
        title={`Antecedentes criminais de ${dossier.citizen.name}`}
        flush
        action={
          <Tag tone={records.length > 0 ? 'signal' : 'ok'}>
            {records.length > 0 ? `${records.length} registros` : 'Ficha limpa'}
          </Tag>
        }
      >
        {records.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Scale}
              title="Ficha criminal limpa"
              hint="Nenhuma passagem ou prisão foi registrada para este cidadão."
            />
          </div>
        ) : (
          <Table>
            <thead>
              <tr className="border-b border-line bg-bg2 text-left text-2xs font-medium text-ink-faint">
                <th className="px-3.5 py-2.5 font-medium">#ID</th>
                <th className="px-3.5 py-2.5 font-medium">Artigos</th>
                <th className="px-3.5 py-2.5 font-medium">Pena</th>
                <th className="px-3.5 py-2.5 font-medium">Descrição do ocorrido</th>
                <th className="px-3.5 py-2.5 font-medium">Oficial responsável</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {records.map((entry) => (
                <tr key={entry.id} className="transition-colors hover:bg-bg2/60">
                  <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-ink-dim">
                    #{entry.id}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-xs text-ink">
                    {entry.articles}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-xs font-medium tabular-nums text-signal">
                    {entry.prisonTime} min
                  </td>
                  <td className="px-3.5 py-2.5 text-xs text-ink-dim">{entry.description}</td>
                  <td
                    className={
                      isLeader
                        ? 'px-3.5 py-2.5 text-xs font-medium text-brass'
                        : 'px-3.5 py-2.5 text-xs text-ink-dim'
                    }
                  >
                    {entry.officer}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}

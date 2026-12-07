import { Lock, Radar, RefreshCw, UserCheck } from 'lucide-react';
import { Button, Card, EmptyState, Table, Tag } from '@/components/ui';
import { CUSTODY_META, formatDistance, normalizeArray } from '@/lib/formatters';
import type { NearbyCitizen } from '@/types/tablet';

export interface NearbyTabProps {
  nearby: NearbyCitizen[];
  radiusMeters: number;
  loadingNearby: boolean;
  onRefreshNearby: () => void;
  onConsultCitizen: (charId: number) => void;
  onGoToPrison: (charId: number) => void;
}

export function NearbyTab({
  nearby,
  radiusMeters,
  loadingNearby,
  onRefreshNearby,
  onConsultCitizen,
  onGoToPrison,
}: NearbyTabProps) {
  const citizens = normalizeArray(nearby);

  return (
    <Card
      title={`Cidadãos no raio de ${radiusMeters}m`}
      flush
      action={
        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          disabled={loadingNearby}
          onClick={onRefreshNearby}
        >
          {loadingNearby ? 'Atualizando...' : 'Atualizar'}
        </Button>
      }
    >
      {citizens.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={Radar}
            title="Nenhum cidadão próximo detectado"
            hint={`Nenhum civil encontrado em um raio de ${radiusMeters} metros da sua posição atual.`}
            action={
              <Button
                variant="secondary"
                size="sm"
                icon={RefreshCw}
                disabled={loadingNearby}
                onClick={onRefreshNearby}
              >
                Atualizar varredura
              </Button>
            }
          />
        </div>
      ) : (
        <Table>
          <thead>
            <tr className="border-b border-line bg-bg2 text-left text-2xs font-medium text-ink-faint">
              <th className="px-3.5 py-2.5 font-medium">ID</th>
              <th className="px-3.5 py-2.5 font-medium">Nome</th>
              <th className="px-3.5 py-2.5 font-medium">Distância</th>
              <th className="px-3.5 py-2.5 font-medium">Algemas</th>
              <th className="px-3.5 py-2.5 font-medium">Veículo</th>
              <th className="px-3.5 py-2.5 font-medium">Situação prisional</th>
              <th className="px-3.5 py-2.5 text-right font-medium">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {citizens.map((item) => {
              const custody = CUSTODY_META[item.custodyStatus] ?? CUSTODY_META.free;
              return (
                <tr key={item.charId} className="transition-colors hover:bg-bg2/60">
                  <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-brass">
                    #{item.charId}
                  </td>
                  <td className="px-3.5 py-2.5 text-xs font-medium text-ink">{item.name}</td>
                  <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-ink-dim">
                    {formatDistance(item.distance)}
                  </td>
                  <td className="px-3.5 py-2.5">
                    {item.isHandcuffed ? (
                      <Tag tone="warn">Algemado</Tag>
                    ) : (
                      <Tag tone="neutral">Livre</Tag>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-xs">
                    {item.vehiclePlate ? (
                      <span className="inline-block rounded-sm border border-line-strong bg-bg2 px-2 py-0.5 font-mono text-xs tabular-nums text-brass">
                        {item.vehiclePlate}
                      </span>
                    ) : (
                      <span className="text-ink-faint">A pé</span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <Tag tone={custody.tone}>{custody.label}</Tag>
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={UserCheck}
                        onClick={() => onConsultCitizen(item.charId)}
                      >
                        Consultar
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={Lock}
                        onClick={() => onGoToPrison(item.charId)}
                      >
                        Prisão
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </Card>
  );
}

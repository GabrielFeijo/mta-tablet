import { Car, Receipt, Search } from 'lucide-react';
import { Button, Card, EmptyState, Table, Tag } from '@/components/ui';
import { formatMoney, normalizeArray } from '@/lib/formatters';
import type { CitizenDossier } from '@/types/tablet';

export interface VehiclesTabProps {
  dossier: CitizenDossier | null;
  onFinePlate: (plate: string) => void;
  onGoToSearch: () => void;
}

function resolveRgb(rgb: [number, number, number] | number[] | undefined): [number, number, number] {
  const arr = normalizeArray(rgb);
  const r = Math.max(0, Math.min(255, Math.floor(Number(arr[0]) || 0)));
  const g = Math.max(0, Math.min(255, Math.floor(Number(arr[1]) || 0)));
  const b = Math.max(0, Math.min(255, Math.floor(Number(arr[2]) || 0)));
  return [r, g, b];
}

export function VehiclesTab({ dossier, onFinePlate, onGoToSearch }: VehiclesTabProps) {
  if (!dossier) {
    return (
      <Card>
        <EmptyState
          icon={Car}
          title="Nenhum cidadão selecionado"
          hint="Consulte um cidadão na aba Busca para listar a frota registrada."
          action={
            <Button variant="primary" size="sm" icon={Search} onClick={onGoToSearch}>
              Ir para Busca
            </Button>
          }
        />
      </Card>
    );
  }

  const vehicles = normalizeArray(dossier.vehicles);

  return (
    <Card
      title={`Frota registrada de ${dossier.citizen.name}`}
      flush
      action={
        <Tag tone={vehicles.length > 0 ? 'brass' : 'neutral'}>
          {vehicles.length} {vehicles.length === 1 ? 'veículo' : 'veículos'}
        </Tag>
      }
    >
      {vehicles.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={Car}
            title="Nenhum veículo registrado"
            hint="Este cidadão não possui veículos cadastrados em seu nome."
          />
        </div>
      ) : (
        <Table>
          <thead>
            <tr className="border-b border-line bg-bg2 text-left text-2xs font-medium text-ink-faint">
              <th className="px-3.5 py-2.5 font-medium">ID</th>
              <th className="px-3.5 py-2.5 font-medium">Modelo</th>
              <th className="px-3.5 py-2.5 font-medium">Placa</th>
              <th className="px-3.5 py-2.5 font-medium">Cor principal</th>
              <th className="px-3.5 py-2.5 font-medium">Valor estimado</th>
              <th className="px-3.5 py-2.5 text-right font-medium">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {vehicles.map((vehicle) => {
              const [r, g, b] = resolveRgb(vehicle.rgb);
              const rgbLabel = `RGB(${r}, ${g}, ${b})`;
              return (
                <tr key={vehicle.id} className="transition-colors hover:bg-bg2/60">
                  <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-ink-dim">
                    #{vehicle.id}
                  </td>
                  <td className="px-3.5 py-2.5 text-xs font-medium text-ink">
                    {vehicle.realName}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="inline-block rounded-sm border border-line-strong bg-bg2 px-2 py-0.5 font-mono text-xs tabular-nums text-brass">
                      {vehicle.plate}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <div className="inline-flex items-center gap-2" title={rgbLabel}>
                      <span
                        className="inline-block h-4 w-6 shrink-0 rounded-sm border border-line-strong"
                        style={{ backgroundColor: `rgb(${r}, ${g}, ${b})` }}
                        title={rgbLabel}
                      />
                      <span className="font-mono text-xs tabular-nums text-ink-dim">
                        {rgbLabel}
                      </span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-brass">
                    {formatMoney(vehicle.estimatedValue)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Receipt}
                      onClick={() => onFinePlate(vehicle.plate)}
                    >
                      Multar placa
                    </Button>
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

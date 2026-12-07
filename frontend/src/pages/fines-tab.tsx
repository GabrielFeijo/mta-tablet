import { useEffect, useState, type FormEvent } from 'react';
import { Receipt, Search } from 'lucide-react';
import { Button, Card, EmptyState, Select, Stat, Table, Tag } from '@/components/ui';
import { NoticeBanner } from '@/components/notice-banner';
import type { ConfirmRequest } from '@/components/confirm-modal';
import { formatMoney, normalizeArray } from '@/lib/formatters';
import { sendMtaAction } from '@/lib/mta-bridge';
import type { CitizenDossier, TabletConfigPayload } from '@/types/tablet';

export interface FinesTabProps {
  dossier: CitizenDossier | null;
  config: TabletConfigPayload;
  prefilledPlate: string | null;
  onClearPrefilledPlate: () => void;
  onRequestConfirm: (req: ConfirmRequest) => void;
  onGoToSearch: () => void;
}

export function FinesTab({
  dossier,
  config,
  prefilledPlate,
  onClearPrefilledPlate,
  onRequestConfirm,
  onGoToSearch,
}: FinesTabProps) {
  const vehicles = dossier ? normalizeArray(dossier.vehicles) : [];
  const fines = dossier ? normalizeArray(dossier.fines) : [];

  const [plateChoice, setPlateChoice] = useState<string>('CUSTOM');
  const [customPlate, setCustomPlate] = useState<string>(config.defaultPlate);
  const [amountInput, setAmountInput] = useState<string>(String(config.minFineAmount));
  const [reason, setReason] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!dossier) return;
    if (prefilledPlate) {
      const matchedVehicle = normalizeArray(dossier.vehicles).some(
        (v) => v.plate === prefilledPlate,
      );
      if (matchedVehicle) {
        setPlateChoice(prefilledPlate);
        setCustomPlate(config.defaultPlate);
      } else {
        setPlateChoice('CUSTOM');
        setCustomPlate(prefilledPlate);
      }
      setFormError(null);
      return;
    }

    const firstPlate = normalizeArray(dossier.vehicles)[0]?.plate;
    setPlateChoice(firstPlate ?? 'CUSTOM');
    setCustomPlate(config.defaultPlate);
    setAmountInput(String(config.minFineAmount));
    setReason('');
    setFormError(null);
  }, [dossier?.citizen.id, prefilledPlate, config.defaultPlate, config.minFineAmount]);

  if (!dossier) {
    return (
      <Card>
        <EmptyState
          icon={Receipt}
          title="Nenhum cidadão selecionado"
          hint="Consulte um cidadão na aba Busca para gerenciar multas e emitir autuações."
          action={
            <Button variant="primary" size="sm" icon={Search} onClick={onGoToSearch}>
              Ir para Busca
            </Button>
          }
        />
      </Card>
    );
  }

  const totalDebt = fines.reduce((sum, fine) => sum + (Number(fine.amount) || 0), 0);
  const maxFine = fines.reduce(
    (highest, fine) => Math.max(highest, Number(fine.amount) || 0),
    0,
  );

  const plateOptions = [
    ...vehicles.map((v) => ({
      value: v.plate,
      label: `${v.plate} — ${v.realName}`,
    })),
    {
      value: 'CUSTOM',
      label: 'Informar placa manualmente',
    },
  ];

  const handlePlateChange = (nextValue: string) => {
    setPlateChoice(nextValue);
    setFormError(null);
    if (prefilledPlate) {
      onClearPrefilledPlate();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!config.allowIssueFine) {
      setFormError('A emissão de multas está desabilitada pela configuração do departamento.');
      return;
    }

    const finalPlate = (plateChoice === 'CUSTOM' ? customPlate : plateChoice)
      .trim()
      .toUpperCase();
    const parsedAmount = Math.floor(Number(amountInput));
    const trimmedReason = reason.trim();

    if (!finalPlate) {
      setFormError('Informe a placa do veículo ou utilize a placa padrão.');
      return;
    }
    if (
      !Number.isFinite(parsedAmount) ||
      parsedAmount < config.minFineAmount ||
      parsedAmount > config.maxFineAmount
    ) {
      setFormError(
        `O valor da multa deve estar entre ${formatMoney(config.minFineAmount)} e ${formatMoney(config.maxFineAmount)}.`,
      );
      return;
    }
    if (trimmedReason.length < 3) {
      setFormError('Descreva o motivo da autuação (mínimo de 3 caracteres).');
      return;
    }

    setFormError(null);
    onRequestConfirm({
      title: 'Confirmar emissão de multa',
      description: `Deseja registrar esta autuação no prontuário de ${dossier.citizen.name}?`,
      confirmLabel: 'Emitir autuação',
      confirmVariant: 'primary',
      details: [
        { label: 'Cidadão', value: `${dossier.citizen.name} (#${dossier.citizen.id})` },
        { label: 'Placa', value: finalPlate },
        { label: 'Valor', value: formatMoney(parsedAmount) },
        { label: 'Motivo', value: trimmedReason },
      ],
      onConfirm: () => {
        sendMtaAction('issueFine', {
          charId: dossier.citizen.id,
          plate: finalPlate,
          amount: parsedAmount,
          reason: trimmedReason,
        });
        setReason('');
        setAmountInput(String(config.minFineAmount));
        if (prefilledPlate) {
          onClearPrefilledPlate();
        }
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Stat
          label="Total de multas"
          value={fines.length}
          hint="Infrações registradas"
          tone="neutral"
        />
        <Stat
          label="Valor acumulado"
          value={formatMoney(totalDebt)}
          hint="Soma das autuações"
          tone="brass"
        />
        <Stat
          label="Maior infração"
          value={formatMoney(maxFine)}
          hint={maxFine > 0 ? 'Maior registro individual' : 'Sem infrações'}
          tone="signal"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <Card
            title="Histórico de multas"
            flush
            action={<Tag tone="neutral">{fines.length} registros</Tag>}
          >
            {fines.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Receipt}
                  title="Nenhuma multa registrada"
                  hint="Este cidadão não possui autuações registradas."
                />
              </div>
            ) : (
              <Table>
                <thead>
                  <tr className="border-b border-line bg-bg2 text-left text-2xs font-medium text-ink-faint">
                    <th className="px-3.5 py-2.5 font-medium">#ID</th>
                    <th className="px-3.5 py-2.5 font-medium">Autuador</th>
                    <th className="px-3.5 py-2.5 font-medium">Placa</th>
                    <th className="px-3.5 py-2.5 font-medium">Motivo</th>
                    <th className="px-3.5 py-2.5 text-right font-medium">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {fines.map((fine) => (
                    <tr key={fine.id} className="transition-colors hover:bg-bg2/60">
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs tabular-nums text-ink-dim">
                        #{fine.id}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-xs font-medium text-ink">
                        {fine.issuer}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
                        <span className="inline-block whitespace-nowrap rounded-sm border border-line-strong bg-bg2 px-2 py-0.5 font-mono text-xs tabular-nums text-brass">
                          {fine.plate}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-xs text-ink-dim">{fine.reason}</td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs font-medium tabular-nums text-brass">
                        {formatMoney(fine.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>

        <div className="min-w-0 xl:col-span-4">
          <Card title="Emitir autuação">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {!config.allowIssueFine && (
                <NoticeBanner tone="warn">
                  Emissão de multas desabilitada pela configuração do departamento.
                </NoticeBanner>
              )}

              {prefilledPlate && (
                <NoticeBanner tone="brass">
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      Placa selecionada: <strong className="font-mono">{prefilledPlate}</strong>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={onClearPrefilledPlate}
                    >
                      Limpar
                    </Button>
                  </div>
                </NoticeBanner>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-dim">
                  Veículo / Placa
                </label>
                <Select
                  value={plateChoice}
                  options={plateOptions}
                  onChange={handlePlateChange}
                  placeholder="Selecionar placa"
                  disabled={!config.allowIssueFine}
                />
              </div>

              {(plateChoice === 'CUSTOM' || vehicles.length === 0) && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink-dim">
                    Informar placa manualmente
                  </label>
                  <input
                    type="text"
                    value={customPlate}
                    onChange={(e) => {
                      setCustomPlate(e.target.value);
                      setFormError(null);
                    }}
                    placeholder={config.defaultPlate}
                    disabled={!config.allowIssueFine}
                    className="w-full rounded-sm border border-line bg-bg0 px-3 py-2 font-mono text-xs uppercase tabular-nums text-ink placeholder:text-ink-faint focus:border-line-strong focus:outline-none disabled:opacity-50"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-dim">
                  Valor da multa (R$)
                </label>
                <input
                  type="number"
                  min={config.minFineAmount}
                  max={config.maxFineAmount}
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    setFormError(null);
                  }}
                  disabled={!config.allowIssueFine}
                  className="w-full rounded-sm border border-line bg-bg0 px-3 py-2 font-mono text-xs tabular-nums text-ink placeholder:text-ink-faint focus:border-line-strong focus:outline-none disabled:opacity-50"
                />
                <p className="font-mono text-2xs tabular-nums text-ink-faint">
                  Limite: {formatMoney(config.minFineAmount)} até{' '}
                  {formatMoney(config.maxFineAmount)}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-dim">
                  Motivo da autuação
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Descreva a infração observada ou artigo correspondente..."
                  disabled={!config.allowIssueFine}
                  className="w-full resize-none rounded-sm border border-line bg-bg0 px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-line-strong focus:outline-none disabled:opacity-50"
                />
              </div>

              {formError && <NoticeBanner tone="warn">{formError}</NoticeBanner>}

              <Button
                type="submit"
                variant="primary"
                size="md"
                icon={Receipt}
                disabled={!config.allowIssueFine}
                className="w-full"
              >
                Emitir multa
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { Check, Lock, Search, Unlock } from 'lucide-react';
import { Button, Card, EmptyState, Tag } from '@/components/ui';
import { NoticeBanner } from '@/components/notice-banner';
import type { ConfirmRequest } from '@/components/confirm-modal';
import { CUSTODY_META, normalizeArray } from '@/lib/formatters';
import { sendMtaAction } from '@/lib/mta-bridge';
import { cn } from '@/lib/cn';
import type { CitizenDossier, PenalArticle, TabletConfigPayload } from '@/types/tablet';

export interface PrisonTabProps {
  dossier: CitizenDossier | null;
  penalCode: PenalArticle[];
  config: TabletConfigPayload;
  canRelease: boolean;
  onRequestConfirm: (req: ConfirmRequest) => void;
  onGoToSearch: () => void;
}

export function PrisonTab({
  dossier,
  penalCode,
  config,
  canRelease,
  onRequestConfirm,
  onGoToSearch,
}: PrisonTabProps) {
  const articlesList = normalizeArray(penalCode);

  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [minutesInput, setMinutesInput] = useState<string>(String(config.minArrestMinutes));
  const [articlesInput, setArticlesInput] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCodes([]);
    setMinutesInput(String(config.minArrestMinutes));
    setArticlesInput('');
    setDescription('');
    setFormError(null);
  }, [dossier?.citizen.id, config.minArrestMinutes]);

  if (!dossier) {
    return (
      <Card>
        <EmptyState
          icon={Lock}
          title="Nenhum cidadão selecionado"
          hint="Consulte um cidadão na aba Busca ou Próximos para aplicar prisão ou alvará de soltura."
          action={
            <Button variant="primary" size="sm" icon={Search} onClick={onGoToSearch}>
              Ir para Busca
            </Button>
          }
        />
      </Card>
    );
  }

  const { citizen } = dossier;
  const custody = CUSTODY_META[citizen.custodyStatus] ?? CUSTODY_META.free;
  const bannerTone =
    custody.tone === 'signal' ? 'signal' : custody.tone === 'warn' ? 'warn' : 'ok';

  const applySelectedArticles = (codes: string[]) => {
    setSelectedCodes(codes);
    const chosen = articlesList.filter((item) => codes.includes(item.code));
    if (chosen.length === 0) {
      setMinutesInput(String(config.minArrestMinutes));
      setArticlesInput('');
      return;
    }
    const totalMinutes = chosen.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0);
    const clampedMinutes = Math.max(
      config.minArrestMinutes,
      Math.min(config.maxArrestMinutes, totalMinutes),
    );
    setMinutesInput(String(clampedMinutes));
    setArticlesInput(chosen.map((item) => item.code).join(', '));
    setFormError(null);
  };

  const toggleArticle = (code: string) => {
    const exists = selectedCodes.includes(code);
    const next = exists
      ? selectedCodes.filter((item) => item !== code)
      : [...selectedCodes, code];
    applySelectedArticles(next);
  };

  const handleClearSelection = () => {
    applySelectedArticles([]);
  };

  const handleRelease = () => {
    onRequestConfirm({
      title: 'Confirmar alvará de soltura',
      description: `Deseja encerrar a pena de ${citizen.name} e liberar o cidadão imediatamente?`,
      confirmLabel: 'Conceder liberdade',
      confirmVariant: 'primary',
      details: [
        { label: 'Cidadão', value: `${citizen.name} (#${citizen.id})` },
        { label: 'Tempo restante', value: `${citizen.jailMinutesRemaining} min` },
        { label: 'Motivo atual', value: citizen.jailReason || 'Não informado' },
      ],
      onConfirm: () => {
        sendMtaAction('releaseCitizen', { charId: citizen.id });
      },
    });
  };

  const parsedMinutes = Math.floor(Number(minutesInput) || 0);
  const vipFinalMinutes = Math.max(
    1,
    Math.floor(parsedMinutes * config.vipDiscountFactor),
  );

  const handleArrestSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedArticles = articlesInput.trim();
    const trimmedDescription = description.trim();

    if (
      !Number.isFinite(parsedMinutes) ||
      parsedMinutes < config.minArrestMinutes ||
      parsedMinutes > config.maxArrestMinutes
    ) {
      setFormError(
        `O tempo de prisão deve estar entre ${config.minArrestMinutes} e ${config.maxArrestMinutes} minutos.`,
      );
      return;
    }
    if (trimmedArticles.length < 2) {
      setFormError('Informe os artigos enquadrados ou selecione no Código Penal.');
      return;
    }
    if (trimmedDescription.length < 5) {
      setFormError('Descreva o relatório da ocorrência (mínimo de 5 caracteres).');
      return;
    }

    setFormError(null);

    const details: Array<{ label: string; value: string }> = [
      { label: 'Cidadão', value: `${citizen.name} (#${citizen.id})` },
      { label: 'Pena base', value: `${parsedMinutes} min` },
    ];
    if (citizen.isVip) {
      details.push({ label: 'Pena final (VIP)', value: `${vipFinalMinutes} min` });
    }
    details.push(
      { label: 'Artigos', value: trimmedArticles },
      { label: 'Relatório', value: trimmedDescription },
    );

    onRequestConfirm({
      title: 'Confirmar recolhimento prisional',
      description: `Deseja executar a prisão de ${citizen.name}?`,
      confirmLabel: 'Executar prisão',
      confirmVariant: 'danger',
      details,
      onConfirm: () => {
        sendMtaAction('arrestCitizen', {
          charId: citizen.id,
          minutes: parsedMinutes,
          articles: trimmedArticles,
          description: trimmedDescription,
        });
        setSelectedCodes([]);
        setMinutesInput(String(config.minArrestMinutes));
        setArticlesInput('');
        setDescription('');
      },
    });
  };

  return (
    <div className="space-y-4">
      <NoticeBanner tone={bannerTone}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-medium">{custody.label}:</span> {custody.description}
          </div>
          {citizen.custodyStatus !== 'free' && (
            <span className="font-mono text-xs tabular-nums">
              {citizen.jailMinutesRemaining} min restantes
            </span>
          )}
        </div>
      </NoticeBanner>

      {citizen.custodyStatus !== 'free' ? (
        canRelease ? (
          <Card
            title="Alvará de soltura"
            action={
              <Tag tone={custody.tone}>{custody.label}</Tag>
            }
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-sm border border-line bg-bg2 px-3 py-2.5">
                  <p className="text-2xs text-ink-faint">Tempo restante</p>
                  <p className="mt-1 font-mono text-sm font-medium tabular-nums text-brass">
                    {citizen.jailMinutesRemaining} min
                  </p>
                </div>
                <div className="rounded-sm border border-line bg-bg2 px-3 py-2.5">
                  <p className="text-2xs text-ink-faint">Motivo registrado</p>
                  <p className="mt-1 text-xs text-ink">
                    {citizen.jailReason || 'Não informado'}
                  </p>
                </div>
              </div>

              <div className="flex justify-end border-t border-line pt-3">
                <Button
                  variant="primary"
                  size="md"
                  icon={Unlock}
                  onClick={handleRelease}
                >
                  Conceder liberdade
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <NoticeBanner tone="warn">
            Este cidadão está sob custódia ativa. Apenas oficiais com permissão de comando podem expedir alvará de soltura.
          </NoticeBanner>
        )
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-5">
            <Card
              title="Dosimetria — Código Penal"
              action={
                selectedCodes.length > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearSelection}
                  >
                    Limpar seleção
                  </Button>
                ) : (
                  <Tag tone="neutral">{articlesList.length} artigos</Tag>
                )
              }
            >
              {articlesList.length === 0 ? (
                <EmptyState
                  title="Código Penal vazio"
                  hint="Nenhum artigo pré-cadastrado na sessão."
                />
              ) : (
                <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                  {articlesList.map((article) => {
                    const selected = selectedCodes.includes(article.code);
                    return (
                      <button
                        key={article.code}
                        type="button"
                        onClick={() => toggleArticle(article.code)}
                        className={cn(
                          'flex w-full items-center justify-between gap-3 rounded-sm border px-3 py-2 text-left transition-colors',
                          selected
                            ? 'border-signal bg-signal/10 text-ink'
                            : 'border-line bg-bg2 text-ink-dim hover:border-line-strong hover:text-ink',
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border',
                              selected
                                ? 'border-signal bg-signal text-ink'
                                : 'border-line-strong bg-bg0 text-transparent',
                            )}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-medium text-ink">
                              {article.code}
                            </p>
                            <p className="truncate text-xs text-ink-dim">{article.title}</p>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-brass">
                          {article.minutes} min
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          <div className="min-w-0 xl:col-span-7">
            <Card title="Registrar prisão">
              <form onSubmit={handleArrestSubmit} className="space-y-3.5">
                {citizen.isVip && (
                  <NoticeBanner tone="warn">
                    Cidadão VIP: redução automática de 50% na pena aplicada (tempo final calculado:{' '}
                    <span className="font-mono font-medium tabular-nums">
                      {vipFinalMinutes} min
                    </span>
                    ).
                  </NoticeBanner>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-ink-dim">
                      Tempo de prisão (min)
                    </label>
                    <input
                      type="number"
                      min={config.minArrestMinutes}
                      max={config.maxArrestMinutes}
                      value={minutesInput}
                      onChange={(e) => {
                        setMinutesInput(e.target.value);
                        setFormError(null);
                      }}
                      className="w-full rounded-sm border border-line bg-bg0 px-3 py-2 font-mono text-xs tabular-nums text-ink placeholder:text-ink-faint focus:border-line-strong focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-ink-dim">
                      Artigos enquadrados
                    </label>
                    <input
                      type="text"
                      value={articlesInput}
                      onChange={(e) => {
                        setArticlesInput(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Ex: Art. 157, Art. 329"
                      className="w-full rounded-sm border border-line bg-bg0 px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-faint focus:border-line-strong focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink-dim">
                    Descrição / Relatório da ocorrência
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Relate o ocorrido, abordagem, apreensões e circunstâncias da prisão..."
                    className="w-full resize-none rounded-sm border border-line bg-bg0 px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-line-strong focus:outline-none"
                  />
                </div>

                {formError && <NoticeBanner tone="warn">{formError}</NoticeBanner>}

                <div className="flex items-center justify-end border-t border-line pt-3">
                  <Button type="submit" variant="danger" size="md" icon={Lock}>
                    Executar prisão
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

import { FileText, Search } from 'lucide-react';
import { Button, Card, EmptyState, Tag } from '@/components/ui';
import { NoticeBanner } from '@/components/notice-banner';
import { CUSTODY_META, formatPlaytime } from '@/lib/formatters';
import type { CitizenDossier } from '@/types/tablet';

export interface RgTabProps {
  dossier: CitizenDossier | null;
  onGoToSearch: () => void;
}

export function RgTab({ dossier, onGoToSearch }: RgTabProps) {
  if (!dossier) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          title="Nenhum cidadão selecionado"
          hint="Consulte um cidadão na aba Busca ou Próximos para inspecionar o Registro Geral."
          action={
            <Button variant="primary" size="sm" icon={Search} onClick={onGoToSearch}>
              Ir para Busca
            </Button>
          }
        />
      </Card>
    );
  }

  const { citizen, rg } = dossier;
  const custody = CUSTODY_META[citizen.custodyStatus] ?? CUSTODY_META.free;
  const bannerTone =
    custody.tone === 'signal' ? 'signal' : custody.tone === 'warn' ? 'warn' : 'ok';

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card
        title="Documento de identificação"
        action={
          <Tag tone={citizen.online ? 'ok' : 'neutral'}>
            {citizen.online ? 'Online' : 'Offline'}
          </Tag>
        }
      >
        <dl className="divide-y divide-line">
          <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
            <dt className="text-xs text-ink-dim">ID do registro</dt>
            <dd className="font-mono text-xs font-medium tabular-nums text-brass">
              #{citizen.id}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-xs text-ink-dim">Nome completo</dt>
            <dd className="text-right text-xs font-medium text-ink">{citizen.name}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-xs text-ink-dim">Número do RG</dt>
            <dd className="font-mono text-xs tabular-nums text-ink">
              {rg.documentNumber || '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-xs text-ink-dim">Data de expedição</dt>
            <dd className="font-mono text-xs tabular-nums text-ink">{rg.issueDate || '—'}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-xs text-ink-dim">Último registro</dt>
            <dd className="font-mono text-xs tabular-nums text-ink-dim">
              {rg.lastRecord || '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-xs text-ink-dim">Gênero</dt>
            <dd className="text-xs text-ink">{rg.gender || '—'}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-xs text-ink-dim">Nacionalidade</dt>
            <dd className="text-xs text-ink">{rg.nationality || '—'}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
            <dt className="text-xs text-ink-dim">Cidade</dt>
            <dd className="text-xs text-ink">{rg.city || 'Los Santos'}</dd>
          </div>
        </dl>
      </Card>

      <Card title="Credenciais & situação civil">
        <div className="space-y-4">
          <dl className="divide-y divide-line">
            <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
              <dt className="text-xs text-ink-dim">Habilitação (CNH)</dt>
              <dd>
                <Tag tone={citizen.hasDriverLicense ? 'ok' : 'neutral'}>
                  {citizen.hasDriverLicense ? 'Habilitado' : 'Não possui'}
                </Tag>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-xs text-ink-dim">Porte de arma</dt>
              <dd>
                <Tag tone={citizen.hasWeaponLicense ? 'brass' : 'neutral'}>
                  {citizen.hasWeaponLicense ? 'Autorizado' : 'Sem porte'}
                </Tag>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-xs text-ink-dim">Ocupação atual</dt>
              <dd className="text-right text-xs font-medium text-ink">
                {citizen.job || 'Desempregado'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-xs text-ink-dim">Tempo total de residência</dt>
              <dd className="font-mono text-xs font-medium tabular-nums text-ink">
                {formatPlaytime(rg.playedMinutes)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
              <dt className="text-xs text-ink-dim">Status VIP</dt>
              <dd>
                <Tag tone={citizen.isVip ? 'brass' : 'neutral'}>
                  {citizen.isVip ? 'VIP ativo' : 'Padrão'}
                </Tag>
              </dd>
            </div>
          </dl>

          <div className="border-t border-line pt-3">
            <p className="mb-2 text-2xs font-medium text-ink-faint">Situação prisional atual</p>
            <NoticeBanner tone={bannerTone}>
              <div className="space-y-1">
                <p className="font-medium">{custody.label}</p>
                <p className="text-xs opacity-90">{custody.description}</p>
                {citizen.custodyStatus !== 'free' && (
                  <p className="font-mono text-xs tabular-nums">
                    Restante: {citizen.jailMinutesRemaining} min
                    {citizen.jailReason ? ` • ${citizen.jailReason}` : ''}
                  </p>
                )}
              </div>
            </NoticeBanner>
          </div>
        </div>
      </Card>
    </div>
  );
}

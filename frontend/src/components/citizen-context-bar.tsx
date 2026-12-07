import { FileWarning, Lock, X } from 'lucide-react';
import type { CitizenDossier, TabKey } from '@/types/tablet';
import { CUSTODY_META } from '@/lib/formatters';
import { Button, Tag } from '@/components/ui';

interface CitizenContextBarProps {
  dossier: CitizenDossier;
  activeTab: TabKey;
  onGoToFines: () => void;
  onGoToPrison: () => void;
  onCloseDossier: () => void;
}

export function CitizenContextBar({
  dossier,
  activeTab,
  onGoToFines,
  onGoToPrison,
  onCloseDossier,
}: CitizenContextBarProps) {
  const { citizen } = dossier;
  const custody = CUSTODY_META[citizen.custodyStatus];
  const isJailed = citizen.custodyStatus !== 'free' && citizen.jailMinutesRemaining > 0;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-bg1 px-4 py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
        <span className="font-mono text-xs tabular-nums text-ink-dim">#{citizen.id}</span>
        <span className="truncate text-[13px] font-medium text-ink">{citizen.name}</span>
        <Tag tone={citizen.online ? 'ok' : 'neutral'}>{citizen.online ? 'Online' : 'Offline'}</Tag>
        <Tag tone={custody.tone}>
          <span>{custody.label}</span>
          {isJailed && (
            <span className="font-mono tabular-nums">({citizen.jailMinutesRemaining} min)</span>
          )}
        </Tag>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          variant={activeTab === 'fines' ? 'primary' : 'secondary'}
          size="sm"
          icon={FileWarning}
          onClick={onGoToFines}
        >
          Multar
        </Button>
        <Button
          variant={activeTab === 'prison' ? 'primary' : 'secondary'}
          size="sm"
          icon={Lock}
          onClick={onGoToPrison}
        >
          Prisão
        </Button>
        <Button variant="ghost" size="sm" icon={X} onClick={onCloseDossier}>
          Fechar ficha
        </Button>
      </div>
    </div>
  );
}

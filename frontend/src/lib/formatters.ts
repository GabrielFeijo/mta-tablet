import type { CitizenSummary } from '@/types/tablet';
import type { Tone } from '@/components/ui/tone';

export function formatMoney(amount: number | null | undefined): string {
  const num = Math.floor(Number(amount) || 0);
  return 'R$ ' + num.toLocaleString('pt-BR');
}

export function formatPlaytime(minutes: number | null | undefined): string {
  const totalMin = Math.max(0, Math.floor(Number(minutes) || 0));
  const hours = Math.floor(totalMin / 60);
  const rem = totalMin % 60;
  if (hours === 0) return `${rem}m`;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

export function formatDistance(meters: number | null | undefined): string {
  const m = Math.max(0, Math.round(Number(meters) || 0));
  return `${m} m`;
}

export function normalizeArray<T>(input: T[] | Record<string, T> | null | undefined): T[] {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  if (typeof input === 'object') return Object.values(input);
  return [];
}

export const CUSTODY_META: Record<
  CitizenSummary['custodyStatus'],
  { label: string; tone: Tone; description: string }
> = {
  free: {
    label: 'Livre',
    tone: 'ok',
    description: 'Sem restrição prisional ativa no momento.',
  },
  police_jail: {
    label: 'Detido (DP)',
    tone: 'signal',
    description: 'Cumprindo sentença policial aplicada pelo departamento.',
  },
  admin_jail: {
    label: 'Preso (Custódia)',
    tone: 'warn',
    description: 'Cumprindo sentença administrativa ou cadeia ativa.',
  },
};

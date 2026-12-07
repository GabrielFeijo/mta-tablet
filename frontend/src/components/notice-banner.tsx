import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/cn';

type NoticeTone = 'signal' | 'warn' | 'ok' | 'brass';

interface NoticeBannerProps {
  tone: NoticeTone;
  children: ReactNode;
  className?: string;
}

const NOTICE_STYLE: Record<NoticeTone, { border: string; iconClass: string; Icon: typeof AlertTriangle }> = {
  signal: { border: 'border-l-signal', iconClass: 'text-signal', Icon: AlertTriangle },
  warn: { border: 'border-l-warn', iconClass: 'text-warn', Icon: AlertTriangle },
  ok: { border: 'border-l-ok', iconClass: 'text-ok', Icon: CheckCircle2 },
  brass: { border: 'border-l-brass', iconClass: 'text-brass', Icon: Info },
};

export function NoticeBanner({ tone, children, className }: NoticeBannerProps) {
  const { border, iconClass, Icon } = NOTICE_STYLE[tone];
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-sm border border-l-2 border-line bg-bg2 p-2.5 text-xs text-ink',
        border,
        className,
      )}
    >
      <Icon className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', iconClass)} strokeWidth={1.75} />
      <span className="min-w-0 flex-1">{children}</span>
    </div>
  );
}

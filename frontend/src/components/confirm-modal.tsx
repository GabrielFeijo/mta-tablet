import { X } from 'lucide-react';
import { Button } from '@/components/ui';

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  details?: Array<{ label: string; value: string }>;
  onConfirm: () => void;
}

interface ConfirmModalProps {
  request: ConfirmRequest | null;
  onClose: () => void;
}

export function ConfirmModal({ request, onClose }: ConfirmModalProps) {
  if (!request) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg0/80 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex w-full max-w-md flex-col overflow-hidden rounded-md border border-line-strong bg-bg1"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h3 className="truncate text-sm font-semibold text-ink">{request.title}</h3>
          <Button variant="ghost" size="sm" icon={X} onClick={onClose} aria-label="Fechar" />
        </div>

        <div className="space-y-3 p-4">
          <p className="text-[13px] leading-5 text-ink-dim">{request.description}</p>

          {request.details && request.details.length > 0 && (
            <div className="space-y-1.5 rounded-sm border border-line bg-bg2 px-3 py-2.5">
              {request.details.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4 text-xs">
                  <span className="shrink-0 text-ink-faint">{row.label}</span>
                  <span className="truncate text-right font-mono tabular-nums text-ink">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant={request.confirmVariant ?? 'primary'}
            size="sm"
            onClick={() => {
              request.onConfirm();
              onClose();
            }}
          >
            {request.confirmLabel ?? 'Confirmar'}
          </Button>
        </div>
      </div>
    </div>
  );
}

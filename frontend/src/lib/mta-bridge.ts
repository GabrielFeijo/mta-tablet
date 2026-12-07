import type {
  ActionFeedback,
  CitizenDossier,
  CitizenSummary,
  NearbyCitizen,
  TabletSession,
} from '@/types/tablet';

declare global {
  interface Window {
    mta?: {
      triggerEvent: (eventName: string, ...args: unknown[]) => void;
    };
    mtaReceiveData?: (payload: MtaIncomingMessage) => void;
  }
}

export type MtaIncomingMessage =
  | { type: 'session'; data: TabletSession }
  | { type: 'searchResults'; data: CitizenSummary[] }
  | { type: 'dossier'; data: CitizenDossier | null }
  | { type: 'nearby'; data: NearbyCitizen[] }
  | { type: 'feedback'; data: ActionFeedback }
  | { type: 'escapePressed'; data: Record<string, never> };

type MessageListener = (msg: MtaIncomingMessage) => void;

const listeners = new Set<MessageListener>();
const queuedMessages: MtaIncomingMessage[] = [];

window.mtaReceiveData = (payload: MtaIncomingMessage) => {
  if (!payload || typeof payload !== 'object') return;
  if (listeners.size === 0) {
    queuedMessages.push(payload);
    return;
  }
  listeners.forEach((listener) => listener(payload));
};

function isInsideMtaCef(): boolean {
  return typeof window.mta?.triggerEvent === 'function';
}

export function subscribeMtaMessages(listener: MessageListener): () => void {
  listeners.add(listener);
  if (queuedMessages.length > 0) {
    const batch = queuedMessages.splice(0, queuedMessages.length);
    batch.forEach((msg) => listener(msg));
  }
  return () => {
    listeners.delete(listener);
  };
}

export function sendMtaAction(action: string, payload: Record<string, unknown> = {}): void {
  const message = { action, ...payload };
  if (isInsideMtaCef()) {
    window.mta!.triggerEvent('mta_tablet:cefAction', JSON.stringify(message));
    return;
  }

  void import('@/lib/dev-mock-snapshot').then((m) => m.handleDevBrowserFallback(action, payload));
}

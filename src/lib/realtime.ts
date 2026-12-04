import { EventEmitter } from 'events';

export type RealtimeEventName =
  | 'vendor.registered'
  | 'worker.registered'
  | 'product.submitted'
  | 'vendor.approved'
  | 'vendor.rejected'
  | 'vendor.changes_requested'
  | 'worker.approved'
  | 'worker.rejected'
  | 'worker.changes_requested'
  | 'product.approved'
  | 'product.rejected'
  | 'product.changes_requested'
  | 'application:created'
  | 'application:updated';

export interface RealtimeEventPayload {
  id: string;
  event: RealtimeEventName;
  entityType: 'vendor' | 'worker' | 'product';
  entityId: string;
  status: string;
  userId?: string;
  title: string;
  message: string;
  timestamp: string;
}

const globalForRealtime = globalThis as unknown as {
  __rrRealtimeBus?: EventEmitter;
  __rrRecentEvents?: RealtimeEventPayload[];
};

const bus = globalForRealtime.__rrRealtimeBus ?? new EventEmitter();
bus.setMaxListeners(200);
globalForRealtime.__rrRealtimeBus = bus;

if (!globalForRealtime.__rrRecentEvents) {
  globalForRealtime.__rrRecentEvents = [];
}

export function publishRealtimeEvent(
  payload: Omit<RealtimeEventPayload, 'id' | 'timestamp'>
): RealtimeEventPayload {
  const full: RealtimeEventPayload = {
    ...payload,
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };

  globalForRealtime.__rrRecentEvents = [
    full,
    ...(globalForRealtime.__rrRecentEvents || []),
  ].slice(0, 100);

  bus.emit('platform-event', full);

  // Also emit standard alias events
  if (payload.event === 'vendor.registered' || payload.event === 'worker.registered') {
    bus.emit('platform-event', { ...full, event: 'application:created' });
  } else if (
    payload.event.endsWith('.approved') ||
    payload.event.endsWith('.rejected') ||
    payload.event.endsWith('.changes_requested')
  ) {
    bus.emit('platform-event', { ...full, event: 'application:updated' });
  }

  return full;
}

export function subscribeRealtimeEvents(
  listener: (event: RealtimeEventPayload) => void
): () => void {
  bus.on('platform-event', listener);
  return () => {
    bus.off('platform-event', listener);
  };
}

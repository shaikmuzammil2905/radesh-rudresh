import { getSettings, updateSettings } from '@/lib/db';

export interface ExpoPushTokenRecord {
  token: string;
  platform?: string;
  deviceName?: string;
  updatedAt: string;
}

export interface StoredNotificationRecord {
  id: string;
  title: string;
  message: string;
  type: 'order' | 'booking' | 'offer' | 'system';
  timestamp: string;
  referenceId?: string;
}

export async function getRegisteredExpoTokens(): Promise<ExpoPushTokenRecord[]> {
  try {
    const settings: any = await getSettings();
    return Array.isArray(settings?.expoPushTokens) ? settings.expoPushTokens : [];
  } catch {
    return [];
  }
}

export async function registerExpoPushToken(record: ExpoPushTokenRecord): Promise<ExpoPushTokenRecord[]> {
  const token = (record.token || '').trim();
  if (!token) return [];
  const existing = await getRegisteredExpoTokens();
  const filtered = existing.filter((item) => item.token !== token);
  const next = [{ ...record, token, updatedAt: new Date().toISOString() }, ...filtered].slice(0, 200);
  await updateSettings({ expoPushTokens: next } as any);
  return next;
}

export async function getBroadcastNotifications(): Promise<StoredNotificationRecord[]> {
  try {
    const settings: any = await getSettings();
    return Array.isArray(settings?.appNotificationsFeed) ? settings.appNotificationsFeed : [];
  } catch {
    return [];
  }
}

export async function appendBroadcastNotification(
  notif: Omit<StoredNotificationRecord, 'id' | 'timestamp'>
): Promise<StoredNotificationRecord> {
  const entry: StoredNotificationRecord = {
    ...notif,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  try {
    const existing = await getBroadcastNotifications();
    const next = [entry, ...existing].slice(0, 50);
    await updateSettings({ appNotificationsFeed: next } as any);
  } catch {
    // Non-fatal
  }
  return entry;
}

export async function sendExpoPushNotification(params: {
  title: string;
  body: string;
  type?: 'order' | 'booking' | 'offer' | 'system';
  data?: Record<string, any>;
  to?: string | string[];
}): Promise<{ sentCount: number; tickets?: any[] }> {
  await appendBroadcastNotification({
    title: params.title,
    message: params.body,
    type: params.type || 'system',
    referenceId: params.data?.referenceId,
  });

  let targets: string[] = [];
  if (typeof params.to === 'string' && params.to.trim()) {
    targets = [params.to.trim()];
  } else if (Array.isArray(params.to) && params.to.length > 0) {
    targets = params.to.filter(Boolean);
  } else {
    const registered = await getRegisteredExpoTokens();
    targets = registered.map((r) => r.token);
  }

  const validTokens = targets.filter(
    (t) => t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken[')
  );

  if (validTokens.length === 0) {
    return { sentCount: 0, tickets: [] };
  }

  const messages = validTokens.map((to) => ({
    to,
    sound: 'default',
    title: params.title,
    body: params.body,
    data: {
      ...(params.data || {}),
      type: params.type || 'system',
    },
    priority: 'high',
    channelId: 'default',
  }));

  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });
    const json = await res.json();
    return {
      sentCount: validTokens.length,
      tickets: Array.isArray(json?.data) ? json.data : [json],
    };
  } catch (err) {
    console.warn('Expo push send error:', err);
    return { sentCount: 0, tickets: [] };
  }
}

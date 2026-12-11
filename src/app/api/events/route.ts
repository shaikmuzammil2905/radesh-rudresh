import { NextRequest } from 'next/server';
import { subscribeRealtimeEvents, RealtimeEventPayload } from '@/lib/realtime';
import { getNotifications } from '@/lib/db';
import { getServerSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const session = getServerSession();
  if (!session) {
    return new Response(JSON.stringify({ success: false, message: 'Authentication required.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const targetRole = session.role;
  const userId = session.role === 'admin' ? '' : session.userId;

  const encoder = new TextEncoder();
  let lastSeenNotifTime = Date.now();
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const sendEvent = (eventName: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      sendEvent('connected', { ok: true, timestamp: new Date().toISOString() });

      const unsub = subscribeRealtimeEvents((evt: RealtimeEventPayload) => {
        if (userId && evt.userId && evt.userId !== userId && targetRole !== 'admin') {
          return;
        }
        sendEvent(evt.event, evt);
        sendEvent('message', evt);
      });

      // Cross-lambda fallback: poll S3 notifications every 3.5s for new events
      const crossPoll = setInterval(async () => {
        if (closed) return;
        try {
          const notifs = await getNotifications({
            targetRole: targetRole || undefined,
            targetUserId: userId || undefined,
          });
          const fresh = notifs.filter(
            (n) => new Date(n.createdAt).getTime() > lastSeenNotifTime
          );
          if (fresh.length > 0) {
            lastSeenNotifTime = Math.max(
              lastSeenNotifTime,
              ...fresh.map((n) => new Date(n.createdAt).getTime())
            );
            for (const n of fresh.reverse()) {
              sendEvent(n.eventType, {
                id: n.id,
                event: n.eventType,
                entityId: n.referenceId,
                title: n.title,
                message: n.message,
                timestamp: n.createdAt,
              });
            }
          }
        } catch {
          // ignore transient poll errors
        }
      }, 3500);

      const keepalive = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: keepalive ${Date.now()}\n\n`));
        } catch {
          closed = true;
        }
      }, 15000);

      req.signal.addEventListener('abort', () => {
        closed = true;
        unsub();
        clearInterval(crossPoll);
        clearInterval(keepalive);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

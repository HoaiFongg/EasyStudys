import { useEffect, useState } from 'react';
import { getSupabaseClient } from './supabase';
import { SupabaseBackend } from '../services/supabaseBackend';

const PRESENCE_CHANNEL = 'easystudys:online_presence';
const HEARTBEAT_MS = 60_000;
const STALE_DB_MS = 120_000;

export function isUserOnlineNow(
  userId: string,
  isOnlineDb: boolean | undefined,
  lastSeenAt: string | null | undefined,
  liveOnlineIds: Set<string>
): boolean {
  if (liveOnlineIds.has(userId)) return true;
  if (!isOnlineDb || !lastSeenAt) return false;
  const diff = Date.now() - new Date(lastSeenAt).getTime();
  return diff >= 0 && diff <= STALE_DB_MS;
}

export function formatPresenceStatus(
  online: boolean,
  lastSeenAt: string | null | undefined,
  isEn: boolean
): string {
  if (online) return isEn ? 'Active now' : 'Đang hoạt động';
  if (!lastSeenAt) return isEn ? 'Offline' : 'Ngoại tuyến';

  const diffMs = Math.max(0, Date.now() - new Date(lastSeenAt).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return isEn ? 'Just now' : 'Vừa mới truy cập';
  if (mins < 60) return isEn ? `Active ${mins}m ago` : `Hoạt động ${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return isEn ? `Active ${hours}h ago` : `Hoạt động ${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return isEn ? `Active ${days}d ago` : `Hoạt động ${days} ngày trước`;
}

let currentOnlineIds = new Set<string>();
const listeners = new Set<(ids: Set<string>) => void>();

function notifyListeners(next: Set<string>) {
  currentOnlineIds = next;
  for (const fn of listeners) fn(next);
}

/**
 * Broadcasts current user's online presence via Supabase Realtime + DB heartbeat.
 */
export function useBroadcastPresence(userId: string | null | undefined): void {
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !userId) {
      notifyListeners(new Set());
      return;
    }

    let disposed = false;
    const channel = supabase.channel(PRESENCE_CHANNEL, {
      config: { presence: { key: userId } },
    });

    const syncState = () => {
      const state = channel.presenceState<{ user_id?: string }>();
      const next = new Set<string>();
      for (const [key, presences] of Object.entries(state)) {
        next.add(key);
        for (const p of presences) {
          if (p.user_id) next.add(p.user_id);
        }
      }
      notifyListeners(next);
    };

    channel
      .on('presence', { event: 'sync' }, syncState)
      .on('presence', { event: 'join' }, syncState)
      .on('presence', { event: 'leave' }, syncState)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && !disposed) {
          await channel.track({ user_id: userId, online_at: new Date().toISOString() });
          SupabaseBackend.pingPresence(true).catch(() => {});
        }
      });

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        SupabaseBackend.pingPresence(true).catch(() => {});
      }
    }, HEARTBEAT_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        channel.track({ user_id: userId, online_at: new Date().toISOString() }).catch(() => {});
        SupabaseBackend.pingPresence(true).catch(() => {});
      }
    };

    const handlePageHide = () => {
      SupabaseBackend.pingPresence(false).catch(() => {});
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      SupabaseBackend.pingPresence(false).catch(() => {});
      supabase.removeChannel(channel);
    };
  }, [userId]);
}

/**
 * Returns the live Set of online user IDs from the shared presence channel.
 */
export function useOnlineUserIds(enabled: boolean): Set<string> {
  const [onlineIds, setOnlineIds] = useState<Set<string>>(() =>
    enabled ? currentOnlineIds : new Set()
  );

  useEffect(() => {
    if (!enabled) {
      setOnlineIds(new Set());
      return;
    }
    setOnlineIds(currentOnlineIds);
    const handler = (next: Set<string>) => setOnlineIds(next);
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, [enabled]);

  return onlineIds;
}

import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from '../firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  onSnapshot, 
  query 
} from 'firebase/firestore';

const LOCAL_STORAGE_USER_ID_KEY = 'ruangDzikir_client_user_id';
const HEARTBEAT_INTERVAL_MS = 2.5 * 60 * 1000; // 2.5 minutes heartbeat while active (highly efficient)
const ACTIVE_TIMEOUT_MS = 6 * 60 * 1000; // 6 minutes timeout for active presence

export function getOrCreateUserId(): string {
  if (typeof window === 'undefined') return 'anonymous_user';
  let uid = localStorage.getItem(LOCAL_STORAGE_USER_ID_KEY);
  if (!uid) {
    uid = 'u_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
    localStorage.setItem(LOCAL_STORAGE_USER_ID_KEY, uid);
  }
  return uid;
}

export interface PresenceState {
  activeCount: number | null;
  isConnected: boolean;
}

export function usePresence(): PresenceState {
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const lastHeartbeatTimeRef = useRef<number>(0);
  const userIdRef = useRef<string>(getOrCreateUserId());

  // Function to send presence heartbeat
  const sendHeartbeat = useCallback(async () => {
    const userId = userIdRef.current;
    const now = Date.now();
    lastHeartbeatTimeRef.current = now;

    // 1. Send to Firestore directly
    try {
      if (db) {
        const presenceDocRef = doc(db, 'presence', userId);
        await setDoc(presenceDocRef, {
          id: userId,
          lastActiveAt: now,
          updatedAt: new Date(now).toISOString()
        }, { merge: true });
        setIsConnected(true);
      }
    } catch (err) {
      console.warn('[Presence] Firestore heartbeat error:', err);
    }

    // 2. Also send to local backend endpoint for redundancy and offline bridge
    try {
      fetch('/api/presence/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, timestamp: now })
      }).catch(() => {});
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let isMounted = true;

    // Send immediate initial heartbeat
    sendHeartbeat();

    // Setup Firestore realtime listener for active users count
    let unsubscribeFirestore: (() => void) | null = null;

    try {
      if (db) {
        const presenceColRef = collection(db, 'presence');
        const q = query(presenceColRef);

        unsubscribeFirestore = onSnapshot(
          q,
          (snapshot) => {
            if (!isMounted) return;
            setIsConnected(true);

            const now = Date.now();
            let count = 0;

            snapshot.forEach((docSnap) => {
              const data = docSnap.data();
              const lastActive = typeof data?.lastActiveAt === 'number' ? data.lastActiveAt : 0;
              if (now - lastActive <= ACTIVE_TIMEOUT_MS) {
                count++;
              }
            });

            // Ensure current active user is counted at least as 1
            const safeCount = Math.max(1, count);
            setActiveCount(safeCount);
          },
          (error) => {
            console.warn('[Presence] Firestore snapshot listener warning:', error);
            // Fallback to local API polling if Firestore listener fails
            fetchFallbackCount();
          }
        );
      } else {
        fetchFallbackCount();
      }
    } catch (e) {
      console.warn('[Presence] Failed to setup realtime listener:', e);
      fetchFallbackCount();
    }

    // Fallback fetcher from REST API
    async function fetchFallbackCount() {
      try {
        const res = await fetch('/api/presence/count');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && typeof data?.activeCount === 'number') {
            setActiveCount(Math.max(1, data.activeCount));
            setIsConnected(true);
          }
        }
      } catch (_) {
        if (isMounted && activeCount === null) {
          setActiveCount(1); // Self
        }
      }
    }

    // Periodic heartbeat timer
    const intervalTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    }, HEARTBEAT_INTERVAL_MS);

    // Event listener for tab visibility change & user activity
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastHeartbeatTimeRef.current > 2 * 60 * 1000) {
          sendHeartbeat();
        }
      }
    };

    const handleUserActivity = () => {
      const now = Date.now();
      // Throttle user activity pings to at most once per 2.5 minutes
      if (now - lastHeartbeatTimeRef.current > 2.5 * 60 * 1000) {
        sendHeartbeat();
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);
    window.addEventListener('pointerdown', handleUserActivity, { passive: true });
    window.addEventListener('keydown', handleUserActivity, { passive: true });

    return () => {
      isMounted = false;
      clearInterval(intervalTimer);
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      window.removeEventListener('pointerdown', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }, [sendHeartbeat]);

  return { activeCount, isConnected };
}

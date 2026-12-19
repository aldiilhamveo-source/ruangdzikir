import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit as firestoreLimit, 
  onSnapshot,
  getDocFromServer
} from 'firebase/firestore';
import { db } from '../firebase';
import { DeveloperMessage, DeveloperMessagesResponse, SendMessagePayload } from '../types/developerMessage';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): Error {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: false,
      isAnonymous: true,
    },
    operationType,
    path
  };
  console.warn(`[Firestore ${operationType.toUpperCase()}] at ${path}:`, errInfo);
  return new Error(errInfo.error);
}

// Get or generate a persistent local client token for ownership and rate limiting
export function getClientToken(): string {
  try {
    let token = localStorage.getItem('ruangDzikir_clientToken');
    if (!token) {
      token = 'usr_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
      localStorage.setItem('ruangDzikir_clientToken', token);
    }
    return token;
  } catch (e) {
    return 'usr_fallback_' + Date.now();
  }
}

// Local cache of message IDs created by this device
export function getMyMessageIds(): string[] {
  try {
    const raw = localStorage.getItem('ruangDzikir_myMessageIds');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    // ignore
  }
  return [];
}

export function recordMyMessageId(id: string) {
  try {
    const current = getMyMessageIds();
    if (!current.includes(id)) {
      const updated = [id, ...current].slice(0, 100);
      localStorage.setItem('ruangDzikir_myMessageIds', JSON.stringify(updated));
    }
  } catch (e) {
    // ignore
  }
}

export function removeMyMessageId(id: string) {
  try {
    const current = getMyMessageIds();
    const updated = current.filter(item => item !== id);
    localStorage.setItem('ruangDzikir_myMessageIds', JSON.stringify(updated));
  } catch (e) {
    // ignore
  }
}

// Safe error message extractor to prevent [object Object] and HTML doctype errors
function extractErrorMessage(data: any, fallback: string, status?: number): string {
  if (data) {
    if (typeof data === 'string' && data.trim()) {
      if (data.includes('<!doctype') || data.includes('<html')) {
        return 'Layanan API backend belum terhubung di hosting Vercel ini.';
      }
      return data;
    }
    if (typeof data === 'object') {
      if (typeof data.error === 'string' && data.error.trim()) {
        return data.error;
      }
      if (data.error && typeof data.error === 'object' && typeof data.error.message === 'string' && data.error.message.trim()) {
        return data.error.message;
      }
      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message;
      }
    }
  }
  if (status === 404) {
    return 'Layanan server API belum aktif di hosting ini (404).';
  }
  if (status && status >= 500) {
    return `Server sedang mengalami kendala (Status ${status}). Silakan coba lagi.`;
  }
  return fallback;
}

/**
 * Fetch paginated developer messages from Firestore with API fallback
 */
export async function fetchDeveloperMessages(
  fetchLimit: number = 20,
  before?: string,
  isAdmin: boolean = false
): Promise<DeveloperMessagesResponse> {
  const clientToken = getClientToken();
  const localMyIds = new Set(getMyMessageIds());

  // 1. Primary: Try direct Firebase Firestore
  if (db) {
    try {
      const messagesRef = collection(db, 'developer_messages');
      const q = query(messagesRef, orderBy('createdAt', 'desc'), firestoreLimit(Math.min(fetchLimit * 2, 60)));
      const querySnapshot = await getDocs(q);

      const items: DeveloperMessage[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data) return;

        const isPublished = data.status === 'published';
        if (!isAdmin && !isPublished) return;

        const isOwner = Boolean(
          (data.clientToken && data.clientToken === clientToken) || 
          localMyIds.has(docSnap.id)
        );

        items.push({
          id: data.id || docSnap.id,
          displayName: data.displayName || 'Hamba Allah',
          isAnonymous: Boolean(data.isAnonymous),
          message: data.message || '',
          createdAt: data.createdAt || new Date().toISOString(),
          status: data.status || 'published',
          isOwner
        });
      });

      // Filter by before if requested
      let filtered = items;
      if (before) {
        const beforeTime = new Date(before).getTime();
        if (!isNaN(beforeTime)) {
          filtered = items.filter(m => new Date(m.createdAt).getTime() < beforeTime);
        }
      }

      const paged = filtered.slice(0, fetchLimit);
      const hasMore = filtered.length > fetchLimit;

      return {
        success: true,
        messages: paged,
        hasMore,
        totalCount: items.length
      };
    } catch (firestoreErr) {
      console.warn('[Firestore] Direct fetch failed, trying HTTP API fallback:', firestoreErr);
      handleFirestoreError(firestoreErr, OperationType.LIST, 'developer_messages');
    }
  }

  // 2. Secondary: Fallback to REST API (e.g. In Cloud Run or local dev server)
  try {
    const params = new URLSearchParams();
    params.set('limit', String(fetchLimit));
    if (before) params.set('before', before);
    if (isAdmin) params.set('admin', 'true');

    const response = await fetch(`/api/developer-messages?${params.toString()}`, {
      headers: {
        'Accept': 'application/json',
        'x-client-token': clientToken,
        ...(isAdmin ? { 'x-admin-role': 'true' } : {})
      }
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // Returned HTML instead of JSON (e.g., Vercel SPA rewrite fallback)
      return { success: true, messages: [], hasMore: false, totalCount: 0 };
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(extractErrorMessage(errData, 'Pesan belum dapat dimuat.', response.status));
    }

    const data: DeveloperMessagesResponse = await response.json();
    if (data.messages && Array.isArray(data.messages)) {
      data.messages = data.messages.map(msg => ({
        ...msg,
        isOwner: msg.isOwner || localMyIds.has(msg.id)
      }));
    }

    return data;
  } catch (err: any) {
    throw new Error(extractErrorMessage(err, 'Pesan belum dapat dimuat. Silakan periksa koneksi.'));
  }
}

/**
 * Submit a new developer message to Firestore with API fallback
 */
export async function sendDeveloperMessage(payload: SendMessagePayload): Promise<DeveloperMessage> {
  const clientToken = getClientToken();
  const id = 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  const nowIso = new Date().toISOString();

  const sanitizedMessage: DeveloperMessage = {
    id,
    displayName: payload.displayName.trim().slice(0, 100) || 'Hamba Allah',
    isAnonymous: Boolean(payload.isAnonymous),
    message: payload.message.trim().slice(0, 1500),
    createdAt: nowIso,
    status: 'published',
    isOwner: true
  };

  // 1. Primary: Save directly to Firestore Cloud Database
  if (db) {
    try {
      const docRef = doc(db, 'developer_messages', id);
      await setDoc(docRef, {
        id,
        displayName: sanitizedMessage.displayName,
        isAnonymous: sanitizedMessage.isAnonymous,
        message: sanitizedMessage.message,
        createdAt: nowIso,
        status: 'published',
        clientToken
      });

      recordMyMessageId(id);
      return sanitizedMessage;
    } catch (firestoreErr) {
      console.warn('[Firestore] Direct write failed, falling back to HTTP API:', firestoreErr);
      handleFirestoreError(firestoreErr, OperationType.WRITE, `developer_messages/${id}`);
    }
  }

  // 2. Secondary: Fallback to REST API
  try {
    const response = await fetch('/api/developer-messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-client-token': clientToken
      },
      body: JSON.stringify({
        ...payload,
        userId: clientToken,
        clientToken
      })
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Layanan penyimpanan pesan belum tersedia di hosting ini.');
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(extractErrorMessage(data, 'Pesan gagal dikirim. Silakan coba lagi.', response.status));
    }

    const sentMessage: DeveloperMessage = {
      ...data.message,
      isOwner: true
    };

    recordMyMessageId(sentMessage.id);
    return sentMessage;
  } catch (err: any) {
    throw new Error(extractErrorMessage(err, 'Pesan gagal dikirim. Silakan periksa koneksi.'));
  }
}

/**
 * Update message moderation status (Admin action)
 */
export async function updateMessageStatus(id: string, status: 'published' | 'hidden' | 'deleted'): Promise<void> {
  if (db) {
    try {
      const docRef = doc(db, 'developer_messages', id);
      await updateDoc(docRef, { status });
      return;
    } catch (err) {
      console.warn('[Firestore] Update status failed:', err);
    }
  }

  try {
    const response = await fetch(`/api/developer-messages/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-admin-role': 'true'
      },
      body: JSON.stringify({ status })
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(extractErrorMessage(data, 'Gagal mengubah status pesan.', response.status));
    }
  } catch (e: any) {
    throw new Error(extractErrorMessage(e, 'Gagal mengubah status pesan.'));
  }
}

/**
 * Soft Delete a message (Allowed for message owner or Admin)
 */
export async function deleteDeveloperMessage(id: string, isAdmin: boolean = false): Promise<void> {
  const clientToken = getClientToken();

  if (db) {
    try {
      const docRef = doc(db, 'developer_messages', id);
      await updateDoc(docRef, { status: 'deleted' });
      removeMyMessageId(id);
      return;
    } catch (err) {
      console.warn('[Firestore] Direct delete failed:', err);
    }
  }

  try {
    const response = await fetch(`/api/developer-messages/${id}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'x-client-token': clientToken,
        ...(isAdmin ? { 'x-admin-role': 'true' } : {})
      }
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(extractErrorMessage(data, 'Gagal menghapus pesan.', response.status));
    }
  } catch (e: any) {
    throw new Error(extractErrorMessage(e, 'Gagal menghapus pesan.'));
  }

  removeMyMessageId(id);
}

/**
 * Subscribe to realtime updates for developer messages (Firestore Realtime + SSE Fallback)
 */
export function subscribeToDeveloperMessages(callbacks: {
  onNewMessage?: (message: DeveloperMessage) => void;
  onStatusChange?: (id: string, status: string) => void;
  onDeleteMessage?: (id: string) => void;
  onConnectionStateChange?: (connected: boolean) => void;
}): () => void {
  const clientToken = getClientToken();
  const localMyIds = new Set(getMyMessageIds());

  // 1. Primary: Realtime Firestore onSnapshot listener
  if (db) {
    try {
      const messagesRef = collection(db, 'developer_messages');
      const q = query(messagesRef, orderBy('createdAt', 'desc'), firestoreLimit(50));

      let isInitialSnapshot = true;
      const unsubscribeFirestore = onSnapshot(
        q,
        (snapshot) => {
          if (callbacks.onConnectionStateChange) {
            callbacks.onConnectionStateChange(true);
          }

          if (isInitialSnapshot) {
            isInitialSnapshot = false;
            return;
          }

          snapshot.docChanges().forEach((change) => {
            const data = change.doc.data();
            if (!data) return;

            const isOwner = Boolean(
              (data.clientToken && data.clientToken === clientToken) || 
              localMyIds.has(change.doc.id)
            );

            const msg: DeveloperMessage = {
              id: data.id || change.doc.id,
              displayName: data.displayName || 'Hamba Allah',
              isAnonymous: Boolean(data.isAnonymous),
              message: data.message || '',
              createdAt: data.createdAt || new Date().toISOString(),
              status: data.status || 'published',
              isOwner
            };

            if (change.type === 'added') {
              if (msg.status === 'published' && callbacks.onNewMessage) {
                callbacks.onNewMessage(msg);
              }
            } else if (change.type === 'modified') {
              if (callbacks.onStatusChange) {
                callbacks.onStatusChange(msg.id, msg.status);
              }
              if (msg.status === 'deleted' && callbacks.onDeleteMessage) {
                callbacks.onDeleteMessage(msg.id);
              }
            } else if (change.type === 'removed') {
              if (callbacks.onDeleteMessage) {
                callbacks.onDeleteMessage(msg.id);
              }
            }
          });
        },
        (error) => {
          console.warn('[Firestore] onSnapshot error:', error);
          if (callbacks.onConnectionStateChange) {
            callbacks.onConnectionStateChange(false);
          }
          handleFirestoreError(error, OperationType.GET, 'developer_messages');
        }
      );

      return () => {
        unsubscribeFirestore();
      };
    } catch (e) {
      console.warn('[Firestore] Failed to attach onSnapshot, falling back to SSE:', e);
    }
  }

  // 2. Secondary fallback: EventSource SSE
  let eventSource: EventSource | null = null;
  let reconnectTimeout: any = null;
  let isUnmounted = false;

  function connectSSE() {
    if (isUnmounted) return;

    try {
      eventSource = new EventSource('/api/developer-messages/events');

      eventSource.onopen = () => {
        if (callbacks.onConnectionStateChange) {
          callbacks.onConnectionStateChange(true);
        }
      };

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'new_message' && data.message && callbacks.onNewMessage) {
            const myIds = new Set(getMyMessageIds());
            const msg: DeveloperMessage = {
              ...data.message,
              isOwner: Boolean(data.message.isOwner || myIds.has(data.message.id))
            };
            callbacks.onNewMessage(msg);
          } else if (data.type === 'status_change' && data.id && callbacks.onStatusChange) {
            callbacks.onStatusChange(data.id, data.status);
          } else if (data.type === 'delete_message' && data.id && callbacks.onDeleteMessage) {
            callbacks.onDeleteMessage(data.id);
          }
        } catch (e) {
          // Ignore invalid JSON heartbeat comments
        }
      };

      eventSource.onerror = () => {
        if (callbacks.onConnectionStateChange) {
          callbacks.onConnectionStateChange(false);
        }
        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }
        if (!isUnmounted) {
          reconnectTimeout = setTimeout(connectSSE, 6000);
        }
      };
    } catch (err) {
      if (!isUnmounted) {
        reconnectTimeout = setTimeout(connectSSE, 8000);
      }
    }
  }

  connectSSE();

  return () => {
    isUnmounted = true;
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
    }
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  };
}



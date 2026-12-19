import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import webpush from 'web-push';
import { createServer as createViteServer } from 'vite';

import { calculatePrayerTimes } from './src/utils/prayer';

const app = express();
const httpServer = http.createServer(app);
const PORT = 3000;

app.use(express.json());

// Set up server-side local subscription storage path
const DB_FILE = path.join(process.cwd(), 'subscriptions.json');
const MESSAGES_FILE = path.join(process.cwd(), 'developer_messages.json');
const FEEDS_FILE = path.join(process.cwd(), 'feeds.json');
const INTERACTIONS_FILE = path.join(process.cwd(), 'feed_interactions.json');
const FEED_COMMENTS_FILE = path.join(process.cwd(), 'feed_comments.json');
const VAPID_FILE = path.join(process.cwd(), 'vapid_keys.json');

export interface ServerFeedRecord {
  id: string;
  content: string;
  shareMessage?: string; // Custom WhatsApp share reflection message
  date: string; // YYYY-MM-DD
  order: number; // 1, 2, 3
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  likeCount: number;
  commentCount?: number;
  isPublished: boolean;
}

export interface ServerFeedCommentRecord {
  id: string;
  feedId: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: string;
  status?: 'published' | 'deleted';
}

export interface ServerInteractionRecord {
  userId: string;
  feedId: string;
  isLiked: boolean;
  isSaved: boolean;
  updatedAt: string;
}

// Initial seed feeds (1 quote per day)
function getInitialFeeds(): ServerFeedRecord[] {
  const now = new Date();
  const feeds: ServerFeedRecord[] = [];
  const baseEpoch = new Date(2026, 0, 1).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  
  const quotes = [
    "Kalau mimpinya tinggi, sholatnya jangan nanti-nanti. Kalau usahanya setiap hari, sholatnya jangan sering ditinggali.",
    "Kita sering meminta hidup dipermudah, tapi lupa mendahulukan apa yang sudah diwajibkan.",
    "Tidak semua yang terlambat berarti ditolak. Bisa jadi Allah sedang mengajarkanmu untuk tetap percaya.",
    "Jangan terlalu sibuk mengejar masa depan sampai lupa menjaga hubungan dengan Allah hari ini.",
    "Rezeki bukan hanya tentang apa yang datang, tetapi juga tentang hati yang mampu mensyukurinya.",
    "Kalau hari ini terasa berat, setidaknya jangan biarkan sholat ikut menjadi berat.",
    "Kamu boleh punya banyak rencana, tapi jangan lupa bahwa Allah punya cara yang jauh lebih luas."
  ];

  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    const diffDays = Math.floor((d.getTime() - baseEpoch) / msPerDay);
    const quoteIdx = ((diffDays % quotes.length) + quotes.length) % quotes.length;
    const nowIso = new Date().toISOString();

    feeds.push({
      id: `feed_${dateStr}`,
      content: quotes[quoteIdx],
      date: dateStr,
      order: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: 'Ruang Dzikir',
      likeCount: 18 + (i * 7) % 35,
      isPublished: true
    });
  }

  return feeds;
}

function readFeeds(): ServerFeedRecord[] {
  try {
    if (fs.existsSync(FEEDS_FILE)) {
      const content = fs.readFileSync(FEEDS_FILE, 'utf-8');
      const data = JSON.parse(content);
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch (error) {
    console.error('[Feeds] Failed to read feeds file:', error);
  }
  const initial = getInitialFeeds();
  writeFeeds(initial);
  return initial;
}

function writeFeeds(feeds: ServerFeedRecord[]) {
  try {
    fs.writeFileSync(FEEDS_FILE, JSON.stringify(feeds, null, 2), 'utf-8');
  } catch (error) {
    console.error('[Feeds] Failed to write feeds file:', error);
  }
}

function readInteractions(): Record<string, ServerInteractionRecord> {
  try {
    if (fs.existsSync(INTERACTIONS_FILE)) {
      const content = fs.readFileSync(INTERACTIONS_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (error) {
    console.error('[Feeds] Failed to read interactions file:', error);
  }
  return {};
}

function writeInteractions(interactions: Record<string, ServerInteractionRecord>) {
  try {
    fs.writeFileSync(INTERACTIONS_FILE, JSON.stringify(interactions, null, 2), 'utf-8');
  } catch (error) {
    console.error('[Feeds] Failed to write interactions file:', error);
  }
}

function readFeedComments(): ServerFeedCommentRecord[] {
  try {
    if (fs.existsSync(FEED_COMMENTS_FILE)) {
      const content = fs.readFileSync(FEED_COMMENTS_FILE, 'utf-8');
      const data = JSON.parse(content);
      if (Array.isArray(data)) {
        return data;
      }
    }
  } catch (error) {
    console.error('[Feeds] Failed to read feed comments:', error);
  }
  return [];
}

function writeFeedComments(comments: ServerFeedCommentRecord[]) {
  try {
    fs.writeFileSync(FEED_COMMENTS_FILE, JSON.stringify(comments, null, 2), 'utf-8');
  } catch (error) {
    console.error('[Feeds] Failed to write feed comments:', error);
  }
}

interface CustomReminderRecord {
  id: string;
  title: string;
  body: string;
  time: string; // "HH:mm" (e.g. "10:00") or ISO date string
  timezone?: string;
  repeat?: 'daily' | 'once';
  enabled: boolean;
  url?: string;
  lastSentAt?: string;
  createdAt?: string;
}

interface Subscriber {
  id: string;
  userId: string;
  subscription: webpush.PushSubscription;
  userAgent: string;
  createdAt: string;
  updatedAt: string;
  preferences: {
    prayerReminder: boolean;
    dzikirPagi: boolean;
    dzikirPetang: boolean;
    tahajud: boolean;
    customDua: boolean;
    afterPrayerReminder?: boolean;
    nightReminder?: boolean;
    rizqReminder?: boolean;
  };
  location: {
    lat: number;
    lng: number;
    timezone: string;
  };
  customReminders?: CustomReminderRecord[];
  lastSentReminders?: Record<string, string>; // Maps reminderKey ('subuh', 'dzikirPagi', etc.) to dateString ('2026-06-06')
}

export interface DeveloperMessageRecord {
  id: string;
  displayName: string;
  isAnonymous: boolean;
  message: string;
  createdAt: string;
  status: 'published' | 'hidden' | 'deleted';
  userId?: string;
}

// Read database from file system
function readSubscribers(): Subscriber[] {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (error) {
    console.error('[Database] Failed to read subscribers library:', error);
  }
  return [];
}

// Write database to file system
function writeSubscribers(subscribers: Subscriber[]) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(subscribers, null, 2), 'utf-8');
  } catch (error) {
    console.error('[Database] Failed to write subscribers library:', error);
  }
}

// Read developer messages from file system
function readDeveloperMessages(): DeveloperMessageRecord[] {
  try {
    if (fs.existsSync(MESSAGES_FILE)) {
      const content = fs.readFileSync(MESSAGES_FILE, 'utf-8');
      const data = JSON.parse(content);
      if (Array.isArray(data)) {
        return data;
      }
    }
  } catch (error) {
    console.error('[DeveloperMessages] Failed to read messages file:', error);
  }
  return [];
}

// Write developer messages to file system
function writeDeveloperMessages(messages: DeveloperMessageRecord[]) {
  try {
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2), 'utf-8');
  } catch (error) {
    console.error('[DeveloperMessages] Failed to write messages file:', error);
  }
}

// SSE Real-time clients pool
const sseClients = new Set<express.Response>();

function broadcastSSE(data: any) {
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch (err) {
      sseClients.delete(client);
    }
  }
}

// In-memory rate limiter: 1 message per 30 seconds per IP/client
const rateLimitMap = new Map<string, number>();

// Helper to strip HTML tags and sanitize plain text
function sanitizeText(str: string): string {
  return str
    .replace(/<[^>]*>?/gm, '') // Remove HTML tags
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .trim();
}

// Helper for clean public message response (never exposes userId to public)
function toPublicMessage(record: DeveloperMessageRecord, isAdmin: boolean = false, clientToken?: string): any {
  const isOwner = Boolean(clientToken && record.userId && record.userId === clientToken);
  if (isAdmin) {
    return { ...record, isOwner };
  }
  return {
    id: record.id,
    displayName: record.displayName,
    isAnonymous: record.isAnonymous,
    message: record.message,
    createdAt: record.createdAt,
    status: record.status,
    isOwner
  };
}

// Init VAPID Keys (Persisted to vapid_keys.json so keys remain identical across server reboots)
let vapidPublicKey = process.env.VAPID_PUBLIC_KEY || '';
let vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || '';
let vapidEmail = process.env.VAPID_EMAIL || 'mailto:aldiilhamveo@gmail.com';

if (!vapidPublicKey || !vapidPrivateKey) {
  try {
    if (fs.existsSync(VAPID_FILE)) {
      const savedVapid = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf-8'));
      if (savedVapid.publicKey && savedVapid.privateKey) {
        vapidPublicKey = savedVapid.publicKey;
        vapidPrivateKey = savedVapid.privateKey;
        console.log('🔔 [Web Push] Loaded persistent VAPID keys from vapid_keys.json');
      }
    }
  } catch (err) {
    console.warn('[Web Push] Could not read existing vapid_keys.json:', err);
  }
}

// If still empty, generate and save persistent keys
if (!vapidPublicKey || !vapidPrivateKey) {
  try {
    const generatedKeys = webpush.generateVAPIDKeys();
    vapidPublicKey = generatedKeys.publicKey;
    vapidPrivateKey = generatedKeys.privateKey;
    fs.writeFileSync(VAPID_FILE, JSON.stringify({
      publicKey: vapidPublicKey,
      privateKey: vapidPrivateKey,
      createdAt: new Date().toISOString()
    }, null, 2), 'utf-8');
    console.log('\n================================================================');
    console.log('🔔 [Web Push] Generated new persistent VAPID keys:');
    console.log(`Public Key:  ${vapidPublicKey}`);
    console.log('================================================================\n');
  } catch (err) {
    console.error('[Web Push] Failed to generate VAPID keys:', err);
  }
}

if (vapidPublicKey && vapidPrivateKey) {
  try {
    webpush.setVapidDetails(
      vapidEmail,
      vapidPublicKey,
      vapidPrivateKey
    );
  } catch (err) {
    console.error('[Web Push] Failed to initialize webpush settings:', err);
  }
}

// API: Check subscription eligibility / VAPID Key
app.get('/api/push/config', (req, res) => {
  res.json({
    publicKey: vapidPublicKey,
    status: vapidPublicKey ? 'configured' : 'not_configured'
  });
});

// ==========================================
// DEVELOPER MESSAGES REALTIME & REST API
// ==========================================

// SSE Stream for Realtime Updates
app.get('/api/developer-messages/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Send initial connected payload
  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);

  sseClients.add(res);

  // Heartbeat to prevent stale connections
  const intervalId = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch (e) {
      clearInterval(intervalId);
      sseClients.delete(res);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(intervalId);
    sseClients.delete(res);
  });
});

// GET: Paginated Developer Messages
app.get('/api/developer-messages', (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 20, 1), 100);
    const before = req.query.before as string | undefined;
    const clientToken = (req.headers['x-client-token'] as string) || (req.query.clientToken as string) || '';
    const isAdmin = req.query.admin === 'true' || req.headers['x-admin-role'] === 'true';

    const allMessages = readDeveloperMessages();

    // Filter by published status for standard users
    let filtered = allMessages.filter(msg => {
      if (isAdmin) {
        return true; // Admin can see all (published, hidden, deleted)
      }
      return msg.status === 'published';
    });

    // Sort newest first
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    let paged = filtered;
    if (before) {
      const beforeTime = new Date(before).getTime();
      if (!isNaN(beforeTime)) {
        paged = filtered.filter(m => new Date(m.createdAt).getTime() < beforeTime);
      }
    }

    const hasMore = paged.length > limit;
    const resultItems = paged.slice(0, limit).map(m => toPublicMessage(m, isAdmin, clientToken));

    res.json({
      success: true,
      messages: resultItems,
      totalCount: filtered.length,
      hasMore
    });
  } catch (error: any) {
    console.error('[DeveloperMessages] Failed to list messages:', error);
    res.status(500).json({ success: false, error: 'Pesan belum dapat dimuat.' });
  }
});

// POST: Submit New Developer Message with Anti-Spam & Validation
app.post('/api/developer-messages', (req, res) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || 'client').split(',')[0].trim();
    const clientToken = (req.body.clientToken as string) || clientIp;
    const rateLimitKey = `msg_${clientToken}`;

    // Anti-spam 30s rate limit
    const lastSent = rateLimitMap.get(rateLimitKey);
    const now = Date.now();
    if (lastSent && (now - lastSent) < 30000) {
      const remainingSeconds = Math.ceil((30000 - (now - lastSent)) / 1000);
      return res.status(429).json({
        success: false,
        error: `Harap tunggu ${remainingSeconds} detik sebelum mengirim pesan lagi.`
      });
    }

    const { message, displayName, isAnonymous, userId } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Pesan tidak boleh kosong.' });
    }

    const trimmedMsg = message.trim();
    if (trimmedMsg.length > 1000) {
      return res.status(400).json({ success: false, error: 'Pesan maksimal 1000 karakter.' });
    }

    const isAnon = Boolean(isAnonymous);
    let finalDisplayName = 'Anonim';
    if (!isAnon && displayName && typeof displayName === 'string') {
      const cleanedName = sanitizeText(displayName).slice(0, 50);
      if (cleanedName.length > 0) {
        finalDisplayName = cleanedName;
      }
    }

    const sanitizedMsg = sanitizeText(trimmedMsg);

    const newRecord: DeveloperMessageRecord = {
      id: 'msg_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
      displayName: isAnon ? 'Anonim' : finalDisplayName,
      isAnonymous: isAnon,
      message: sanitizedMsg,
      createdAt: new Date().toISOString(),
      status: 'published',
      userId: userId ? String(userId).slice(0, 100) : undefined
    };

    const messages = readDeveloperMessages();
    messages.unshift(newRecord);
    writeDeveloperMessages(messages);

    // Update rate limit timestamp
    rateLimitMap.set(rateLimitKey, now);

    // Broadcast new message to all connected SSE clients in realtime
    const publicMsg = toPublicMessage(newRecord, false);
    broadcastSSE({
      type: 'new_message',
      message: publicMsg
    });

    console.log(`[DeveloperMessages] New message published: [${publicMsg.displayName}] ${publicMsg.message.substring(0, 30)}...`);

    res.status(201).json({
      success: true,
      message: publicMsg
    });
  } catch (error: any) {
    console.error('[DeveloperMessages] Failed to post message:', error);
    res.status(500).json({ success: false, error: 'Pesan gagal dikirim. Periksa koneksi internet dan coba lagi.' });
  }
});

// PATCH: Moderate Message Status (Admin action)
app.patch('/api/developer-messages/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['published', 'hidden', 'deleted'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Status tidak valid.' });
    }

    const messages = readDeveloperMessages();
    const targetIdx = messages.findIndex(m => m.id === id);

    if (targetIdx === -1) {
      return res.status(404).json({ success: false, error: 'Pesan tidak ditemukan.' });
    }

    messages[targetIdx].status = status;
    writeDeveloperMessages(messages);

    // Broadcast status change in realtime
    broadcastSSE({
      type: 'status_change',
      id,
      status
    });

    res.json({ success: true, id, status });
  } catch (error: any) {
    console.error('[DeveloperMessages] Failed to update status:', error);
    res.status(500).json({ success: false, error: 'Gagal memperbarui status pesan.' });
  }
});

// DELETE: Soft Delete Message (Allowed for Owner or Admin)
app.delete('/api/developer-messages/:id', (req, res) => {
  try {
    const { id } = req.params;
    const clientToken = (req.headers['x-client-token'] as string) || (req.body?.clientToken as string) || '';
    const isAdmin = req.headers['x-admin-role'] === 'true' || req.query.admin === 'true';

    const messages = readDeveloperMessages();
    const targetIdx = messages.findIndex(m => m.id === id);

    if (targetIdx === -1) {
      return res.status(404).json({ success: false, error: 'Pesan tidak ditemukan.' });
    }

    const targetMsg = messages[targetIdx];

    // Security check: Only the owner who created this message or an admin can delete it
    if (!isAdmin) {
      if (!targetMsg.userId || !clientToken || targetMsg.userId !== clientToken) {
        return res.status(403).json({ 
          success: false, 
          error: 'Hanya pemilik pesan yang dapat menghapus pesan ini.' 
        });
      }
    }

    // Soft delete: change status to 'deleted'
    messages[targetIdx].status = 'deleted';
    writeDeveloperMessages(messages);

    // Broadcast status change and delete in realtime
    broadcastSSE({
      type: 'status_change',
      id,
      status: 'deleted'
    });
    broadcastSSE({
      type: 'delete_message',
      id
    });

    console.log(`[DeveloperMessages] Message ${id} soft-deleted by ${isAdmin ? 'admin' : 'owner'}`);
    return res.json({ success: true, id, message: 'Pesan berhasil dihapus.' });
  } catch (error: any) {
    console.error('[DeveloperMessages] Failed to delete message:', error);
    res.status(500).json({ success: false, error: 'Gagal menghapus pesan.' });
  }
});

// ==========================================
// REALTIME USER PRESENCE API
// ==========================================

// In-memory active presence registry (userId -> lastActiveTimestamp)
const activePresenceMap = new Map<string, number>();
const PRESENCE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes window

// POST: Heartbeat ping from user client
app.post('/api/presence/heartbeat', (req, res) => {
  try {
    const { userId, timestamp } = req.body;
    if (userId && typeof userId === 'string') {
      const now = typeof timestamp === 'number' ? timestamp : Date.now();
      activePresenceMap.set(userId, now);
    }

    // Clean up expired presences
    const now = Date.now();
    for (const [uid, lastActive] of activePresenceMap.entries()) {
      if (now - lastActive > PRESENCE_TIMEOUT_MS) {
        activePresenceMap.delete(uid);
      }
    }

    const currentActiveCount = Math.max(1, activePresenceMap.size);
    res.json({ success: true, activeCount: currentActiveCount });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Failed to record heartbeat' });
  }
});

// GET: Current aggregate active user count (zero PII exposed)
app.get('/api/presence/count', (req, res) => {
  try {
    const now = Date.now();
    for (const [uid, lastActive] of activePresenceMap.entries()) {
      if (now - lastActive > PRESENCE_TIMEOUT_MS) {
        activePresenceMap.delete(uid);
      }
    }
    const currentActiveCount = Math.max(1, activePresenceMap.size);
    res.json({ success: true, activeCount: currentActiveCount });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Failed to get presence count' });
  }
});

// ==========================================
// FEED DAILY (ISLAMIC POSTERS & QUOTES) API
// ==========================================

// GET: List all feeds
app.get('/api/feeds', (req, res) => {
  try {
    const isAdmin = req.headers['x-admin-role'] === 'true' || req.query.admin === 'true';
    const allFeeds = readFeeds();

    let filtered = allFeeds;
    if (!isAdmin) {
      filtered = allFeeds.filter(f => f.isPublished);
    }

    // Sort by date desc, then order asc (1, 2, 3)
    filtered.sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return a.order - b.order;
    });

    res.json({
      success: true,
      feeds: filtered,
      count: filtered.length
    });
  } catch (error: any) {
    console.error('[Feeds] Failed to list feeds:', error);
    res.status(500).json({ success: false, error: 'Gagal memuat postingan feed.' });
  }
});

// POST: Admin create or set daily feed post (1 post per date)
app.post('/api/feeds', (req, res) => {
  try {
    const isAdmin = req.headers['x-admin-role'] === 'true' || req.query.admin === 'true';
    if (!isAdmin) {
      return res.status(403).json({ success: false, error: 'Hanya Admin yang dapat membuat postingan feed.' });
    }

    const { content, shareMessage, date, order, isPublished, createdBy } = req.body;

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ success: false, error: 'Teks kutipan tidak boleh kosong.' });
    }

    const trimmedContent = content.trim();
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ success: false, error: 'Tanggal posting harus berformat YYYY-MM-DD.' });
    }

    const orderNum = parseInt(order) || 1;
    const allFeeds = readFeeds();
    const existingIndex = allFeeds.findIndex(f => f.date === date);

    const nowIso = new Date().toISOString();
    let resultFeed: ServerFeedRecord;

    if (existingIndex !== -1) {
      // Update existing post for this date
      allFeeds[existingIndex].content = sanitizeText(trimmedContent);
      if (shareMessage !== undefined) {
        allFeeds[existingIndex].shareMessage = shareMessage ? sanitizeText(String(shareMessage).trim()) : undefined;
      }
      allFeeds[existingIndex].updatedAt = nowIso;
      if (isPublished !== undefined) {
        allFeeds[existingIndex].isPublished = Boolean(isPublished);
      }
      resultFeed = allFeeds[existingIndex];
    } else {
      // Create new post for this date
      resultFeed = {
        id: `feed_${date}`,
        content: sanitizeText(trimmedContent),
        shareMessage: shareMessage ? sanitizeText(String(shareMessage).trim()) : undefined,
        date,
        order: orderNum,
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: createdBy ? sanitizeText(String(createdBy)) : 'Admin Ruang Dzikir',
        likeCount: 0,
        isPublished: isPublished !== undefined ? Boolean(isPublished) : true
      };
      allFeeds.unshift(resultFeed);
    }

    writeFeeds(allFeeds);
    res.status(201).json({ success: true, feed: resultFeed });
  } catch (error: any) {
    console.error('[Feeds] Failed to create feed post:', error);
    res.status(500).json({ success: false, error: 'Gagal membuat postingan feed.' });
  }
});

// PUT: Admin update feed post
app.put('/api/feeds/:id', (req, res) => {
  try {
    const isAdmin = req.headers['x-admin-role'] === 'true' || req.query.admin === 'true';
    if (!isAdmin) {
      return res.status(403).json({ success: false, error: 'Hanya Admin yang dapat mengedit postingan feed.' });
    }

    const { id } = req.params;
    const { content, shareMessage, date, order, isPublished } = req.body;

    const allFeeds = readFeeds();
    const index = allFeeds.findIndex(f => f.id === id);

    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Postingan tidak ditemukan.' });
    }

    const existing = allFeeds[index];
    const nowIso = new Date().toISOString();

    if (content !== undefined) {
      if (!content || !String(content).trim()) {
        return res.status(400).json({ success: false, error: 'Teks kutipan tidak boleh kosong.' });
      }
      existing.content = sanitizeText(String(content).trim());
    }

    if (shareMessage !== undefined) {
      existing.shareMessage = shareMessage ? sanitizeText(String(shareMessage).trim()) : undefined;
    }

    if (date !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ success: false, error: 'Format tanggal harus YYYY-MM-DD.' });
      }
      existing.date = date;
    }

    if (order !== undefined) {
      const orderNum = parseInt(order);
      if ([1, 2, 3].includes(orderNum)) {
        existing.order = orderNum;
      }
    }

    if (isPublished !== undefined) {
      existing.isPublished = Boolean(isPublished);
    }

    existing.updatedAt = nowIso;
    allFeeds[index] = existing;
    writeFeeds(allFeeds);

    res.json({ success: true, feed: existing });
  } catch (error: any) {
    console.error('[Feeds] Failed to update feed post:', error);
    res.status(500).json({ success: false, error: 'Gagal memperbarui postingan feed.' });
  }
});

// DELETE: Admin delete feed post
app.delete('/api/feeds/:id', (req, res) => {
  try {
    const isAdmin = req.headers['x-admin-role'] === 'true' || req.query.admin === 'true';
    if (!isAdmin) {
      return res.status(403).json({ success: false, error: 'Hanya Admin yang dapat menghapus postingan feed.' });
    }

    const { id } = req.params;
    let allFeeds = readFeeds();
    const exists = allFeeds.some(f => f.id === id);

    if (!exists) {
      return res.status(404).json({ success: false, error: 'Postingan tidak ditemukan.' });
    }

    allFeeds = allFeeds.filter(f => f.id !== id);
    writeFeeds(allFeeds);

    res.json({ success: true, id, message: 'Postingan berhasil dihapus.' });
  } catch (error: any) {
    console.error('[Feeds] Failed to delete feed post:', error);
    res.status(500).json({ success: false, error: 'Gagal menghapus postingan feed.' });
  }
});

// POST: Toggle like on feed
app.post('/api/feeds/:id/like', (req, res) => {
  try {
    const { id } = req.params;
    const { userId, isLiked } = req.body;

    const allFeeds = readFeeds();
    const targetIdx = allFeeds.findIndex(f => f.id === id);

    if (targetIdx === -1) {
      return res.status(404).json({ success: false, error: 'Postingan tidak ditemukan.' });
    }

    const delta = isLiked ? 1 : -1;
    allFeeds[targetIdx].likeCount = Math.max(0, (allFeeds[targetIdx].likeCount || 0) + delta);
    writeFeeds(allFeeds);

    if (userId) {
      const interactions = readInteractions();
      const userKey = `${userId}_${id}`;
      const existing = interactions[userKey] || {
        userId,
        feedId: id,
        isLiked: false,
        isSaved: false,
        updatedAt: new Date().toISOString()
      };
      existing.isLiked = Boolean(isLiked);
      existing.updatedAt = new Date().toISOString();
      interactions[userKey] = existing;
      writeInteractions(interactions);
    }

    res.json({ success: true, likeCount: allFeeds[targetIdx].likeCount, isLiked: Boolean(isLiked) });
  } catch (error: any) {
    console.error('[Feeds] Like toggle failed:', error);
    res.status(500).json({ success: false, error: 'Gagal memperbarui like.' });
  }
});

// POST: Toggle save on feed
app.post('/api/feeds/:id/save', (req, res) => {
  try {
    const { id } = req.params;
    const { userId, isSaved } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, error: 'User ID diperlukan.' });
    }

    const interactions = readInteractions();
    const userKey = `${userId}_${id}`;
    const existing = interactions[userKey] || {
      userId,
      feedId: id,
      isLiked: false,
      isSaved: false,
      updatedAt: new Date().toISOString()
    };
    existing.isSaved = Boolean(isSaved);
    existing.updatedAt = new Date().toISOString();
    interactions[userKey] = existing;
    writeInteractions(interactions);

    res.json({ success: true, isSaved: Boolean(isSaved) });
  } catch (error: any) {
    console.error('[Feeds] Save toggle failed:', error);
    res.status(500).json({ success: false, error: 'Gagal memperbarui simpan.' });
  }
});

// GET: List comments for a feed item
app.get('/api/feeds/:id/comments', (req, res) => {
  try {
    const { id } = req.params;
    const clientToken = (req.headers['x-client-token'] as string) || (req.query.userId as string) || '';
    const isAdmin = req.headers['x-admin-role'] === 'true' || req.query.admin === 'true';

    const allComments = readFeedComments();
    const feedComments = allComments.filter(c => c.feedId === id && c.status !== 'deleted');

    // Sort chronologically (oldest to newest for natural conversation)
    feedComments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    // Never leak private data or raw email/credentials
    const safeComments = feedComments.map(c => ({
      id: c.id,
      feedId: c.feedId,
      userName: c.userName || 'Pengguna Ruang Dzikir',
      content: c.content,
      createdAt: c.createdAt,
      isOwner: Boolean((clientToken && c.userId === clientToken) || isAdmin)
    }));

    res.json({
      success: true,
      comments: safeComments,
      count: safeComments.length
    });
  } catch (error: any) {
    console.error('[Feeds] Get comments failed:', error);
    res.status(500).json({ success: false, error: 'Gagal memuat komentar.' });
  }
});

// POST: Add comment to a feed item
app.post('/api/feeds/:id/comments', (req, res) => {
  try {
    const { id } = req.params;
    const { content, userName, userId } = req.body;

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ success: false, error: 'Komentar tidak boleh kosong.' });
    }

    const trimmedContent = content.trim();
    if (trimmedContent.length > 500) {
      return res.status(400).json({ success: false, error: 'Komentar maksimal 500 karakter.' });
    }

    const sanitizedContent = sanitizeText(trimmedContent);
    const finalUserName = userName && typeof userName === 'string' && userName.trim()
      ? sanitizeText(userName.trim()).slice(0, 40)
      : 'Pengguna Ruang Dzikir';

    const clientUserId = userId && typeof userId === 'string' ? userId.slice(0, 64) : 'user_' + Math.random().toString(36).substring(2, 10);
    const nowIso = new Date().toISOString();

    const newComment: ServerFeedCommentRecord = {
      id: 'cmt_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
      feedId: id,
      userId: clientUserId,
      userName: finalUserName,
      content: sanitizedContent,
      createdAt: nowIso,
      status: 'published'
    };

    const allComments = readFeedComments();
    allComments.push(newComment);
    writeFeedComments(allComments);

    // Update feed commentCount in feeds.json
    const allFeeds = readFeeds();
    const feedIdx = allFeeds.findIndex(f => f.id === id);
    if (feedIdx !== -1) {
      allFeeds[feedIdx].commentCount = (allFeeds[feedIdx].commentCount || 0) + 1;
      writeFeeds(allFeeds);
    }

    res.status(201).json({
      success: true,
      comment: {
        id: newComment.id,
        feedId: newComment.feedId,
        userName: newComment.userName,
        content: newComment.content,
        createdAt: newComment.createdAt,
        isOwner: true
      }
    });
  } catch (error: any) {
    console.error('[Feeds] Add comment failed:', error);
    res.status(500).json({ success: false, error: 'Gagal mengirim komentar.' });
  }
});

// DELETE: Delete comment (Owner or Admin)
app.delete('/api/feeds/:id/comments/:commentId', (req, res) => {
  try {
    const { id, commentId } = req.params;
    const clientToken = (req.headers['x-client-token'] as string) || (req.body?.userId as string) || (req.query.userId as string) || '';
    const isAdmin = req.headers['x-admin-role'] === 'true' || req.query.admin === 'true';

    const allComments = readFeedComments();
    const targetIdx = allComments.findIndex(c => c.id === commentId && c.feedId === id);

    if (targetIdx === -1) {
      return res.status(404).json({ success: false, error: 'Komentar tidak ditemukan.' });
    }

    const targetComment = allComments[targetIdx];

    if (!isAdmin) {
      if (!targetComment.userId || !clientToken || targetComment.userId !== clientToken) {
        return res.status(403).json({ success: false, error: 'Anda hanya dapat menghapus komentar milik Anda sendiri.' });
      }
    }

    // Soft delete or remove
    allComments.splice(targetIdx, 1);
    writeFeedComments(allComments);

    // Decrement feed comment count
    const allFeeds = readFeeds();
    const feedIdx = allFeeds.findIndex(f => f.id === id);
    if (feedIdx !== -1) {
      allFeeds[feedIdx].commentCount = Math.max(0, (allFeeds[feedIdx].commentCount || 1) - 1);
      writeFeeds(allFeeds);
    }

    res.json({ success: true, id: commentId, message: 'Komentar berhasil dihapus.' });
  } catch (error: any) {
    console.error('[Feeds] Delete comment failed:', error);
    res.status(500).json({ success: false, error: 'Gagal menghapus komentar.' });
  }
});

// API: Subscribe client or sync preferences/location/reminders
app.post('/api/push/subscribe', (req, res) => {
  const { subscription, userId, userAgent, preferences, location, customReminders } = req.body;

  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: 'Subscription endpoint is required.' });
  }

  const subscribers = readSubscribers();
  const existingIdx = subscribers.findIndex(s => s.subscription.endpoint === subscription.endpoint);

  const nowStr = new Date().toISOString();

  const freshSubscriber: Subscriber = {
    id: existingIdx !== -1 ? subscribers[existingIdx].id : Math.random().toString(36).substring(2, 11),
    userId: userId || (existingIdx !== -1 ? subscribers[existingIdx].userId : 'anonymous'),
    subscription,
    userAgent: userAgent || (existingIdx !== -1 ? subscribers[existingIdx].userAgent : ''),
    createdAt: existingIdx !== -1 ? subscribers[existingIdx].createdAt : nowStr,
    updatedAt: nowStr,
    preferences: preferences || (existingIdx !== -1 ? subscribers[existingIdx].preferences : {
      prayerReminder: true,
      dzikirPagi: true,
      dzikirPetang: true,
      tahajud: true,
      customDua: false,
      afterPrayerReminder: true
    }),
    location: location || (existingIdx !== -1 ? subscribers[existingIdx].location : {
      lat: -6.200000,
      lng: 106.816666,
      timezone: 'Asia/Jakarta'
    }),
    customReminders: customReminders || (existingIdx !== -1 ? subscribers[existingIdx].customReminders : []),
    lastSentReminders: existingIdx !== -1 ? (subscribers[existingIdx].lastSentReminders || {}) : {}
  };

  if (existingIdx !== -1) {
    subscribers[existingIdx] = freshSubscriber;
  } else {
    subscribers.push(freshSubscriber);
  }

  writeSubscribers(subscribers);
  console.log(`[Web Push] Subscription registered/synced: ${subscription.endpoint.substring(0, 45)}... (Total: ${subscribers.length})`);

  res.status(200).json({ success: true, subscriber: freshSubscriber });
});

// API: Unsubscribe client
app.post('/api/push/unsubscribe', (req, res) => {
  const { endpoint } = req.body;

  if (!endpoint) {
    return res.status(400).json({ error: 'Endpoint is required for unsubscription.' });
  }

  const subscribers = readSubscribers();
  const filtered = subscribers.filter(s => s.subscription.endpoint !== endpoint);

  if (filtered.length !== subscribers.length) {
    writeSubscribers(filtered);
    console.log(`[Web Push] Unsubscribed: ${endpoint.substring(0, 40)}...`);
    return res.status(200).json({ success: true, message: 'Unsubscribed successfully.' });
  }

  res.status(404).json({ error: 'Subscription not found.' });
});

// API: Add or update custom reminder schedule
app.post('/api/push/reminders', (req, res) => {
  const { endpoint, reminder } = req.body;

  if (!endpoint || !reminder || !reminder.id) {
    return res.status(400).json({ error: 'endpoint and valid reminder object are required.' });
  }

  const subscribers = readSubscribers();
  const match = subscribers.find(s => s.subscription.endpoint === endpoint);

  if (!match) {
    return res.status(404).json({ error: 'Subscription not found. Register push subscription first.' });
  }

  if (!match.customReminders) {
    match.customReminders = [];
  }

  const rIdx = match.customReminders.findIndex(r => r.id === reminder.id);
  if (rIdx !== -1) {
    match.customReminders[rIdx] = {
      ...match.customReminders[rIdx],
      ...reminder,
      createdAt: match.customReminders[rIdx].createdAt || new Date().toISOString()
    };
  } else {
    match.customReminders.push({
      ...reminder,
      createdAt: new Date().toISOString()
    });
  }

  match.updatedAt = new Date().toISOString();
  writeSubscribers(subscribers);

  console.log(`[Web Push Reminder] Saved custom reminder "${reminder.title}" at ${reminder.time} for subscriber ${match.id}`);
  res.status(200).json({ success: true, reminder, subscriberId: match.id });
});

// API: Delete custom reminder
app.post('/api/push/reminders/delete', (req, res) => {
  const { endpoint, reminderId } = req.body;

  if (!endpoint || !reminderId) {
    return res.status(400).json({ error: 'endpoint and reminderId are required.' });
  }

  const subscribers = readSubscribers();
  const match = subscribers.find(s => s.subscription.endpoint === endpoint);

  if (!match || !match.customReminders) {
    return res.status(404).json({ error: 'Subscriber or reminder list not found.' });
  }

  const beforeLen = match.customReminders.length;
  match.customReminders = match.customReminders.filter(r => r.id !== reminderId);

  if (match.customReminders.length !== beforeLen) {
    match.updatedAt = new Date().toISOString();
    writeSubscribers(subscribers);
    console.log(`[Web Push Reminder] Deleted reminder ${reminderId} from subscriber ${match.id}`);
    return res.status(200).json({ success: true, message: 'Reminder deleted.' });
  }

  res.status(404).json({ error: 'Reminder ID not found.' });
});

// API: Immediate push for testing
app.post('/api/push/send', (req, res) => {
  const { endpoint, payload } = req.body;

  if (!endpoint) {
    return res.status(400).json({ error: 'Subscription endpoint is required.' });
  }

  const subscribers = readSubscribers();
  const match = subscribers.find(s => s.subscription.endpoint === endpoint);

  if (!match) {
    return res.status(404).json({ error: 'No subscription matching endpoint found.' });
  }

  const customPayload = typeof payload === 'string' ? payload : JSON.stringify(payload);

  webpush.sendNotification(match.subscription, customPayload)
    .then(() => {
      res.status(200).json({ success: true, message: 'Notification sent successfully.' });
    })
    .catch((err) => {
      console.error('[Web Push] Manual send failed:', err);
      res.status(err.statusCode || 500).json({ error: err.message || 'Push transmission failed.' });
    });
});

// API: Schedule a test Web Push from the server after a delay (e.g. 10s, 60s, 120s)
app.post('/api/push/schedule-test', (req, res) => {
  const { endpoint, delaySeconds = 10, title, body, url, tag } = req.body;

  if (!endpoint) {
    return res.status(400).json({ error: 'Subscription endpoint is required.' });
  }

  const subscribers = readSubscribers();
  const match = subscribers.find(s => s.subscription.endpoint === endpoint);

  if (!match) {
    return res.status(404).json({ error: 'No subscription matching endpoint found.' });
  }

  const delayMs = Math.max(1, Math.min(parseInt(String(delaySeconds), 10) || 10, 600)) * 1000;
  const notifPayload = JSON.stringify({
    title: title || '🟢 Pengingat Ruang Dzikir',
    body: body || 'Alhamdulillah, notifikasi latar belakang berhasil diterima saat aplikasi ditutup.',
    url: url || '/?tab=beranda',
    tag: tag || `scheduled-test-${Date.now()}`
  });

  console.log(`[Server Scheduled Push] Notification scheduled in ${delayMs / 1000}s for endpoint ${endpoint.substring(0, 35)}...`);

  setTimeout(() => {
    webpush.sendNotification(match.subscription, notifPayload)
      .then(() => {
        console.log(`[Server Scheduled Push] Successfully dispatched delayed Web Push to ${match.id}`);
      })
      .catch((err) => {
        console.error('[Server Scheduled Push] Failed to dispatch delayed Web Push:', err.message || err);
      });
  }, delayMs);

  res.status(200).json({
    success: true,
    message: `Notifikasi dijadwalkan dalam ${delayMs / 1000} detik dari server.`
  });
});

// API: Diagnostic / status check for client
app.get('/api/push/status', (req, res) => {
  const endpoint = req.query.endpoint as string;
  const subscribers = readSubscribers();
  
  if (endpoint) {
    const match = subscribers.find(s => s.subscription.endpoint === endpoint);
    return res.json({
      registered: Boolean(match),
      subscriber: match || null,
      serverTimeUtc: new Date().toISOString(),
      vapidConfigured: Boolean(vapidPublicKey)
    });
  }

  res.json({
    totalSubscribers: subscribers.length,
    vapidConfigured: Boolean(vapidPublicKey),
    serverTimeUtc: new Date().toISOString()
  });
});

// API: Debug metrics
app.get('/api/push/debug', (req, res) => {
  const subscribers = readSubscribers();
  const now = new Date();
  
  const formattedSubscribers = subscribers.map(s => ({
    id: s.id,
    userId: s.userId,
    endpointPrefix: s.subscription.endpoint.substring(0, 45) + '...',
    timezone: s.location?.timezone || 'Asia/Jakarta',
    preferences: s.preferences,
    customRemindersCount: s.customReminders?.length || 0,
    customReminders: s.customReminders || [],
    lastSentKeys: Object.keys(s.lastSentReminders || {})
  }));

  res.json({
    serverTimeUtc: now.toISOString(),
    serverTimeJakarta: now.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
    totalActiveSubscribers: subscribers.length,
    subscribers: formattedSubscribers
  });
});

// Helper: safe date conversion to user's localized date string (YYYY-MM-DD)
function getLocalDateString(date: Date, timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(date);
  } catch (err) {
    return date.toISOString().split('T')[0];
  }
}

function getShortName(fullName: string | undefined): string {
  if (!fullName) return "";
  return fullName.trim().split(" ")[0];
}

function getPrayerNotificationText(prayerName: string, userName: string) {
  const shortName = getShortName(userName);

  const bodies: Record<string, string> = {
    Subuh: `Halo ${shortName}, awali hari dengan ibadah yang tenang.`,
    Dzuhur: `Halo ${shortName}, jeda sebentar untuk sholat.`,
    Ashar: `Halo ${shortName}, semoga soremu tetap diberkahi.`,
    Maghrib: `Halo ${shortName}, yuk tunaikan sholat Maghrib.`,
    Isya: `Halo ${shortName}, tutup hari dengan ibadah yang tenang.`
  };

  return {
    title: `Waktunya Sholat ${prayerName}`,
    body: shortName
      ? (bodies[prayerName] || `Halo ${shortName}, yuk tunaikan sholat ${prayerName}.`)
      : `Sudah masuk waktu sholat ${prayerName}.`
  };
}

// Core Server-Side Scheduled Notifications Engine
async function runScheduledNotificationsCheck(): Promise<{ sentCount: number; subscriberCount: number }> {
  const subscribers = readSubscribers();
  const now = new Date();

  if (subscribers.length === 0) {
    return { sentCount: 0, subscriberCount: 0 };
  }

  let sentCount = 0;
  const liveSubscribersState: Subscriber[] = [...subscribers];

  for (let i = 0; i < liveSubscribersState.length; i++) {
    const sub = liveSubscribersState[i];
    if (!sub.subscription || !sub.subscription.endpoint) continue;

    const timezone = sub.location?.timezone || 'Asia/Jakarta';
    const lat = sub.location?.lat || -6.200000;
    const lng = sub.location?.lng || 106.816666;

    // 1. Get current hour and minute in sub's local timezone
    let localTimeStr = '';
    try {
      localTimeStr = now.toLocaleString('en-US', { timeZone: timezone });
    } catch (e) {
      localTimeStr = now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' });
    }

    const localDate = new Date(localTimeStr);
    const localHour = localDate.getHours();
    const localMinute = localDate.getMinutes();
    const todayStr = getLocalDateString(now, timezone);
    const minuteFormatted = `${localHour.toString().padStart(2, '0')}:${localMinute.toString().padStart(2, '0')}`;

    if (!sub.lastSentReminders) {
      sub.lastSentReminders = {};
    }

    // Dynamic short name extraction for personal greetings
    let extractedName = '';
    if (sub.userId && sub.userId.startsWith('user_')) {
      extractedName = sub.userId.substring(5);
    } else if (sub.userId && sub.userId !== 'anonymous') {
      extractedName = sub.userId;
    }
    const shortName = getShortName(extractedName);

    // Helper to send individual push and record state
    const attemptPush = async (reminderKey: string, title: string, body: string, url: string) => {
      // Prevent double send on same day
      if (sub.lastSentReminders?.[reminderKey] === todayStr) {
        return false;
      }

      const payloadObj = JSON.stringify({
        title,
        body,
        url,
        tag: `push_${reminderKey}`,
        icon: '/icon-192.svg',
        badge: '/icon-192.svg'
      });

      try {
        await webpush.sendNotification(sub.subscription, payloadObj);
        sub.lastSentReminders![reminderKey] = todayStr;
        sentCount++;
        console.log(`[Server Background Scheduler] Dispatched "${title}" to subscriber ${sub.id}`);
        return true;
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          console.warn(`[Server Background Scheduler] Expired endpoint detected. Removing sub: ${sub.id}`);
          liveSubscribersState.splice(i, 1);
          i--; // Adjust index
        } else {
          console.error(`[Server Background Scheduler] Failed sending to sub ${sub.id}:`, err.message || err);
        }
        return false;
      }
    };

    // A. TAHAJUD REMINDER (03:00 to 03:45 Local)
    if (sub.preferences?.tahajud && localHour === 3 && localMinute >= 0 && localMinute < 45) {
      await attemptPush(
        'tahajud',
        'Ayo Sholat Tahajud',
        shortName ? `Halo ${shortName}, waktu tenang untuk mendekat kepada Allah.` : 'Waktu tenang untuk mendekat kepada Allah.',
        '/?tab=dzikir&cat=tahajud'
      );
    }

    // B. DZIKIR PAGI REMINDER (06:00 to 06:45 Local)
    if (sub.preferences?.dzikirPagi && localHour === 6 && localMinute >= 0 && localMinute < 45) {
      await attemptPush(
        'dzikirPagi',
        'Waktunya Dzikir Pagi',
        shortName ? `Halo ${shortName}, luangkan sebentar untuk mengingat Allah.` : 'Luangkan sebentar untuk mengingat Allah.',
        '/?tab=dzikir&cat=pagi'
      );
    }

    // C. DZIKIR PETANG REMINDER (17:00 to 17:45 Local)
    if (sub.preferences?.dzikirPetang && localHour === 17 && localMinute >= 0 && localMinute < 45) {
      await attemptPush(
        'dzikirPetang',
        'Waktunya Dzikir Petang',
        shortName ? `Halo ${shortName}, tenangkan soremu dengan dzikir.` : 'Tenangkan soremu dengan dzikir.',
        '/?tab=dzikir&cat=petang'
      );
    }

    // D. DUA AYAT TERAKHIR QS. AL-BAQARAH (21:00 to 21:45 Local)
    if (localHour === 21 && localMinute >= 0 && localMinute < 45) {
      await attemptPush(
        'baqarahNight',
        'Dua Ayat Terakhir Al-Baqarah',
        shortName ? `Halo ${shortName}, luangkan waktu membaca QS. Al-Baqarah: 285–286 malam ini.` : 'Luangkan waktu membaca dua ayat terakhir QS. Al-Baqarah (285–286) malam ini.',
        '/'
      );
    }

    // E. DYNAMIC SHOLAT REMINDERS & CORRESPONDING GUIDES
    const computedPrayers = calculatePrayerTimes(lat, lng, now);
    const prayersList = [
      { key: 'subuh', displayName: 'Subuh', time: computedPrayers.subuh },
      { key: 'dzuhur', displayName: 'Dzuhur', time: computedPrayers.dzuhur },
      { key: 'ashar', displayName: 'Ashar', time: computedPrayers.ashar },
      { key: 'maghrib', displayName: 'Maghrib', time: computedPrayers.maghrib },
      { key: 'isya', displayName: 'Isya', time: computedPrayers.isya }
    ];

    for (const p of prayersList) {
      if (!p.time) continue;

      const pTimeMs = p.time.getTime();
      const nowMs = now.getTime();

      // i) Prayer Alert: Send EXACTLY at prayer time (within 10 minutes window)
      const diffAlertMinutes = (nowMs - pTimeMs) / (60 * 1000);

      if (sub.preferences?.prayerReminder && diffAlertMinutes >= 0 && diffAlertMinutes < 10) {
        const notifInfo = getPrayerNotificationText(p.displayName, extractedName);
        await attemptPush(
          `alert_${p.key}`,
          notifInfo.title,
          notifInfo.body,
          '/'
        );
      }

      // ii) After Prayer Guide Prompt: Send 20 minutes after prayer time
      const afterPrayerOffsetMs = pTimeMs + (20 * 60 * 1000);
      const diffAfterMinutes = (nowMs - afterPrayerOffsetMs) / (60 * 1000);

      if (sub.preferences?.afterPrayerReminder && diffAfterMinutes >= 0 && diffAfterMinutes < 10) {
        await attemptPush(
          `after_${p.key}`,
          'Baru Selesai Sholat?',
          shortName ? `Halo ${shortName}, yuk lanjut dzikir sebentar.` : `Lengkapi pahalamu dengan tadarus atau dzikir singkat setelah sholat ${p.displayName}.`,
          '/?tab=setelah-sholat'
        );
      }

      // iii) Custom Dua Continuation Prompt (if customDua is enabled, 35 minutes after prayer)
      const customDuaOffsetMs = pTimeMs + (35 * 60 * 1000);
      const diffDuaMinutes = (nowMs - customDuaOffsetMs) / (60 * 1000);

      if (sub.preferences?.customDua && diffDuaMinutes >= 0 && diffDuaMinutes < 10) {
        await attemptPush(
          `customDua_${p.key}`,
          'Lanjut Baca Doa?',
          shortName ? `Halo ${shortName}, doa pribadimu siap dibaca.` : `Mari panjatkan untaian doa pribadi terbaikmu di hadapan Allah sekarang sehabis zikir fardhu.`,
          '/?tab=baca-custom-doa'
        );
      }
    }

    // F. CUSTOM USER SCHEDULED REMINDERS (e.g. custom time "10:00", "2 menit lagi", etc.)
    if (sub.customReminders && Array.isArray(sub.customReminders)) {
      for (const rem of sub.customReminders) {
        if (!rem.enabled) continue;

        let shouldTrigger = false;
        const remSentKey = `custom_${rem.id}`;

        // Case 1: HH:mm format (e.g. "10:00", "06:30")
        if (/^\d{1,2}:\d{2}$/.test(rem.time)) {
          const [tH, tM] = rem.time.split(':').map(n => parseInt(n, 10));
          if (localHour === tH && localMinute === tM) {
            if (sub.lastSentReminders[remSentKey] !== todayStr) {
              shouldTrigger = true;
            }
          }
        } 
        // Case 2: ISO timestamp or numeric ms timestamp
        else {
          const targetMs = new Date(rem.time).getTime();
          if (!isNaN(targetMs)) {
            const diffMs = now.getTime() - targetMs;
            // Within 10 minutes past scheduled time and not yet triggered
            if (diffMs >= 0 && diffMs <= 10 * 60 * 1000 && !sub.lastSentReminders[remSentKey]) {
              shouldTrigger = true;
            }
          }
        }

        if (shouldTrigger) {
          const triggered = await attemptPush(
            remSentKey,
            rem.title || 'Pengingat Ruang Dzikir',
            rem.body || 'Waktunya berdzikir dan mendekatkan diri kepada Allah.',
            rem.url || '/?tab=beranda'
          );

          if (triggered) {
            rem.lastSentAt = new Date().toISOString();
            if (rem.repeat === 'once') {
              rem.enabled = false;
            }
          }
        }
      }
    }
  }

  writeSubscribers(liveSubscribersState);
  return { sentCount, subscriberCount: liveSubscribersState.length };
}

// API: Cron entry point for external schedulers (Google Cloud Scheduler / Vercel Cron)
app.get('/api/cron/notifications', async (req, res) => {
  console.log('[Cron] Checking scheduled notification reminders...');
  try {
    const result = await runScheduledNotificationsCheck();
    res.json({
      success: true,
      message: `Cron check finished. Sent ${result.sentCount} notifications. Active database size: ${result.subscriberCount}`
    });
  } catch (err: any) {
    console.error('[Cron] Error during scheduled check:', err);
    res.status(500).json({ success: false, error: err.message || 'Cron error' });
  }
});

// API: App Version Single Source of Truth
app.get('/api/version', (req, res) => {
  try {
    const versionFile = path.join(process.cwd(), 'version.json');
    if (fs.existsSync(versionFile)) {
      const data = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
      return res.json({ success: true, ...data });
    }
  } catch (err) {
    // fallback
  }
  res.json({ success: true, version: '3.10', semver: '3.10.0', appName: 'Ruang Dzikir' });
});

// Serve Service Worker with strict no-cache headers so browsers immediately pick up version bumps
app.get('/sw.js', (req, res) => {
  const swPath = path.join(process.cwd(), process.env.NODE_ENV === 'production' ? 'dist/sw.js' : 'public/sw.js');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Content-Type', 'application/javascript');
  if (fs.existsSync(swPath)) {
    return res.sendFile(swPath);
  }
  const fallbackPath = path.join(process.cwd(), 'public/sw.js');
  if (fs.existsSync(fallbackPath)) {
    return res.sendFile(fallbackPath);
  }
  res.status(404).send('Service worker not found');
});

// Configure Vite middleware in development or static asset directories in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server: httpServer }
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
    console.log(`[Server] Mounted Vite Development Middleware (HMR: ${isHmrDisabled ? 'disabled' : 'enabled with HTTP server binding'})`);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log(`[Server] Serving production build static files from ${distPath}`);
  }

  // START BACKGROUND SCHEDULER WORKER (Every 15 seconds on the server process)
  console.log('⏰ [Server Background Scheduler] Starting notification engine interval (every 15s)...');
  setInterval(async () => {
    try {
      await runScheduledNotificationsCheck();
    } catch (e) {
      console.error('[Server Background Scheduler] Uncaught error in interval:', e);
    }
  }, 15000);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 [Server] Ruang Dzikir custom server running on http://localhost:${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  const reasonStr = String(reason);
  if (reasonStr.includes('WebSocket') || reasonStr.includes('vite')) {
    // Gracefully ignore Vite development websocket drops
    return;
  }
  console.warn('[Server] Intercepted unhandled rejection:', reason);
});

startServer();

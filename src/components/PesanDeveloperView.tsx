import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import AppDetailHeader from './AppDetailHeader';
import { DeveloperMessage } from '../types/developerMessage';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { 
  fetchDeveloperMessages, 
  sendDeveloperMessage, 
  subscribeToDeveloperMessages,
  updateMessageStatus,
  deleteDeveloperMessage,
  getMyMessageIds
} from '../utils/developerMessages';

interface PesanDeveloperViewProps {
  onBack: () => void;
  themeColor?: 'blue' | 'pink';
  userName?: string;
  setUserName?: (name: string) => void;
  navigateTo?: (tab: string, category?: string | null) => void;
}

export default function PesanDeveloperView({
  onBack,
  themeColor = 'blue',
  userName: propUserName,
  setUserName: propSetUserName,
  navigateTo
}: PesanDeveloperViewProps) {
  // Local storage fallback for user profile name
  const [localStoredName, setLocalStoredName] = useLocalStorage<string>('ruangDzikir_userName', 'Aldi');
  
  // Resolve effective profile name
  const currentProfileName = (propUserName !== undefined ? propUserName : localStoredName) || '';
  const trimmedProfileName = currentProfileName.trim();
  const hasProfileName = trimmedProfileName.length > 0;

  // Identity selection: Default to 'profil' if profile name is set, else 'anonim' or 'profil'
  const [identityType, setIdentityType] = useState<'profil' | 'anonim'>('profil');
  const [messageText, setMessageText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Anti-spam cooldown timer state
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Messages List State
  const [messages, setMessages] = useState<DeveloperMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isRealtimeActive, setIsRealtimeActive] = useState(true);

  // Active Dropdown Menu State for `⋮` (Message ID)
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Delete Confirmation Modal State
  const [messageToDelete, setMessageToDelete] = useState<DeveloperMessage | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Quick Set Profile Name Modal (if profile name is empty)
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [inputNewName, setInputNewName] = useState(trimmedProfileName);

  // Admin Moderation Mode (for Developer / Admin review)
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Cooldown countdown effect
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds(prev => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  // Close active dropdown menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.message-actions-menu')) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Initial fetch and Realtime subscription
  useEffect(() => {
    loadInitialMessages();

    // Subscribe to SSE realtime broadcast
    const unsubscribe = subscribeToDeveloperMessages({
      onNewMessage: (newMsg) => {
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) {
            return prev;
          }
          return [newMsg, ...prev];
        });
      },
      onStatusChange: (id, newStatus) => {
        setMessages(prev => {
          if (!isAdminMode && newStatus !== 'published') {
            return prev.filter(m => m.id !== id);
          }
          return prev.map(m => m.id === id ? { ...m, status: newStatus as any } : m);
        });
      },
      onDeleteMessage: (id) => {
        setMessages(prev => prev.filter(m => m.id !== id));
      },
      onConnectionStateChange: (connected) => {
        setIsRealtimeActive(connected);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isAdminMode]);

  const loadInitialMessages = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const data = await fetchDeveloperMessages(20, undefined, isAdminMode);
      setMessages(data.messages || []);
      setHasMore(data.hasMore || false);
    } catch (err: any) {
      const msg = typeof err === 'string' ? err : (err?.message ? String(err.message) : 'Pesan belum dapat dimuat.');
      setFetchError(msg === '[object Object]' ? 'Layanan pesan backend belum tersedia di hosting ini.' : msg);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreMessages = async () => {
    if (loadingMore || !hasMore || messages.length === 0) return;

    setLoadingMore(true);
    const lastMessage = messages[messages.length - 1];
    try {
      const data = await fetchDeveloperMessages(20, lastMessage.createdAt, isAdminMode);
      if (data.messages && data.messages.length > 0) {
        setMessages(prev => {
          const existingIds = new Set(prev.map(m => m.id));
          const newUnique = data.messages.filter(m => !existingIds.has(m.id));
          return [...prev, ...newUnique];
        });
        setHasMore(data.hasMore);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error('Failed to load more messages:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSaveProfileName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = inputNewName.trim();
    if (!cleanName) return;

    if (propSetUserName) {
      propSetUserName(cleanName);
    }
    setLocalStoredName(cleanName);
    setShowEditNameModal(false);
    setIdentityType('profil');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedMsg = messageText.trim();
    if (!trimmedMsg) {
      setSubmitError('Harap tuliskan pesan terlebih dahulu.');
      return;
    }

    if (trimmedMsg.length > 1000) {
      setSubmitError('Pesan maksimal 1000 karakter.');
      return;
    }

    // Check if user chose "Nama Profil" but hasn't set their name yet
    if (identityType === 'profil' && !hasProfileName) {
      setSubmitError('Nama profil belum diatur. Silakan atur nama profil atau pilih mode Anonim.');
      return;
    }

    if (cooldownSeconds > 0) {
      setSubmitError(`Harap tunggu ${cooldownSeconds} detik sebelum mengirim pesan lagi.`);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const isAnon = identityType === 'anonim';
    const finalDisplayName = isAnon ? 'Anonim' : trimmedProfileName;

    try {
      const sent = await sendDeveloperMessage({
        isAnonymous: isAnon,
        displayName: finalDisplayName,
        message: trimmedMsg
      });

      // Optimistically add to top of feed if not already added by SSE
      setMessages(prev => {
        if (prev.some(m => m.id === sent.id)) return prev;
        return [{ ...sent, isOwner: true }, ...prev];
      });

      // Reset form text
      setMessageText('');
      setSubmitSuccess(true);
      setCooldownSeconds(30); // 30s rate limit cooldown

      // Auto dismiss success feedback after 5 seconds
      setTimeout(() => {
        setSubmitSuccess(false);
      }, 5000);
    } catch (err: any) {
      const msg = typeof err === 'string' ? err : (err?.message ? String(err.message) : 'Pesan gagal dikirim. Periksa koneksi internet dan coba lagi.');
      setSubmitError(msg === '[object Object]' ? 'Pesan gagal dikirim. Layanan server backend tidak terjangkau.' : msg);
    } finally {
      setSubmitting(false);
    }
  };

  // User Deleting Own Message
  const handleConfirmDelete = async () => {
    if (!messageToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteDeveloperMessage(messageToDelete.id, isAdminMode);
      // Optimistically remove from feed
      setMessages(prev => prev.filter(m => m.id !== messageToDelete.id));
      setMessageToDelete(null);
      setActiveMenuId(null);
    } catch (err: any) {
      const msg = typeof err === 'string' ? err : (err?.message ? String(err.message) : 'Gagal menghapus pesan. Coba beberapa saat lagi.');
      setDeleteError(msg === '[object Object]' ? 'Gagal menghapus pesan.' : msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Admin moderation status change
  const handleModerateStatus = async (id: string, newStatus: 'published' | 'hidden' | 'deleted') => {
    setActionLoadingId(id);
    try {
      await updateMessageStatus(id, newStatus);
      setMessages(prev => {
        if (!isAdminMode && newStatus !== 'published') {
          return prev.filter(m => m.id !== id);
        }
        return prev.map(m => m.id === id ? { ...m, status: newStatus } : m);
      });
    } catch (err: any) {
      alert(err.message || 'Gagal mengubah status pesan.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Format date helper in Indonesian
  const formatMessageDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return 'Baru saja';

      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(date);
    } catch (e) {
      return 'Tanggal tidak tersedia';
    }
  };

  // Check if a message belongs to this client
  const myLocalIds = new Set(getMyMessageIds());
  const isMessageMine = (msg: DeveloperMessage) => {
    return Boolean(msg.isOwner || myLocalIds.has(msg.id));
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.18, ease: 'linear' }}
      className="flex flex-col h-full overflow-hidden relative z-40"
      style={{ background: 'var(--app-bg)' }}
    >
      <AppDetailHeader 
        title="Pesan untuk Developer" 
        subtitle="Ruang Dzikir"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={() => setIsAdminMode(!isAdminMode)}
            className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border transition-all cursor-pointer ${
              isAdminMode 
                ? 'bg-amber-100 border-amber-300 text-amber-800' 
                : 'bg-slate-100/70 border-slate-200 text-slate-400 hover:text-slate-600'
            }`}
            title="Toggle Admin Moderasi"
          >
            {isAdminMode ? 'Mode Admin' : 'Dev'}
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4.5 py-5 scrollbar-none">
        <div className="w-full max-w-md mx-auto flex flex-col gap-5 pb-24 text-left">
          
          {/* Header Title & Intro Description */}
          <div className="flex flex-col gap-1.5 px-1">
            <h2 className="font-extrabold text-[#1E293B] text-xl font-sans tracking-tight">
              Pesan untuk Developer
            </h2>
            <p className="text-[13px] text-[#64748B] font-medium leading-relaxed font-sans">
              Bagikan saran, kritik, ide, atau pesanmu untuk membantu Ruang Dzikir menjadi lebih baik.
            </p>
          </div>

          {/* Form Card */}
          <form 
            onSubmit={handleSubmit}
            className="rounded-[24px] p-5 border border-border-glass shadow-3xs flex flex-col gap-4 text-left glass-card"
          >
            {/* 1. Identitas Pengirim (Segmented Control: [Nama Profil] [Anonim]) */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider font-sans">
                  Identitas Pengirim
                </label>
                {identityType === 'profil' && !hasProfileName && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputNewName('');
                      setShowEditNameModal(true);
                    }}
                    className="text-[11px] font-extrabold text-primary-blue hover:underline cursor-pointer font-sans"
                  >
                    + Atur Nama
                  </button>
                )}
              </div>
              
              {/* Segmented Control */}
              <div className="relative flex bg-slate-100/80 dark:bg-slate-800/80 border border-border-glass rounded-full p-1 self-stretch">
                {(['profil', 'anonim'] as const).map((type) => {
                  const label = type === 'profil' ? 'Nama Profil' : 'Anonim';
                  const isActive = identityType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setIdentityType(type)}
                      className="relative flex-1 py-2 text-xs font-bold text-center z-10 transition-colors uppercase tracking-wider duration-150 rounded-full cursor-pointer focus:outline-none"
                      style={{ color: isActive ? '#FFFFFF' : '#64748B' }}
                    >
                      {isActive && (
                        <motion.div 
                          layoutId="activePill_identityType"
                          className="absolute inset-0 bg-gradient-blue-active rounded-full shadow-sm"
                          transition={{ duration: 0.15, ease: 'linear' }}
                        />
                      )}
                      <span className="relative z-20 font-sans">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Identity Details Card / Auto-fill Feedback */}
              <div className="mt-0.5">
                {identityType === 'profil' ? (
                  hasProfileName ? (
                    <div className="flex items-center justify-between p-3 glass-card border border-border-glass rounded-2xl">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div 
                          className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 border"
                          style={{
                            background: 'var(--primary-soft)',
                            color: 'var(--text-accent)',
                            borderColor: 'var(--primary-border)'
                          }}
                        >
                          {trimmedProfileName.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[11px] font-bold text-slate-400 font-sans uppercase tracking-wider">
                            Nama dari Profil
                          </span>
                          <span className="text-sm font-extrabold text-slate-800 font-sans truncate">
                            {trimmedProfileName}
                          </span>
                        </div>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setInputNewName(trimmedProfileName);
                          setShowEditNameModal(true);
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:text-slate-700 glass-card border border-border-glass rounded-lg cursor-pointer hover:opacity-90 transition-opacity font-sans shrink-0 ml-2"
                        title="Ubah nama di profil"
                      >
                        Ubah
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 bg-amber-50/60 border border-amber-200/80 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-amber-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <span className="text-xs font-bold text-amber-800 font-sans">
                          Nama belum diatur di profil
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setInputNewName('');
                          setShowEditNameModal(true);
                        }}
                        className="px-2.5 py-1 text-xs font-extrabold text-white bg-primary-blue rounded-lg cursor-pointer font-sans shrink-0 ml-2"
                      >
                        Atur Nama
                      </button>
                    </div>
                  )
                ) : (
                  <div className="flex items-center gap-2.5 p-3 glass-card border border-border-glass rounded-2xl">
                    <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center font-extrabold text-xs shrink-0">
                      A
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-bold text-slate-400 font-sans uppercase tracking-wider">
                        Mode Anonim
                      </span>
                      <span className="text-xs font-bold text-slate-700 font-sans">
                        Pesan dikirim tanpa menampilkan nama profil.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Textarea Pesan */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="messageTextarea" className="text-xs font-extrabold text-slate-700 font-sans">
                  Pesan kamu
                </label>
                <span className="text-[11px] font-mono font-bold text-slate-400">
                  {messageText.length} / 1000
                </span>
              </div>
              <textarea
                id="messageTextarea"
                rows={4}
                maxLength={1000}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Tulis pesan, saran, kritik, atau ide di sini..."
                className="w-full p-3.5 rounded-xl border border-border-glass glass-card text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-primary-blue transition-all resize-none min-h-[110px] font-sans leading-relaxed"
              />
            </div>

            {/* Submit Error feedback if any */}
            {submitError && (
              <div className="p-3 bg-rose-50/80 border border-rose-200 rounded-xl text-rose-600 text-xs font-semibold leading-relaxed flex items-start gap-2">
                <svg className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{submitError}</span>
              </div>
            )}

            {/* Submit Success feedback */}
            <AnimatePresence>
              {submitSuccess && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15, ease: 'linear' }}
                  className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex flex-col gap-0.5 font-sans"
                >
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-700 text-[13px]">
                    <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
                    </svg>
                    <span>Pesan berhasil dikirim.</span>
                  </div>
                  <p className="text-[11px] text-emerald-600 font-medium pl-5.5">
                    Terima kasih sudah membantu mengembangkan Ruang Dzikir.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Tombol Kirim */}
            <button
              type="submit"
              disabled={submitting || !messageText.trim() || cooldownSeconds > 0}
              className="w-full py-3.5 px-4 rounded-xl text-white font-extrabold text-xs uppercase tracking-wider font-sans transition-all duration-150 active:scale-98 disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-2 shadow-xs"
              style={{ background: 'var(--primary)' }}
            >
              {submitting ? (
                <>
                  <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Mengirim...</span>
                </>
              ) : cooldownSeconds > 0 ? (
                <span>Tunggu ({cooldownSeconds}s)</span>
              ) : (
                <>
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                  </svg>
                  <span>Kirim Pesan</span>
                </>
              )}
            </button>
          </form>

          {/* Section: Pesan dari Pengguna (Daftar Pesan Publik) */}
          <div className="flex flex-col gap-3 mt-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-[#1E293B] text-sm uppercase tracking-wider font-sans">
                  Pesan dari Pengguna
                </h3>
                {messages.length > 0 && (
                  <span
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border tabular-nums"
                    style={{
                      background: 'var(--primary-soft)',
                      borderColor: 'var(--glass-border-accent)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {messages.length}
                  </span>
                )}
              </div>
            </div>

            {/* Error Loading State */}
            {fetchError && (
              <div className="p-5 glass-card rounded-[22px] border border-rose-500/30 text-center flex flex-col items-center gap-2.5">
                <p className="text-[12.5px] font-bold text-rose-500">
                  {fetchError}
                </p>
                <button
                  type="button"
                  onClick={loadInitialMessages}
                  className="px-4 h-9 rounded-full bg-rose-500/15 text-rose-500 text-[12px] font-bold border border-rose-500/25 hover:bg-rose-500/20 transition-colors cursor-pointer"
                >
                  Coba lagi
                </button>
              </div>
            )}

            {/* Loading Skeleton */}
            {loading && !fetchError && (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-[22px] p-4.5 glass-card flex flex-col gap-3 animate-pulse">
                    <div className="flex items-center justify-between">
                      <div className="h-3.5 rounded w-24" style={{ background: 'var(--primary-soft)' }} />
                      <div className="h-3 rounded w-20" style={{ background: 'var(--primary-soft)' }} />
                    </div>
                    <div className="h-3 rounded w-full" style={{ background: 'var(--primary-soft)' }} />
                    <div className="h-3 rounded w-4/5" style={{ background: 'var(--primary-soft)' }} />
                  </div>
                ))}
              </div>
            )}

            {/* Empty State */}
            {!loading && !fetchError && messages.length === 0 && (
              <div className="rounded-[24px] p-8 glass-card flex flex-col items-center justify-center text-center gap-2">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mb-1 border"
                  style={{
                    background: 'var(--primary-soft)',
                    borderColor: 'var(--glass-border-accent)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h4 className="font-extrabold text-[14.5px]" style={{ color: 'var(--text-primary)' }}>
                  Belum ada pesan.
                </h4>
                <p className="text-[12.5px] leading-relaxed max-w-[260px]" style={{ color: 'var(--text-secondary)' }}>
                  Jadilah orang pertama yang berbagi pesan untuk developer.
                </p>
              </div>
            )}

            {/* Messages Feed */}
            {!loading && !fetchError && messages.length > 0 && (
              <div className="flex flex-col gap-3">
                {messages.map((item) => {
                  const isItemAnonymous = item.isAnonymous || item.displayName === 'Anonim';
                  const displayAuthor = isItemAnonymous ? 'Anonim' : item.displayName;
                  const isMine = isMessageMine(item);
                  const isMenuOpen = activeMenuId === item.id;

                  return (
                    <div 
                      key={item.id}
                      className={`rounded-[22px] p-4.5 border shadow-3xs flex flex-col gap-2.5 transition-all text-left relative glass-card ${
                        item.status === 'hidden'
                          ? 'border-amber-300 opacity-80'
                          : item.status === 'deleted'
                          ? 'border-rose-300 opacity-60'
                          : isMine
                          ? 'border-primary-blue/40'
                          : 'border-border-glass'
                      }`}
                    >
                      {/* Author Header & Date + Action Menu */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div 
                            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-extrabold text-[11px] border"
                            style={
                              isItemAnonymous
                                ? { background: 'var(--card-sub-bg)', color: 'var(--text-muted)', borderColor: 'var(--primary-border)' }
                                : { background: 'var(--primary-soft)', color: 'var(--text-accent)', borderColor: 'var(--primary-border)' }
                            }
                          >
                            {isItemAnonymous ? 'A' : (displayAuthor.charAt(0).toUpperCase() || 'U')}
                          </div>
                          
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-extrabold text-slate-800 text-[13px] font-sans truncate">
                                {displayAuthor}
                              </span>
                              {isMine && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60 uppercase">
                                  Kamu
                                </span>
                              )}
                              {item.status !== 'published' && isAdminMode && (
                                <span className={`text-[9px] font-black px-1.5 py-0.2 rounded uppercase ${
                                  item.status === 'hidden' ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300' : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                }`}>
                                  {item.status}
                                </span>
                              )}
                            </div>
                            <span className="text-[10.5px] font-medium text-slate-400 font-sans">
                              {formatMessageDate(item.createdAt)}
                            </span>
                          </div>
                        </div>

                        {/* Right: Three Dots Menu ⋮ for Message Owner */}
                        {isMine && (
                          <div className="relative message-actions-menu shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(isMenuOpen ? null : item.id);
                              }}
                              className="p-1.5 rounded-full hover:bg-slate-100/60 dark:hover:bg-slate-800/60 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                              title="Opsi Pesan"
                              aria-label="Opsi Pesan"
                            >
                              <svg className="w-4.5 h-4.5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                              </svg>
                            </button>

                            {/* Dropdown Menu Popup */}
                            <AnimatePresence>
                              {isMenuOpen && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                                  transition={{ duration: 0.12, ease: 'easeOut' }}
                                  className="absolute right-0 top-8 z-30 w-36 glass-card rounded-xl shadow-lg border border-border-glass py-1 overflow-hidden"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      setMessageToDelete(item);
                                    }}
                                    className="w-full px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50/50 dark:hover:bg-rose-950/40 flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    <svg className="w-3.5 h-3.5 text-rose-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                    <span>Hapus Pesan</span>
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>

                      {/* Message Content (Plain text with linebreaks) */}
                      <p className="text-[13px] text-slate-700 font-medium leading-relaxed font-sans whitespace-pre-line break-words pt-0.5">
                        {item.message}
                      </p>

                      {/* Admin Moderation Bar (Visible only when Admin Mode is turned on) */}
                      {isAdminMode && (
                        <div className="pt-2.5 mt-1 border-t border-border-glass flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-slate-400 truncate max-w-[120px]">
                            ID: {item.id}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {item.status === 'published' ? (
                              <button
                                type="button"
                                disabled={actionLoadingId === item.id}
                                onClick={() => handleModerateStatus(item.id, 'hidden')}
                                className="text-[10px] font-bold px-2 py-1 rounded bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 cursor-pointer transition-colors"
                              >
                                Sembunyikan
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={actionLoadingId === item.id}
                                onClick={() => handleModerateStatus(item.id, 'published')}
                                className="text-[10px] font-bold px-2 py-1 rounded bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer transition-colors"
                              >
                                Publikasikan
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={actionLoadingId === item.id}
                              onClick={() => {
                                setMessageToDelete(item);
                              }}
                              className="text-[10px] font-bold px-2 py-1 rounded bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer transition-colors"
                            >
                              Hapus (Admin)
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Pagination Load More Button */}
                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={loadMoreMessages}
                    className="w-full py-3 rounded-2xl glass-card border border-border-glass text-slate-600 font-extrabold text-xs font-sans uppercase tracking-wider shadow-3xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2 mt-1"
                  >
                    {loadingMore ? (
                      <>
                        <svg className="animate-spin w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Memuat...</span>
                      </>
                    ) : (
                      <span>Muat pesan lainnya</span>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Confirmation Modal: Hapus Pesan Milik Sendiri */}
      <AnimatePresence>
        {messageToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isDeleting) setMessageToDelete(null);
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Dialog Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="relative w-full max-w-sm glass-card rounded-3xl p-6 shadow-2xl border border-border-glass flex flex-col gap-4 text-left z-10"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-100 dark:border-rose-900 text-rose-600 flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>

              <div className="flex flex-col gap-1">
                <h3 className="font-extrabold text-slate-800 text-base font-sans">
                  Hapus pesan ini?
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed font-sans">
                  Pesan yang sudah dihapus tidak dapat dikembalikan.
                </p>
              </div>

              {deleteError && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-600 dark:text-rose-300 text-xs font-medium">
                  {deleteError}
                </div>
              )}

              {/* Action Buttons: Batal & Hapus */}
              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setMessageToDelete(null)}
                  className="flex-1 py-3 px-4 rounded-xl border border-border-glass text-slate-600 dark:text-slate-300 glass-card font-bold text-xs uppercase tracking-wider font-sans transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs uppercase tracking-wider font-sans transition-colors cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isDeleting ? (
                    <>
                      <svg className="animate-spin w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Menghapus...</span>
                    </>
                  ) : (
                    <span>Hapus</span>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Edit Profile Name Modal */}
      <AnimatePresence>
        {showEditNameModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditNameModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <motion.form
              onSubmit={handleSaveProfileName}
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="relative w-full max-w-sm glass-card rounded-3xl p-6 shadow-2xl border border-border-glass flex flex-col gap-4 text-left z-10"
            >
              <div className="flex flex-col gap-1">
                <h3 className="font-extrabold text-slate-800 text-base font-sans">
                  Atur Nama Profil
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed font-sans">
                  Nama ini akan otomatis digunakan saat kamu mengirim pesan dengan mode Nama Profil.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="quickProfileNameInput" className="text-xs font-bold text-slate-700 font-sans">
                  Nama Panggilan
                </label>
                <input
                  id="quickProfileNameInput"
                  type="text"
                  maxLength={50}
                  autoFocus
                  value={inputNewName}
                  onChange={(e) => setInputNewName(e.target.value)}
                  placeholder="Contoh: Aldi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border-glass glass-card text-slate-800 text-sm focus:outline-none focus:border-primary-blue transition-all font-sans"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditNameModal(false)}
                  className="flex-1 py-3 px-4 rounded-xl border border-border-glass text-slate-600 dark:text-slate-300 glass-card font-bold text-xs uppercase tracking-wider font-sans transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!inputNewName.trim()}
                  className="flex-1 py-3 px-4 rounded-xl text-white font-extrabold text-xs uppercase tracking-wider font-sans transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                  style={{ background: 'var(--primary)' }}
                >
                  Simpan
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

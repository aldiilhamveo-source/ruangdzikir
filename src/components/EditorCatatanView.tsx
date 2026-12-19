import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Star, Copy, Check, Trash2, CalendarDays } from 'lucide-react';
import {
  getLocalNotes,
  savePersonalNote,
  softDeleteNote,
  toggleFavoriteNote,
} from '../utils/personalNotesService';

interface EditorCatatanViewProps {
  noteId?: string | null;
  onBack: () => void;
  themeColor?: 'blue' | 'pink';
  isDark?: boolean;
}

export const EditorCatatanView: React.FC<EditorCatatanViewProps> = ({
  noteId,
  onBack,
}) => {
  const [currentId, setCurrentId] = useState<string | null>(noteId || null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [copied, setCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isDirtyRef = useRef(false);
  const stateRef = useRef({ title, content, isFavorite, currentId });
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const adjustTextareaHeight = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const minH = Math.max(300, Math.floor(window.innerHeight * 0.48));
      const targetHeight = Math.max(textareaRef.current.scrollHeight, minH);
      textareaRef.current.style.height = `${targetHeight}px`;
    }
  }, []);

  useEffect(() => {
    stateRef.current = { title, content, isFavorite, currentId };
    adjustTextareaHeight();
  }, [title, content, isFavorite, currentId, adjustTextareaHeight]);

  useEffect(() => {
    if (noteId) {
      const localNotes = getLocalNotes();
      const existing = localNotes.find((n) => n.id === noteId);
      if (existing) {
        setTitle(existing.title || '');
        setContent(existing.content || '');
        setIsFavorite(existing.isFavorite || false);
        setLastSavedAt(existing.updatedAt);
        setCurrentId(existing.id);
      }
    }
  }, [noteId]);

  const executeSave = useCallback(async (forcedTitle?: string, forcedContent?: string) => {
    const t = (forcedTitle !== undefined ? forcedTitle : stateRef.current.title).trim();
    const c = (forcedContent !== undefined ? forcedContent : stateRef.current.content).trim();
    const fav = stateRef.current.isFavorite;
    const cid = stateRef.current.currentId;

    if (!t && !c) {
      isDirtyRef.current = false;
      setSaveStatus('idle');
      return null;
    }

    setSaveStatus('saving');
    try {
      const saved = await savePersonalNote({
        id: cid || undefined,
        title: t,
        content: c,
        color: 'cream',
        isFavorite: fav,
      });

      if (!cid) {
        setCurrentId(saved.id);
        stateRef.current.currentId = saved.id;
      }
      setLastSavedAt(saved.updatedAt);
      isDirtyRef.current = false;
      setSaveStatus('saved');
      return saved;
    } catch (err) {
      console.error('[EditorCatatan] Save error:', err);
      setSaveStatus('idle');
      return null;
    }
  }, []);

  const scheduleAutosave = useCallback(() => {
    isDirtyRef.current = true;
    setSaveStatus('saving');
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = setTimeout(() => {
      executeSave();
    }, 700);
  }, [executeSave]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    scheduleAutosave();
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    scheduleAutosave();
  };

  const handleToggleFavorite = async () => {
    const nextFav = !isFavorite;
    setIsFavorite(nextFav);
    stateRef.current.isFavorite = nextFav;
    if (currentId) {
      await toggleFavoriteNote(currentId);
      setLastSavedAt(new Date().toISOString());
    } else if (title.trim() || content.trim()) {
      executeSave();
    }
  };

  const handleCopy = () => {
    const fullText = [title.trim(), content.trim()].filter(Boolean).join('\n\n');
    if (!fullText) return;
    navigator.clipboard.writeText(fullText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDeleteNote = async () => {
    if (!currentId) {
      onBack();
      return;
    }
    setIsDeleting(true);
    try {
      await softDeleteNote(currentId);
      setShowDeleteConfirm(false);
      onBack();
    } catch (err) {
      console.error('[EditorCatatan] Failed to delete note:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSafeBack = async () => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    if (isDirtyRef.current) {
      await executeSave();
    }
    onBack();
  };

  const formattedLastSaved = lastSavedAt
    ? new Date(lastSavedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Catatan Baru';

  const wordCount = content.trim() ? content.trim().split(/\s+/).filter(Boolean).length : 0;
  const hasContent = Boolean(title.trim() || content.trim());

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="min-h-full flex flex-col relative"
      style={{ background: 'var(--app-bg)' }}
    >
      {/* 1. Seamless Progressive-Fade Header (matches AppDetailHeader) */}
      <header
        className="app-detail-header px-4"
        style={{ paddingBottom: '4px' }}
      >
        <div className="app-detail-header-inner">
          <button
            type="button"
            onClick={handleSafeBack}
            aria-label="Kembali ke Catatan Pribadi"
            className="back-button glass-subtle flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            style={{ color: 'var(--text-primary)' }}
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
          </button>

          <div className="flex flex-col items-center text-center min-w-0 px-2">
            <span
              className="text-[14px] font-extrabold tracking-tight leading-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              Catatan Pribadi
            </span>
            <span
              className="text-[10.5px] font-semibold leading-tight mt-0.5 flex items-center gap-1.5"
              style={{
                color:
                  saveStatus === 'saving'
                    ? 'var(--text-accent)'
                    : saveStatus === 'saved'
                    ? 'rgb(16, 185, 129)'
                    : 'var(--text-muted)',
              }}
            >
              {saveStatus === 'saving' && (
                <>
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse inline-block"
                    style={{ background: 'var(--primary)' }}
                  />
                  Menyimpan...
                </>
              )}
              {saveStatus === 'saved' && (
                <>
                  <Check className="w-3 h-3" strokeWidth={2.6} />
                  Tersimpan
                </>
              )}
              {saveStatus === 'idle' && formattedLastSaved}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSafeBack}
            className="header-action-right px-4 h-9 rounded-full bg-gradient-blue-active text-white text-[12px] font-bold shadow-glow-blue cursor-pointer active:scale-95 transition-transform"
          >
            Selesai
          </button>
        </div>
      </header>

      {/* 2. Elevated Frosted Glass Journal Sheet */}
      <main
        className="flex-1 w-full max-w-lg mx-auto px-4 pt-3 flex flex-col"
        style={{ paddingBottom: 'calc(112px + env(safe-area-inset-bottom))' }}
      >
        <div
          className="flex-1 glass-panel rounded-[28px] p-5 sm:p-6 flex flex-col cursor-text"
          onClick={(e) => {
            if (e.target === e.currentTarget && textareaRef.current) {
              textareaRef.current.focus();
            }
          }}
        >
          {/* Quiet Metadata Strip */}
          <div className="flex items-center justify-between gap-2 mb-4 select-none">
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold"
              style={{
                background: 'var(--glass-bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <CalendarDays className="w-3 h-3 opacity-80" strokeWidth={2} />
              <span>{formattedLastSaved}</span>
            </div>

            {wordCount > 0 && (
              <span
                className="text-[10.5px] font-semibold tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {wordCount} kata
              </span>
            )}
          </div>

          {/* Title Field */}
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="Judul catatan..."
            maxLength={150}
            className="note-editor-title w-full text-[23px] sm:text-[26px] font-extrabold tracking-tight leading-snug mb-3.5"
            style={{
              color: 'var(--text-primary)',
            }}
          />

          {/* Subtle Hairline Divider */}
          <div
            className="w-full h-px mb-4 shrink-0"
            style={{ background: 'var(--divider-color)' }}
            aria-hidden="true"
          />

          {/* Content Writing Canvas */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleContentChange}
            onInput={adjustTextareaHeight}
            placeholder="Tulis doa, refleksi, atau rasa syukurmu hari ini..."
            maxLength={50000}
            autoFocus={!title}
            className="note-editor-content flex-1 w-full text-[15.5px] sm:text-[16px] leading-[1.85] font-normal resize-none overflow-hidden"
            style={{
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </main>

      {/* 3. Calm Floating Glass Action Dock */}
      <div
        className="fixed left-1/2 -translate-x-1/2 z-40 glass-nav rounded-full px-3 py-1.5 flex items-center gap-1.5"
        style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)' }}
      >
        <button
          type="button"
          onClick={handleToggleFavorite}
          className="h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[11.5px] font-bold transition-all cursor-pointer active:scale-95"
          style={
            isFavorite
              ? {
                  background: 'rgba(245, 158, 11, 0.16)',
                  color: 'rgb(245, 158, 11)',
                }
              : {
                  color: 'var(--text-secondary)',
                }
          }
          aria-label="Tandai favorit"
        >
          <Star
            className="w-[15px] h-[15px]"
            strokeWidth={2}
            fill={isFavorite ? 'currentColor' : 'none'}
          />
          <span>{isFavorite ? 'Favorit' : 'Sematkan'}</span>
        </button>

        <span
          className="w-px h-4 shrink-0"
          style={{ background: 'var(--divider-color)' }}
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={handleCopy}
          disabled={!hasContent}
          className="h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[11.5px] font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-35 disabled:pointer-events-none"
          style={{
            color: copied ? 'rgb(16, 185, 129)' : 'var(--text-secondary)',
          }}
          aria-label="Salin catatan"
        >
          {copied ? (
            <Check className="w-[15px] h-[15px]" strokeWidth={2.4} />
          ) : (
            <Copy className="w-[15px] h-[15px]" strokeWidth={2} />
          )}
          <span>{copied ? 'Tersalin' : 'Salin'}</span>
        </button>

        {currentId && (
          <>
            <span
              className="w-px h-4 shrink-0"
              style={{ background: 'var(--divider-color)' }}
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="h-9 px-3 rounded-full flex items-center justify-center text-rose-400 hover:bg-rose-500/12 transition-all cursor-pointer active:scale-95"
              title="Hapus catatan"
              aria-label="Hapus catatan"
            >
              <Trash2 className="w-[15px] h-[15px]" strokeWidth={2} />
            </button>
          </>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-[28px] p-6 glass-panel text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 mx-auto flex items-center justify-center mb-3.5">
                <Trash2 className="w-5 h-5" strokeWidth={2} />
              </div>

              <h3 className="text-[16px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Pindahkan ke Tong Sampah?
              </h3>
              <p className="text-[12.5px] mt-1.5 mb-5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Catatan ini akan dipindahkan ke Tong Sampah. Kamu bisa memulihkannya kapan saja dari tab Sampah.
              </p>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 h-11 rounded-full text-[12.5px] font-bold glass-subtle transition-all cursor-pointer active:scale-95"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleDeleteNote}
                  className="flex-1 h-11 rounded-full text-[12.5px] font-bold bg-rose-500 hover:bg-rose-600 text-white transition-all cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  {isDeleting ? 'Menghapus...' : 'Hapus'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default EditorCatatanView;

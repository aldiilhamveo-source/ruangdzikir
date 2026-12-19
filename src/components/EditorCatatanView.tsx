import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PersonalNote } from '../types/personalNotes';
import { 
  getLocalNotes, 
  savePersonalNote, 
  softDeleteNote, 
  toggleFavoriteNote 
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
  themeColor = 'blue',
  isDark = false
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

  // References for debounced autosave
  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isDirtyRef = useRef(false);
  const stateRef = useRef({ title, content, isFavorite, currentId });
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const adjustTextareaHeight = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const targetHeight = Math.max(textareaRef.current.scrollHeight, window.innerHeight * 0.6);
      textareaRef.current.style.height = `${targetHeight}px`;
    }
  }, []);

  // Keep stateRef up to date
  useEffect(() => {
    stateRef.current = { title, content, isFavorite, currentId };
    adjustTextareaHeight();
  }, [title, content, isFavorite, currentId, adjustTextareaHeight]);

  // Load note data on mount if noteId is provided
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

  // Direct save execution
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
        isFavorite: fav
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

  // Trigger debounced autosave when user types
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

  // Handle title input
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    scheduleAutosave();
  };

  // Handle content input
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    scheduleAutosave();
  };

  // Handle favorite toggle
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

  // Handle copy note content
  const handleCopy = () => {
    const fullText = [title.trim(), content.trim()].filter(Boolean).join('\n\n');
    if (!fullText) return;
    navigator.clipboard.writeText(fullText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Handle soft delete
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

  // Handle safe back button
  const handleSafeBack = async () => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    if (isDirtyRef.current) {
      await executeSave();
    }
    onBack();
  };

  // Friendly date formatting
  const formattedLastSaved = lastSavedAt
    ? new Date(lastSavedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })
    : null;

  const accentColor = themeColor === 'pink' ? '#F472B6' : '#3B82F6';
  const wordCount = content.trim() ? content.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div 
      className="min-h-full flex flex-col transition-colors selection:bg-sky-500/20"
      style={{ background: 'var(--app-bg)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget && textareaRef.current) {
          textareaRef.current.focus();
        }
      }}
    >
      {/* 1. Header Minimalis: 56-64px compact horizontal bar */}
      <header 
        className="sticky top-0 z-30 h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between transition-colors backdrop-blur-md border-b border-slate-200/40 dark:border-slate-800/40"
        style={{ background: 'var(--app-bg-translucent, var(--app-bg))' }}
      >
        {/* Left: Chevron left icon + Label "Pribadi" */}
        <button
          onClick={handleSafeBack}
          className="flex items-center gap-1.5 py-1.5 px-2 -ml-2 rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group active:scale-95"
          aria-label="Kembali ke Catatan Pribadi"
        >
          <svg 
            className="w-5 h-5 text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-transform group-hover:-translate-x-0.5" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2.4" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          <span className="text-base font-medium tracking-tight">Pribadi</span>
        </button>

        {/* Right: Frameless/Ghost Action Icons & Selesai Pill Button */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Favorite Toggle Icon (Ghost button, no bulky border/background) */}
          <button
            onClick={handleToggleFavorite}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
              isFavorite
                ? 'text-amber-500 bg-amber-500/10 hover:bg-amber-500/20'
                : 'text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
            }`}
            title={isFavorite ? 'Batal favorit' : 'Tandai favorit'}
            aria-label="Tandai favorit"
          >
            <svg
              className="w-5 h-5"
              fill={isFavorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
              />
            </svg>
          </button>

          {/* Copy Icon (Ghost button) */}
          <button
            onClick={handleCopy}
            disabled={!title.trim() && !content.trim()}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer active:scale-90"
            title="Salin catatan"
            aria-label="Salin catatan"
          >
            {copied ? (
              <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
              </svg>
            )}
          </button>

          {/* Delete Icon (Ghost button, only shown if note exists) */}
          {currentId && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-950/20 transition-all cursor-pointer active:scale-90"
              title="Pindahkan ke tong sampah"
              aria-label="Hapus catatan"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}

          {/* Primary Action: Selesai Pill Button */}
          <button
            onClick={handleSafeBack}
            className="ml-1 sm:ml-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-white transition-all cursor-pointer shadow-xs hover:opacity-95 active:scale-95 flex items-center gap-1"
            style={{ backgroundColor: accentColor }}
          >
            Selesai
          </button>
        </div>
      </header>

      {/* 2. Area Editor, Bukan Form Input: Single Unified Canvas */}
      <main 
        className="flex-1 w-full max-w-2xl mx-auto px-6 pt-6 flex flex-col cursor-text"
        style={{ paddingBottom: 'calc(140px + env(safe-area-inset-bottom))' }}
        onClick={(e) => {
          if (e.target === e.currentTarget && textareaRef.current) {
            textareaRef.current.focus();
          }
        }}
      >
        {/* Title Input: Completely borderless, no box background, blends seamlessly with page */}
        <input
          ref={titleInputRef}
          type="text"
          value={title}
          onChange={handleTitleChange}
          placeholder="Judul"
          maxLength={150}
          className="note-editor-title w-full text-[28px] sm:text-[32px] font-semibold tracking-tight text-slate-900 dark:text-slate-50 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none leading-tight border-none outline-none ring-0 p-0 m-0"
          style={{
            background: 'transparent',
            backgroundColor: 'transparent',
            border: 'none',
            outline: 'none',
            boxShadow: 'none',
            paddingLeft: 0,
            paddingRight: 0
          }}
        />

        {/* Natural Date & Save Status: Secondary 12-13px text without any dividing line or box */}
        <div className="flex items-center gap-2 text-xs sm:text-[13px] text-slate-400 dark:text-slate-500 mt-2 mb-5 select-none font-normal">
          <span>{formattedLastSaved ? formattedLastSaved : 'Baru'}</span>
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1 text-amber-500">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping inline-block" />
              Menyimpan...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1 text-emerald-500">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
              Tersimpan
            </span>
          )}
          {content.trim() && (
            <>
              <span className="opacity-40">&bull;</span>
              <span>{wordCount} kata</span>
            </>
          )}
        </div>

        {/* Textarea: Borderless, no background panel, natural line-height ~1.65, auto-resizing */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleContentChange}
          onInput={adjustTextareaHeight}
          placeholder="Mulai menulis..."
          maxLength={50000}
          autoFocus={!title}
          className="note-editor-content flex-1 w-full text-[17px] sm:text-[18px] leading-[1.65] text-slate-800 dark:text-slate-100 placeholder:text-slate-400/60 dark:placeholder:text-slate-500/60 focus:outline-none resize-none font-normal border-none outline-none ring-0 p-0 m-0 overflow-hidden"
          style={{
            background: 'transparent',
            backgroundColor: 'transparent',
            border: 'none',
            outline: 'none',
            boxShadow: 'none',
            paddingLeft: 0,
            paddingRight: 0,
            lineHeight: 1.65
          }}
        />
      </main>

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
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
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
    </div>
  );
};
export default EditorCatatanView;

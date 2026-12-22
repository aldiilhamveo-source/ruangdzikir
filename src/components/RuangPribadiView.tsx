import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Search,
  X,
  Star,
  Trash2,
  RotateCcw,
  Copy,
  Check,
  PenLine,
  ChevronLeft,
} from 'lucide-react';
import { PersonalNote } from '../types/personalNotes';
import {
  fetchAllPersonalNotes,
  toggleFavoriteNote,
  softDeleteNote,
  restoreNote,
  permanentlyDeleteNote,
  emptyTrash,
} from '../utils/personalNotesService';
import { GlassCard, GlassIconBadge, GlassSegmentedControl } from './ui/GlassUI';

interface RuangPribadiViewProps {
  themeColor?: 'blue' | 'pink';
  isDark?: boolean;
  onOpenEditor: (noteId?: string | null) => void;
  onBack?: () => void;
}

function formatNoteDate(dateStr: string): string {
  try {
    const noteDate = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - noteDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} mnt lalu`;
    if (diffHours < 24) {
      if (now.getDate() === noteDate.getDate()) {
        return noteDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      }
      return 'Kemarin';
    }
    if (now.getFullYear() === noteDate.getFullYear()) {
      return noteDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    }
    return noteDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return 'Baru saja';
  }
}

export const RuangPribadiView: React.FC<RuangPribadiViewProps> = ({ onOpenEditor, onBack }) => {
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'favorite' | 'trash'>('all');

  const [confirmDeleteNote, setConfirmDeleteNote] = useState<{
    note: PersonalNote;
    isPermanent: boolean;
  } | null>(null);
  const [showEmptyTrashConfirm, setShowEmptyTrashConfirm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetchAllPersonalNotes().then((loaded) => {
      if (isMounted) {
        setNotes(loaded);
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const activeNotes = useMemo(() => notes.filter((n) => !n.isDeleted), [notes]);
  const favoriteNotes = useMemo(() => activeNotes.filter((n) => n.isFavorite), [activeNotes]);
  const trashNotes = useMemo(() => notes.filter((n) => n.isDeleted), [notes]);

  const displayedNotes = useMemo(() => {
    const baseList =
      activeFilter === 'all' ? activeNotes : activeFilter === 'favorite' ? favoriteNotes : trashNotes;

    const sorted = [...baseList].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    const q = searchQuery.trim().toLowerCase();
    if (!q) return sorted;

    return sorted.filter((note) => {
      const matchTitle = note.title ? note.title.toLowerCase().includes(q) : false;
      const matchContent = (note.content || '').toLowerCase().includes(q);
      return matchTitle || matchContent;
    });
  }, [activeFilter, activeNotes, favoriteNotes, trashNotes, searchQuery]);

  const handleToggleFavorite = async (e: React.MouseEvent, noteId: string) => {
    e.stopPropagation();
    const updated = await toggleFavoriteNote(noteId);
    if (updated) {
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    }
  };

  const handleSoftDelete = async (note: PersonalNote) => {
    const updated = await softDeleteNote(note.id);
    if (updated) {
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    }
    setConfirmDeleteNote(null);
  };

  const handleRestore = async (e: React.MouseEvent, noteId: string) => {
    e.stopPropagation();
    const updated = await restoreNote(noteId);
    if (updated) {
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    }
  };

  const handlePermanentDelete = async (note: PersonalNote) => {
    await permanentlyDeleteNote(note.id);
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    setConfirmDeleteNote(null);
  };

  const handleEmptyTrash = async () => {
    await emptyTrash();
    setNotes((prev) => prev.filter((n) => !n.isDeleted));
    setShowEmptyTrashConfirm(false);
  };

  const handleCopyNoteText = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <div
      className="w-full max-w-4xl mx-auto px-5 md:px-8 pt-7"
      style={{ paddingBottom: 'calc(120px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-5 gap-3">
        <div className="flex items-center gap-3 min-w-0 text-left">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali"
              className="w-9 h-9 rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 hover:opacity-90"
              style={{ color: 'var(--text-primary)' }}
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-[22px] font-extrabold tracking-tight leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
              Catatan Pribadi
            </h1>
            <p className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
              Refleksi, doa &amp; kutipan untuk dirimu.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenEditor(null)}
          className="flex items-center gap-1.5 px-4 h-10 rounded-full bg-gradient-blue-active text-white font-bold text-[12.5px] shadow-glow-blue hover:opacity-95 active:scale-95 transition-all cursor-pointer shrink-0"
          aria-label="Tambah Catatan Baru"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>Baru</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative mb-4">
        <div
          className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none"
          style={{ color: 'var(--text-accent)' }}
        >
          <Search className="w-[17px] h-[17px]" strokeWidth={2.1} />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari catatan atau kutipan..."
          className="w-full pl-11 pr-10 py-3 text-[13px] font-medium glass-search rounded-2xl focus:outline-none focus:ring-2 focus:ring-[var(--primary-accent)] transition-all placeholder:text-[var(--text-muted)]"
          style={{ color: 'var(--text-primary)' }}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Hapus pencarian"
            className="absolute inset-y-0 right-3.5 flex items-center cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* Filter Control */}
      <div className="flex flex-col gap-2.5 mb-4">
        <GlassSegmentedControl
          size="sm"
          options={[
            { value: 'all', label: `Semua (${activeNotes.length})` },
            { value: 'favorite', label: `Favorit (${favoriteNotes.length})` },
            { value: 'trash', label: trashNotes.length > 0 ? `Sampah (${trashNotes.length})` : 'Sampah' },
          ]}
          value={activeFilter}
          onChange={(v) => setActiveFilter(v as 'all' | 'favorite' | 'trash')}
        />

        {activeFilter === 'trash' && trashNotes.length > 0 && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-[11.5px] text-amber-700 dark:text-amber-300">
            <span className="text-left">Catatan di sampah dapat dipulihkan atau dihapus permanen.</span>
            <button
              type="button"
              onClick={() => setShowEmptyTrashConfirm(true)}
              className="text-[11px] font-bold text-rose-500 hover:opacity-80 shrink-0 cursor-pointer"
            >
              Kosongkan
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center" style={{ color: 'var(--text-muted)' }}>
          <div
            className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mb-2"
            style={{ borderColor: 'var(--primary-accent)', borderTopColor: 'transparent' }}
          />
          <p className="text-[12.5px]">Memuat catatan...</p>
        </div>
      ) : displayedNotes.length === 0 ? (
        <div className="py-16 px-4 flex flex-col items-center justify-center text-center gap-3">
          <GlassIconBadge size="lg" className="!w-16 !h-16 !rounded-2xl">
            <PenLine className="w-7 h-7" strokeWidth={1.8} />
          </GlassIconBadge>
          {searchQuery ? (
            <>
              <p className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
                Tidak ada hasil
              </p>
              <p className="text-[12.5px] max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                Tidak ada catatan yang cocok dengan “{searchQuery}”.
              </p>
            </>
          ) : activeFilter === 'favorite' ? (
            <>
              <p className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
                Belum ada catatan favorit
              </p>
              <p className="text-[12.5px] max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                Ketuk ikon bintang pada catatan untuk menyimpannya sebagai favorit.
              </p>
            </>
          ) : activeFilter === 'trash' ? (
            <>
              <p className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
                Tong sampah kosong
              </p>
              <p className="text-[12.5px] max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                Tidak ada catatan yang baru saja dihapus.
              </p>
            </>
          ) : (
            <>
              <p className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
                Belum ada catatan
              </p>
              <p className="text-[12.5px] max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                Simpan kalimat, doa, atau refleksi yang ingin kamu ingat.
              </p>
              <button
                type="button"
                onClick={() => onOpenEditor(null)}
                className="mt-2 px-5 h-10 rounded-full bg-gradient-blue-active text-white text-[12.5px] font-bold shadow-glow-blue border border-white/25 cursor-pointer hover:opacity-95 active:scale-95 transition-all"
              >
                Buat Catatan Pertama
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
          {displayedNotes.map((note) => (
            <GlassCard
              key={note.id}
              radius="22px"
              interactive={activeFilter !== 'trash'}
              onClick={() => {
                if (activeFilter === 'trash') return;
                onOpenEditor(note.id);
              }}
              className="flex flex-col justify-between p-4 text-left"
              style={{ minHeight: '142px' }}
            >
              <div>
                {note.title ? (
                  <h3
                    className="font-bold text-[13.5px] tracking-tight line-clamp-2 mb-1.5"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {note.title}
                  </h3>
                ) : null}
                <p
                  className="text-[12px] leading-relaxed whitespace-pre-line line-clamp-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {note.content}
                </p>
              </div>

              <div
                className="flex items-center justify-between pt-2.5 mt-3 border-t text-[10.5px]"
                style={{ borderColor: 'var(--divider-color)' }}
              >
                <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
                  {formatNoteDate(note.updatedAt)}
                </span>

                {activeFilter === 'trash' ? (
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={(e) => handleRestore(e, note.id)}
                      className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 transition-colors cursor-pointer"
                      title="Pulihkan catatan"
                      aria-label="Pulihkan catatan"
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteNote({ note, isPermanent: true });
                      }}
                      className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 transition-colors cursor-pointer"
                      title="Hapus permanen"
                      aria-label="Hapus permanen"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={(e) => handleCopyNoteText(e, note.content, note.id)}
                      className="p-1.5 rounded-lg transition-colors cursor-pointer"
                      style={{ color: copiedId === note.id ? 'rgb(16, 185, 129)' : 'var(--text-muted)' }}
                      title="Salin isi"
                      aria-label="Salin isi catatan"
                    >
                      {copiedId === note.id ? (
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Copy className="w-3.5 h-3.5" strokeWidth={2} />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleToggleFavorite(e, note.id)}
                      className="p-1.5 rounded-lg transition-colors cursor-pointer"
                      style={{ color: note.isFavorite ? '#F59E0B' : 'var(--text-muted)' }}
                      title={note.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'}
                      aria-label={note.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'}
                    >
                      <Star className={`w-3.5 h-3.5 ${note.isFavorite ? 'fill-current' : ''}`} strokeWidth={2} />
                    </button>
                  </div>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {confirmDeleteNote && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-black/45 backdrop-blur-xs">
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
                {confirmDeleteNote.isPermanent ? 'Hapus Permanen Catatan?' : 'Pindahkan ke Tong Sampah?'}
              </h3>
              <p className="text-[12.5px] mt-1.5 mb-5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {confirmDeleteNote.isPermanent
                  ? 'Catatan ini akan dihapus secara permanen dan tidak dapat dipulihkan kembali.'
                  : 'Catatan akan dipindahkan ke Tong Sampah dan dapat dipulihkan kapan saja.'}
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteNote(null)}
                  className="flex-1 h-11 rounded-full text-[12.5px] font-bold glass-subtle cursor-pointer active:scale-95 transition-all"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmDeleteNote.isPermanent) {
                      handlePermanentDelete(confirmDeleteNote.note);
                    } else {
                      handleSoftDelete(confirmDeleteNote.note);
                    }
                  }}
                  className="flex-1 h-11 rounded-full text-[12.5px] font-bold bg-rose-500 text-white hover:bg-rose-600 transition-all cursor-pointer active:scale-95"
                >
                  {confirmDeleteNote.isPermanent ? 'Hapus' : 'Pindahkan'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Empty Trash Confirmation Dialog */}
      <AnimatePresence>
        {showEmptyTrashConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-black/45 backdrop-blur-xs">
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
                Kosongkan Tong Sampah?
              </h3>
              <p className="text-[12.5px] mt-1.5 mb-5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Semua catatan di tong sampah ({trashNotes.length} catatan) akan dihapus secara permanen.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowEmptyTrashConfirm(false)}
                  className="flex-1 h-11 rounded-full text-[12.5px] font-bold glass-subtle cursor-pointer active:scale-95 transition-all"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleEmptyTrash}
                  className="flex-1 h-11 rounded-full text-[12.5px] font-bold bg-rose-500 text-white hover:bg-rose-600 transition-all cursor-pointer active:scale-95"
                >
                  Kosongkan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RuangPribadiView;

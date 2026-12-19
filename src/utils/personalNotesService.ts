import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../firebase';
import { PersonalNote, NoteColor } from '../types/personalNotes';
import { getClientToken } from './developerMessages';

const LOCAL_STORAGE_KEY = 'ruangDzikir_personalNotes_v1';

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

// Read notes from LocalStorage (Instant offline source of truth)
export function getLocalNotes(): PersonalNote[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch (err) {
    console.error('[PersonalNotes] Failed to parse local notes:', err);
    return [];
  }
}

// Save notes to LocalStorage
export function saveLocalNotes(notes: PersonalNote[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notes));
  } catch (err) {
    console.error('[PersonalNotes] Failed to save local notes:', err);
  }
}

// Fetch all notes for current user (merges cloud with local cache)
export async function fetchAllPersonalNotes(): Promise<PersonalNote[]> {
  const localNotes = getLocalNotes();
  const token = getClientToken();

  if (!db) {
    return localNotes;
  }

  const path = 'personal_notes';
  try {
    const q = query(collection(db, path), where('clientToken', '==', token));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty && localNotes.length > 0) {
      // Background push local notes to Firestore if not yet stored
      localNotes.forEach((note) => {
        setDoc(doc(db, path, note.id), note).catch(() => {});
      });
      return localNotes;
    }

    const remoteNotes: PersonalNote[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as PersonalNote;
      remoteNotes.push(data);
    });

    // Merge strategy: map by id, prefer newest updatedAt
    const noteMap = new Map<string, PersonalNote>();
    for (const note of localNotes) {
      noteMap.set(note.id, note);
    }
    for (const note of remoteNotes) {
      const existing = noteMap.get(note.id);
      if (!existing || new Date(note.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
        noteMap.set(note.id, note);
      }
    }

    const merged = Array.from(noteMap.values());
    saveLocalNotes(merged);
    return merged;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return localNotes;
  }
}

// Create or update a note
export async function savePersonalNote(params: {
  id?: string;
  title?: string;
  content: string;
  color: NoteColor;
  isFavorite?: boolean;
}): Promise<PersonalNote> {
  const token = getClientToken();
  const now = new Date().toISOString();
  const trimmedContent = (params.content || '').trim();
  const trimmedTitle = params.title?.trim() || '';

  if (!trimmedTitle && !trimmedContent) {
    throw new Error('Judul atau isi catatan wajib diisi.');
  }

  const localNotes = getLocalNotes();
  let updatedNote: PersonalNote;

  if (params.id) {
    // Edit existing note
    const existingIndex = localNotes.findIndex((n) => n.id === params.id);
    const existing = existingIndex >= 0 ? localNotes[existingIndex] : null;

    updatedNote = {
      id: params.id,
      clientToken: token,
      title: trimmedTitle,
      content: trimmedContent,
      color: params.color,
      isFavorite: params.isFavorite !== undefined ? params.isFavorite : (existing?.isFavorite ?? false),
      isDeleted: false,
      deletedAt: null,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };

    if (existingIndex >= 0) {
      localNotes[existingIndex] = updatedNote;
    } else {
      localNotes.unshift(updatedNote);
    }
  } else {
    // New note
    const id = 'note_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
    updatedNote = {
      id,
      clientToken: token,
      title: trimmedTitle,
      content: trimmedContent,
      color: params.color,
      isFavorite: params.isFavorite || false,
      isDeleted: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now
    };
    localNotes.unshift(updatedNote);
  }

  saveLocalNotes(localNotes);

  // Sync with Firestore
  if (db) {
    const path = `personal_notes/${updatedNote.id}`;
    try {
      await setDoc(doc(db, 'personal_notes', updatedNote.id), updatedNote);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  return updatedNote;
}

// Toggle Favorite status
export async function toggleFavoriteNote(noteId: string): Promise<PersonalNote | null> {
  const localNotes = getLocalNotes();
  const index = localNotes.findIndex((n) => n.id === noteId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const updatedNote = {
    ...localNotes[index],
    isFavorite: !localNotes[index].isFavorite,
    updatedAt: now
  };

  localNotes[index] = updatedNote;
  saveLocalNotes(localNotes);

  if (db) {
    const path = `personal_notes/${noteId}`;
    try {
      await setDoc(doc(db, 'personal_notes', noteId), updatedNote);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  return updatedNote;
}

// Soft Delete (move to Trash)
export async function softDeleteNote(noteId: string): Promise<PersonalNote | null> {
  const localNotes = getLocalNotes();
  const index = localNotes.findIndex((n) => n.id === noteId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const updatedNote = {
    ...localNotes[index],
    isDeleted: true,
    deletedAt: now,
    updatedAt: now
  };

  localNotes[index] = updatedNote;
  saveLocalNotes(localNotes);

  if (db) {
    const path = `personal_notes/${noteId}`;
    try {
      await setDoc(doc(db, 'personal_notes', noteId), updatedNote);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  return updatedNote;
}

// Restore from Trash
export async function restoreNote(noteId: string): Promise<PersonalNote | null> {
  const localNotes = getLocalNotes();
  const index = localNotes.findIndex((n) => n.id === noteId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const updatedNote = {
    ...localNotes[index],
    isDeleted: false,
    deletedAt: null,
    updatedAt: now
  };

  localNotes[index] = updatedNote;
  saveLocalNotes(localNotes);

  if (db) {
    const path = `personal_notes/${noteId}`;
    try {
      await setDoc(doc(db, 'personal_notes', noteId), updatedNote);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  return updatedNote;
}

// Permanently Delete single note from trash
export async function permanentlyDeleteNote(noteId: string): Promise<void> {
  const localNotes = getLocalNotes();
  const filtered = localNotes.filter((n) => n.id !== noteId);
  saveLocalNotes(filtered);

  if (db) {
    const path = `personal_notes/${noteId}`;
    try {
      await deleteDoc(doc(db, 'personal_notes', noteId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
}

// Permanently Delete all notes in trash
export async function emptyTrash(): Promise<void> {
  const localNotes = getLocalNotes();
  const trashed = localNotes.filter((n) => n.isDeleted);
  const activeOnly = localNotes.filter((n) => !n.isDeleted);
  saveLocalNotes(activeOnly);

  if (db) {
    for (const note of trashed) {
      const path = `personal_notes/${note.id}`;
      try {
        await deleteDoc(doc(db, 'personal_notes', note.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    }
  }
}

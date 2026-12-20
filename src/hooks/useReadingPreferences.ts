import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';

export type CanonicalFontSize = 'small' | 'normal' | 'large';
export type LegacyFontSize = CanonicalFontSize | 'besar';
export type LegacyReadingMode = 'lengkap' | 'arab' | 'latin' | 'arti';

export function normalizeFontSize(value: string | null | undefined): CanonicalFontSize {
  if (value === 'besar' || value === 'large') return 'large';
  if (value === 'small') return 'small';
  return 'normal';
}

function readLegacyBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) === true;
  } catch {
    return fallback;
  }
}

export function useReadingPreferences() {
  const [rawFontSize, setRawFontSize] = useLocalStorage<LegacyFontSize>('ruangDzikir_fontSize', 'normal');
  const [rawReadingMode, setRawReadingMode] = useLocalStorage<LegacyReadingMode>('ruangDzikir_readingMode', 'lengkap');

  const initialShowLatin = useMemo(() => {
    if (typeof window !== 'undefined' && window.localStorage.getItem('ruangDzikir_showLatin') !== null) {
      return readLegacyBoolean('ruangDzikir_showLatin', true);
    }
    return rawReadingMode === 'lengkap' || rawReadingMode === 'latin';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initialShowTranslation = useMemo(() => {
    if (typeof window !== 'undefined' && window.localStorage.getItem('ruangDzikir_showTranslation') !== null) {
      return readLegacyBoolean('ruangDzikir_showTranslation', true);
    }
    return rawReadingMode === 'lengkap' || rawReadingMode === 'arti';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [showLatin, setShowLatinState] = useLocalStorage<boolean>('ruangDzikir_showLatin', initialShowLatin);
  const [showTranslation, setShowTranslationState] = useLocalStorage<boolean>(
    'ruangDzikir_showTranslation',
    initialShowTranslation
  );

  const fontSize: CanonicalFontSize = normalizeFontSize(rawFontSize);

  const setFontSize = useCallback(
    (next: LegacyFontSize) => {
      setRawFontSize(normalizeFontSize(next));
    },
    [setRawFontSize]
  );

  const syncLegacyMode = useCallback(
    (nextLatin: boolean, nextTranslation: boolean) => {
      if (!nextLatin && !nextTranslation) {
        setRawReadingMode('arab');
      } else {
        setRawReadingMode('lengkap');
      }
    },
    [setRawReadingMode]
  );

  const setShowLatin = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(showLatin) : next;
      setShowLatinState(resolved);
      syncLegacyMode(resolved, showTranslation);
    },
    [setShowLatinState, showLatin, showTranslation, syncLegacyMode]
  );

  const setShowTranslation = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(showTranslation) : next;
      setShowTranslationState(resolved);
      syncLegacyMode(showLatin, resolved);
    },
    [setShowTranslationState, showLatin, showTranslation, syncLegacyMode]
  );

  const setReadingModePreset = useCallback(
    (mode: 'arab' | 'lengkap') => {
      if (mode === 'arab') {
        setShowLatinState(false);
        setShowTranslationState(false);
        setRawReadingMode('arab');
      } else {
        setShowLatinState(true);
        setShowTranslationState(true);
        setRawReadingMode('lengkap');
      }
    },
    [setRawReadingMode, setShowLatinState, setShowTranslationState]
  );

  const readingModePreset: 'arab' | 'lengkap' = !showLatin && !showTranslation ? 'arab' : 'lengkap';

  return {
    fontSize,
    setFontSize,
    showLatin,
    setShowLatin,
    toggleLatin: () => setShowLatin((prev) => !prev),
    showTranslation,
    setShowTranslation,
    toggleTranslation: () => setShowTranslation((prev) => !prev),
    readingModePreset,
    setReadingModePreset,
  };
}

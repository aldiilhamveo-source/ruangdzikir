import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ListChecks } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useReadingPreferences, CanonicalFontSize } from '../hooks/useReadingPreferences';
import { useUserHabits } from '../hooks/useUserHabits';
import HabitChecklist from './HabitChecklist';
import HomeScreenTutorial from './HomeScreenTutorial';
import { isIOSDevice, getAvailableFeedbackModes, normalizeFeedbackMode } from '../utils/feedback';
import { fetchCityName, LocationCoords } from '../utils/prayer';
import { APP_VERSION } from '../config/appConfig';
import AppDetailHeader from './AppDetailHeader';
import { GlassIconBadge, GlassSegmentedControl, GlassToggle } from './ui/GlassUI';

export default function ProfilView({
  userName,
  setUserName,
  themeColor,
  setThemeColor,
  themeMode: propThemeMode,
  setThemeMode: propSetThemeMode,
  navigateTo,
  onBack,
  nightReminderEnabled: propNightReminderEnabled,
  setNightReminderEnabled: propSetNightReminderEnabled,
  rizqReminderEnabled: propRizqReminderEnabled,
  setRizqReminderEnabled: propSetRizqReminderEnabled,
}: {
  userName: string;
  setUserName: (name: string) => void;
  themeColor: 'blue' | 'pink';
  setThemeColor: (color: 'blue' | 'pink') => void;
  themeMode?: 'light' | 'dark' | 'auto';
  setThemeMode?: (mode: 'light' | 'dark' | 'auto') => void;
  navigateTo?: (tab: string, category?: string | null) => void;
  onBack?: () => void;
  nightReminderEnabled?: boolean;
  setNightReminderEnabled?: (enabled: boolean | ((prev: boolean) => boolean)) => void;
  rizqReminderEnabled?: boolean;
  setRizqReminderEnabled?: (enabled: boolean | ((prev: boolean) => boolean)) => void;
}) {
  const {
    fontSize,
    setFontSize,
    readingModePreset: readingMode,
    setReadingModePreset: setReadingMode,
  } = useReadingPreferences();
  const { selectedHabits, toggleHabit } = useUserHabits();
  const [feedbackTasbih, setFeedbackTasbih] = useLocalStorage<string>(
    'ruangDzikir_feedbackTasbih',
    'suara'
  );
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useLocalStorage<boolean>(
    'ruangDzikir_soundEffectsEnabled',
    true
  );
  const [localNightReminderEnabled, setLocalNightReminderEnabled] = useLocalStorage<boolean>(
    'ruangDzikir_nightReminderEnabled',
    true
  );
  const [localRizqReminderEnabled, setLocalRizqReminderEnabled] = useLocalStorage<boolean>(
    'ruangDzikir_rizqReminderEnabled',
    true
  );
  const [localThemeMode, setLocalThemeMode] = useLocalStorage<'light' | 'dark' | 'auto'>(
    'ruangDzikir_themeMode',
    'auto'
  );

  const themeMode = propThemeMode !== undefined ? propThemeMode : localThemeMode;
  const setThemeMode = (mode: 'light' | 'dark' | 'auto') => {
    if (propSetThemeMode) {
      propSetThemeMode(mode);
    }
    setLocalThemeMode(mode);
  };

  const nightReminderEnabled =
    propNightReminderEnabled !== undefined ? propNightReminderEnabled : localNightReminderEnabled;
  const rizqReminderEnabled =
    propRizqReminderEnabled !== undefined ? propRizqReminderEnabled : localRizqReminderEnabled;

  const handleToggleNightReminder = () => {
    const nextVal = !nightReminderEnabled;
    if (propSetNightReminderEnabled) {
      propSetNightReminderEnabled(nextVal);
    }
    setLocalNightReminderEnabled(nextVal);
  };

  const handleToggleRizqReminder = () => {
    const nextVal = !rizqReminderEnabled;
    if (propSetRizqReminderEnabled) {
      propSetRizqReminderEnabled(nextVal);
    }
    setLocalRizqReminderEnabled(nextVal);
  };

  const [customDoa] = useLocalStorage<{
    title: string;
    arabic: string;
    latin: string;
    translation: string;
    showAfterDzikir: boolean;
  } | null>('ruangDzikir_customDoa', null);

  useEffect(() => {
    const normalized = normalizeFeedbackMode(feedbackTasbih);
    if (normalized !== feedbackTasbih) {
      setFeedbackTasbih(normalized);
    }
  }, [feedbackTasbih, setFeedbackTasbih]);

  const availableModes = getAvailableFeedbackModes();
  const feedbackOptions = [
    { value: 'senyap', label: 'Senyap' },
    { value: 'getar', label: 'Getar' },
    { value: 'suara', label: 'Suara' },
    { value: 'gabungan', label: 'Getar + Suara' },
  ].filter((opt) => availableModes.includes(opt.value));

  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userName);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true;

  const [hiddenThisSession, setHiddenThisSession] = useState(() => {
    return sessionStorage.getItem('hideHomeScreenCardThisSession') === 'true';
  });

  const [userCoords, setUserCoords] = useLocalStorage<LocationCoords | null>(
    'ruangDzikir_userLocationCoords',
    null
  );
  const [, setLocationStatus] = useLocalStorage<'allowed' | 'declined' | 'pending' | 'later'>(
    'ruangDzikir_userLocationStatus',
    'pending'
  );
  const [updatingLocation, setUpdatingLocation] = useState(false);
  const [locationErr, setLocationErr] = useState<string | null>(null);

  const handleUpdateLocation = async () => {
    if (!navigator.geolocation) {
      setLocationErr('Geolocation tidak didukung');
      return;
    }

    setUpdatingLocation(true);
    setLocationErr(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        let city = 'Lokasi aktif';
        try {
          city = await fetchCityName(lat, lng);
        } catch (e) {
          console.warn('Geocoding failed in ProfilView:', e);
        }

        const coordsObj: LocationCoords = {
          lat,
          lng,
          city,
          updatedAt: Date.now(),
        };

        setUserCoords(coordsObj);
        setLocationStatus('allowed');
        setUpdatingLocation(false);
      },
      (error) => {
        console.warn('ProfilView location error:', error);
        setLocationStatus('declined');
        setUpdatingLocation(false);
        setLocationErr('Akses lokasi ditolak');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleCloseGuide = () => {
    sessionStorage.setItem('hideHomeScreenCardThisSession', 'true');
    setHiddenThisSession(true);
  };

  const handleAlreadyInstalled = () => {
    if (isStandalone) {
      sessionStorage.setItem('hideHomeScreenCardThisSession', 'true');
      setHiddenThisSession(true);
    } else {
      setStatusMessage(
        'Buka Ruang Dzikir dari ikon di layar utama agar tutorial ini hilang otomatis.'
      );
      setTimeout(() => setStatusMessage(null), 6000);
    }
  };

  const handleShareApp = async () => {
    const shareData = {
      title: 'Ruang Dzikir',
      text: 'Aku lagi pakai Ruang Dzikir untuk membaca dzikir dan doa harian dengan lebih mudah. Coba juga ya:',
      url: 'https://ruangdzikir.vercel.app',
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.warn('Share cancelled or failed', err);
      }
    } else {
      try {
        const fullShareText =
          'Aku lagi pakai Ruang Dzikir untuk membaca dzikir dan doa harian dengan lebih mudah. Coba juga ya:\n\nhttps://ruangdzikir.vercel.app';
        await navigator.clipboard.writeText(fullShareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (e) {
        console.warn('Clipboard copy failed', e);
      }
    }
  };

  const saveName = () => {
    if (tempName.trim()) {
      setUserName(tempName.trim());
    }
    setIsEditingName(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="flex flex-col relative w-full min-h-full"
    >
      {onBack ? (
        <AppDetailHeader title="Profil" subtitle="Pengaturan & Akun" onBack={onBack} />
      ) : (
        <div
          className="w-full max-w-3xl mx-auto px-5 md:px-8 pb-1 text-left"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 22px)' }}
        >
          <h1
            className="text-[24px] font-extrabold tracking-tight leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Profil
          </h1>
          <p
            className="text-[12.5px] font-medium mt-0.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            Pengaturan &amp; Akun
          </p>
        </div>
      )}
      <div
        className={`flex flex-col relative px-5 md:px-8 gap-5 overflow-x-hidden w-full max-w-3xl mx-auto ${onBack ? 'pt-3' : 'pt-4'}`}
        style={{ paddingBottom: 'calc(120px + env(safe-area-inset-bottom, 0px))' }}
      >
      {/* Install / Add to Home Screen Guide */}
      {!isStandalone && !hiddenThisSession && (
        <div className="relative overflow-hidden rounded-[24px] p-5 glass-card">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <GlassIconBadge size="sm">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <h4
                  className="font-extrabold text-[11px] leading-tight tracking-wide uppercase"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Tambah ke Layar Utama
                </h4>
                <p className="text-[10.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Akses instan, ringan & setara aplikasi asli
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseGuide}
              className="p-1.5 rounded-full glass-subtle cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Tutup panduan"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <HomeScreenTutorial showConfirmButtonOnly={true} hideHeader={true} />

          <div
            className="mt-4 pt-3.5 border-t flex flex-col gap-2.5"
            style={{ borderColor: 'var(--divider-color)' }}
          >
            <button
              type="button"
              onClick={handleAlreadyInstalled}
              className="w-full bg-gradient-blue-active text-white font-extrabold py-3 px-4 rounded-xl text-xs uppercase active:scale-[0.98] transition-transform cursor-pointer shadow-glow-blue"
            >
              Saya sudah menambahkan
            </button>

            {statusMessage && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-subtle p-3 rounded-xl text-[11px] font-semibold leading-relaxed text-center mt-1"
                style={{ color: 'var(--text-accent)' }}
              >
                {statusMessage}
              </motion.div>
            )}
          </div>
        </div>
      )}

      {/* Header Profil Card */}
      <div className="relative overflow-hidden rounded-[26px] p-5 glass-panel">
        <div
          aria-hidden="true"
          className="absolute -top-14 -right-14 w-44 h-44 rounded-full pointer-events-none opacity-75"
          style={{ background: 'radial-gradient(circle, var(--primary-soft) 0%, transparent 72%)' }}
        />

        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 rounded-full flex items-center justify-center font-extrabold text-xl text-white bg-gradient-blue-active shrink-0 shadow-glow-blue border border-white/30">
            {(userName || 'Pengguna').charAt(0).toUpperCase()}
          </div>

          <div className="flex flex-col flex-1 min-w-0 justify-center">
            {isEditingName ? (
              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  className="glass-search rounded-xl px-3 py-1.5 outline-none w-full text-sm font-bold"
                  style={{ color: 'var(--text-primary)' }}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveName();
                  }}
                />
                <button
                  type="button"
                  onClick={saveName}
                  className="text-white bg-gradient-blue-active rounded-xl p-2 shadow-glow-blue shrink-0 active:scale-95 transition-transform cursor-pointer"
                  aria-label="Simpan nama"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </button>
              </div>
            ) : (
              <div
                className="flex items-center gap-2 cursor-pointer max-w-full"
                onClick={() => {
                  setTempName(userName || 'Pengguna');
                  setIsEditingName(true);
                }}
              >
                <h2
                  className="text-lg font-extrabold tracking-tight truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {userName || 'Pengguna'}
                </h2>
                <button
                  type="button"
                  className="p-1.5 rounded-lg glass-subtle shrink-0"
                  style={{ color: 'var(--text-accent)' }}
                  aria-label="Ubah nama"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                    />
                  </svg>
                </button>
              </div>
            )}

            <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--text-secondary)' }}>
              Atur preferensi bacaan dan pengalaman dzikirmu
            </p>
          </div>
        </div>
      </div>

      {/* Akses Cepat Pribadi & Jadwal */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigateTo?.('ruang-pribadi')}
          className="p-4 rounded-[22px] glass-card flex flex-col gap-2.5 text-left cursor-pointer active:scale-95 transition-transform"
        >
          <GlassIconBadge size="sm">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
              />
            </svg>
          </GlassIconBadge>
          <div>
            <div className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
              Catatan Pribadi
            </div>
            <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Refleksi & kutipan
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo?.('kiblat')}
          className="p-4 rounded-[22px] glass-card flex flex-col gap-2.5 text-left cursor-pointer active:scale-95 transition-transform"
        >
          <GlassIconBadge size="sm">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
            </svg>
          </GlassIconBadge>
          <div>
            <div className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
              Arah Kiblat
            </div>
            <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Kompas Ka&apos;bah presisi
            </div>
          </div>
        </button>
      </div>

      {/* Section Doa Pribadi */}
      <div className="flex flex-col gap-3">
        <h3 className="font-bold text-sm px-1 text-left" style={{ color: 'var(--text-primary)' }}>
          Doa Pribadi (Custom)
        </h3>

        <div className="relative overflow-hidden rounded-[24px] p-5 select-none text-left glass-card">
          <div className="relative z-10 flex items-center gap-3.5">
            <GlassIconBadge size="lg">
              <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12h-15A2.25 2.25 0 0 1 3 18.75V9.75h18v9a2.25 2.25 0 0 1-2.25 2.25Z"
                />
              </svg>
            </GlassIconBadge>

            <div className="flex flex-col flex-1 min-w-0 text-left">
              <h4
                className="font-extrabold text-[13.5px] truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {customDoa && customDoa.title.trim() !== '' ? customDoa.title : 'Belum Membuat Doa'}
              </h4>
              <p className="text-[10.5px] mt-0.5 font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
                {customDoa && customDoa.title.trim() !== ''
                  ? 'Simpan doa pribadi untuk dibaca setelah sholat.'
                  : 'Tulis doa pribadi yang ingin kamu baca setelah dzikir.'}
              </p>
            </div>

            <div className="flex gap-1.5 shrink-0">
              {customDoa && customDoa.title.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => navigateTo?.('baca-custom-doa')}
                  className="font-extrabold text-[10px] py-1.5 px-3 rounded-full cursor-pointer text-white uppercase shrink-0 bg-gradient-blue-active shadow-glow-blue"
                >
                  Baca
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo?.('custom-doa')}
                className="font-extrabold text-[10px] py-1.5 px-3 rounded-full glass-subtle cursor-pointer shrink-0"
                style={{ color: 'var(--text-accent)' }}
              >
                Atur
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Section: Pengingat Harian */}
      <div className="flex flex-col gap-3">
        <h3 className="font-bold text-sm px-1 text-left" style={{ color: 'var(--text-primary)' }}>
          Pengingat Harian
        </h3>

        <div className="rounded-[24px] p-5 text-left flex items-center justify-between gap-3.5 select-none glass-card">
          <div className="flex items-center gap-3.5 flex-1 min-w-0">
            <GlassIconBadge size="lg">
              <svg className="w-5.5 h-5.5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                />
              </svg>
            </GlassIconBadge>

            <div className="flex flex-col flex-1 min-w-0 text-left">
              <h4 className="font-extrabold text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
                Matikan Pop Up Pengingat Malam
              </h4>
              <p className="text-[10.5px] mt-0.5 font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
                Matikan pop up pengingat dua ayat terakhir Al-Baqarah yang muncul pada pukul 21.00.
              </p>
            </div>
          </div>

          <GlassToggle
            checked={nightReminderEnabled}
            onChange={handleToggleNightReminder}
            ariaLabel="Toggle Pengingat Malam"
          />
        </div>

        <div className="rounded-[24px] p-5 text-left flex items-center justify-between gap-3.5 select-none glass-card">
          <div className="flex items-center gap-3.5 flex-1 min-w-0">
            <GlassIconBadge size="lg">
              <svg className="w-5.5 h-5.5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </GlassIconBadge>

            <div className="flex flex-col flex-1 min-w-0 text-left">
              <h4 className="font-extrabold text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
                Matikan Pop Up Doa Rezeki
              </h4>
              <p className="text-[10.5px] mt-0.5 font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
                Matikan pop up doa rezeki "Inna Fatahna" yang muncul sebagai pengingat harian.
              </p>
            </div>
          </div>

          <GlassToggle
            checked={rizqReminderEnabled}
            onChange={handleToggleRizqReminder}
            ariaLabel="Toggle Doa Rezeki"
          />
        </div>
      </div>

      {/* Settings Area */}
      <div className="flex flex-col gap-3">
        <h3 className="font-bold text-sm px-1 text-left" style={{ color: 'var(--text-primary)' }}>
          Pengaturan Aplikasi
        </h3>

        <div className="rounded-[24px] overflow-hidden flex flex-col glass-card">
          {/* Row 0: Kebiasaan Saya */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm" accent={selectedHabits.length > 0}>
                <ListChecks className="w-5 h-5" strokeWidth={1.9} />
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Kebiasaan Saya
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {selectedHabits.length > 0
                    ? `${selectedHabits.length} aktif · Tampilan beranda menyesuaikan pilihanmu`
                    : 'Centang kebiasaanmu agar beranda menyesuaikan'}
                </span>
              </div>
            </div>

            <HabitChecklist selectedHabits={selectedHabits} onToggle={toggleHabit} compact />
          </div>

          {/* Row 1: Ukuran Teks Arab */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Ukuran Teks Arab
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Atur ukuran tampilan aksara Arab agar nyaman dibaca
                </span>
              </div>
            </div>

            <GlassSegmentedControl
              layoutId="activePill_fontSize"
              value={fontSize}
              onChange={(val) => setFontSize(val as CanonicalFontSize)}
              options={[
                { value: 'small', label: 'Kecil' },
                { value: 'normal', label: 'Normal' },
                { value: 'large', label: 'Besar' },
              ]}
            />
          </div>

          {/* Row 2: Mode Bacaan */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Mode Bacaan
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Pilih tampilan konten lengkap atau aksara Arab saja
                </span>
              </div>
            </div>

            <GlassSegmentedControl
              layoutId="activePill_readingMode"
              value={readingMode}
              onChange={(val) => setReadingMode(val as 'arab' | 'lengkap')}
              options={[
                { value: 'arab', label: 'Hanya Arab' },
                { value: 'lengkap', label: 'Tampilkan Semua' },
              ]}
            />
          </div>

          {/* Row 3: Feedback Tasbih */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                  />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Feedback Tasbih
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {isIOSDevice()
                    ? 'iPhone mendukung suara lembut. Getar web tidak tersedia.'
                    : 'Atur suara dan getar saat tap tasbih.'}
                </span>
              </div>
            </div>

            <GlassSegmentedControl
              layoutId="activePill_feedbackTasbih"
              value={feedbackTasbih}
              onChange={setFeedbackTasbih}
              options={feedbackOptions}
            />
          </div>

          {/* Row 4: Efek Suara */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15.536 8.464a5 5 0 010 7.072M12 6v12m0-12L7.586 9.414H4a1 1 0 00-1 1v3.172a1 1 0 001 1h3.586L12 18m0-12l5.657-3.657A1 1 0 0119 3.2v17.6a1 1 0 01-1.343.857L12 18"
                  />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Efek Suara
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Putar suara halus saat interaksi aplikasi
                </span>
              </div>
            </div>

            <GlassSegmentedControl
              layoutId="activePill_soundEffects"
              value={soundEffectsEnabled ? 'on' : 'off'}
              onChange={(val) => setSoundEffectsEnabled(val === 'on')}
              options={[
                { value: 'on', label: 'ON' },
                { value: 'off', label: 'OFF' },
              ]}
            />
          </div>

          {/* Row 5: Mode Tampilan */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Mode Tampilan
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Pilih mode Light Time, Dark Time, atau Auto
                </span>
              </div>
            </div>

            <GlassSegmentedControl
              layoutId="activePill_themeMode"
              value={themeMode}
              onChange={setThemeMode}
              options={[
                { value: 'light', label: 'Light Time' },
                { value: 'dark', label: 'Dark Time' },
                { value: 'auto', label: 'Auto' },
              ]}
            />

            <div className="flex items-start gap-2 glass-subtle p-3 rounded-xl text-left">
              <svg
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                style={{ color: 'var(--text-accent)' }}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-[10px] font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {themeMode === 'auto' &&
                  'Mode Auto: Mengikuti mode sistem perangkat secara realtime (tanpa bergantung jam).'}
                {themeMode === 'light' && 'Mode Light Time: Aplikasi selalu menggunakan mode Terang.'}
                {themeMode === 'dark' && 'Mode Dark Time: Aplikasi selalu menggunakan mode Gelap.'}
              </p>
            </div>
          </div>

          {/* Row 6: Tema Warna */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.2"
                    d="M7 21a4 4 0 0 1-4-4V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v12a4 4 0 0 1-4 4zm0 0h12a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-3M11 7.343l1.657-1.657a2 2 0 0 1 2.828 0l2.829 2.829a2 2 0 0 1 0 2.828l-8.486 8.485M7 17h.01"
                  />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Tema Warna
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Pilih warna utama visual aplikasi Ruang Dzikir
                </span>
              </div>
            </div>

            <GlassSegmentedControl
              layoutId="activePill_themeColor"
              value={themeColor}
              onChange={setThemeColor}
              options={[
                { value: 'blue', label: 'Biru' },
                { value: 'pink', label: 'Pink' },
              ]}
            />

            <div className="flex items-start gap-2 glass-subtle p-3 rounded-xl text-left">
              <svg
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                style={{ color: 'var(--text-accent)' }}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-[10px] font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Jika ikon layar utama belum berubah setelah mengganti tema, hapus ikon lama lalu tambahkan ulang aplikasi ke layar utama.
              </p>
            </div>
          </div>

          {/* Row 7: Lokasi Jadwal Sholat */}
          <div className="p-4.5 flex flex-col gap-3.5 border-b" style={{ borderColor: 'var(--divider-color)' }}>
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Lokasi Jadwal Sholat
                </span>
                <span className="text-[10.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Perbarui lokasi agar waktu sholat harian akurat
                </span>
              </div>
            </div>

            <div className="glass-subtle rounded-2xl p-3.5 flex flex-col gap-2.5 text-left">
              <div className="flex items-center justify-between gap-3.5">
                <div className="flex flex-col min-w-0 flex-1">
                  {userCoords ? (
                    <>
                      <span
                        className="text-xs font-extrabold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {userCoords.city || 'Lokasi Aktif'}
                      </span>
                      <span
                        className="text-[10px] font-mono mt-1 font-semibold leading-none"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {userCoords.lat.toFixed(4)}, {userCoords.lng.toFixed(4)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                        DKI Jakarta (Default)
                      </span>
                      <span className="text-[10px] font-semibold mt-1 leading-none" style={{ color: 'var(--text-muted)' }}>
                        Gunakan GPS untuk akurasi wilayahmu
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleUpdateLocation}
                  disabled={updatingLocation}
                  className="text-[11px] font-extrabold px-3.5 py-2 rounded-xl active:scale-95 text-white flex items-center gap-1.5 shrink-0 bg-gradient-blue-active shadow-glow-blue cursor-pointer"
                >
                  {updatingLocation ? 'Memuat...' : 'Perbarui'}
                </button>
              </div>

              {locationErr && (
                <div
                  className="flex items-center gap-1.5 text-[10px] text-rose-500 font-bold mt-1 pt-2 border-t"
                  style={{ borderColor: 'var(--divider-color)' }}
                >
                  <span>{locationErr}</span>
                </div>
              )}
            </div>
          </div>

          {/* Row 8: Versi Aplikasi */}
          <button
            type="button"
            onClick={() => navigateTo && navigateTo('riwayat-pembaruan')}
            className="p-4.5 flex items-center justify-between gap-3 text-left w-full cursor-pointer select-none"
          >
            <div className="flex items-center gap-3 min-w-0">
              <GlassIconBadge size="sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              </GlassIconBadge>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    Versi Aplikasi · v{APP_VERSION}
                  </span>
                </div>
                <span className="text-[10.5px] font-bold leading-snug" style={{ color: 'var(--text-accent)' }}>
                  Riwayat Pembaruan
                </span>
              </div>
            </div>

            <div className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0" style={{ color: 'var(--text-secondary)' }}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        </div>
      </div>

      {/* Menu Card: Doa Favorit */}
      <div
        className="rounded-[24px] p-5 cursor-pointer active:scale-[0.985] transition-transform select-none text-left glass-card"
        onClick={() => navigateTo && navigateTo('favorit')}
      >
        <div className="flex items-center gap-4">
          <GlassIconBadge size="lg">
            <svg
              className="w-5.5 h-5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
            >
              <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </GlassIconBadge>
          <div className="flex flex-col flex-1 min-w-0">
            <h4 className="font-bold text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
              Doa Favorit
            </h4>
            <p className="text-[10.5px] mt-0.5 font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
              Buka kumpulan doa & dzikir yang telah Anda simpan.
            </p>
          </div>
          <div className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0" style={{ color: 'var(--text-accent)' }}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Menu Card: Beri Pesan pada Developer */}
      <div
        className="rounded-[24px] p-5 cursor-pointer active:scale-[0.985] transition-transform select-none text-left glass-card"
        onClick={() => navigateTo && navigateTo('pesan-developer')}
      >
        <div className="flex items-center gap-4">
          <GlassIconBadge size="lg">
            <svg
              className="w-5.5 h-5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              <path d="M8 9h8" />
              <path d="M8 13h5" />
            </svg>
          </GlassIconBadge>
          <div className="flex flex-col flex-1 min-w-0">
            <h4 className="font-bold text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
              Beri Pesan pada Developer
            </h4>
            <p className="text-[10.5px] mt-0.5 font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
              Kirim saran, kritik, atau pesan untuk pengembangan Ruang Dzikir.
            </p>
          </div>
          <div className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0" style={{ color: 'var(--text-accent)' }}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Share Card */}
      <div
        className="relative overflow-hidden rounded-[24px] p-5 cursor-pointer active:scale-[0.985] transition-transform select-none text-left glass-card"
        onClick={handleShareApp}
      >
        <div className="flex items-center gap-4">
          <GlassIconBadge size="lg">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
            >
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
          </GlassIconBadge>
          <div className="flex flex-col flex-1 min-w-0">
            <h4 className="font-bold text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
              Bagikan Ruang Dzikir
            </h4>
            <p className="text-[10.5px] mt-0.5 font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
              Bantu teman dan keluarga mengakses ibadah dzikir harian dengan mudah
            </p>
          </div>
          <div className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0" style={{ color: 'var(--text-accent)' }}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>

        <AnimatePresence>
          {copied && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15, ease: 'linear' }}
              className="absolute inset-0 glass-panel flex items-center justify-center rounded-[24px]"
            >
              <div
                className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider"
                style={{ color: 'var(--text-accent)' }}
              >
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Tautan Berhasil Disalin!
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="text-center pb-12 pt-4 flex flex-col gap-0.5 items-center">
        <span
          className="text-[11px] font-extrabold tracking-[0.23em] uppercase"
          style={{ color: 'var(--text-secondary)' }}
        >
          RUANG DZIKIR
        </span>
        <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
          Aldi Ilham &copy; 2026 · v{APP_VERSION}
        </span>
      </div>
      </div>
    </motion.div>
  );
}

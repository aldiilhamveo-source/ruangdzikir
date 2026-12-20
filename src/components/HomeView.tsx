import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Share,
  ClipboardCheck,
  MoonStar,
  Sun,
  Sunset,
  HandHeart,
  BookOpen,
  BookMarked,
  ListChecks,
  PenLine,
  Coins,
  Heart,
  MessageCircle,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  Compass,
  Globe,
  User,
  Plus,
  Droplets,
  ScrollText,
  Sunrise,
  RotateCcw,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useUserHabits } from '../hooks/useUserHabits';
import { ActiveUsersBadge } from './ActiveUsersBadge';
import PrayerScheduleWidget from './PrayerScheduleWidget';
import { SkyAtmosphere } from './SkyAtmosphere';
import KebiasaanmuCard from './KebiasaanmuCard';
import { RuangHatiHomeCard } from './ruangHati/RuangHatiHomeCard';
import { GlassIconBadge } from './ui/GlassUI';
import { RubElHizbIcon, TasbihBeadsIcon, getTimeOfDay } from './ui/IslamicAtmosphereArtwork';
import { allDoaData } from '../data/doaData';
import { afterPrayerGuide } from '../data/afterPrayerData';
import { AnimatedFirework } from './AnimatedFirework';
import {
  calculatePrayerTimes,
  getFallbackPrayerTimes,
  fetchCityName,
  LocationCoords,
} from '../utils/prayer';
import {
  DEFAULT_HOME_WIDGET_LAYOUT,
  DEFAULT_WIDGET_ID_SET,
  HOME_WIDGET_CATALOG,
  HomeWidgetId,
  HomeWidgetLayout,
  SavedRemovedWidget,
  WidgetZone,
  addWidgetToLayout,
  findWidgetPosition,
  getActiveWidgetIds,
  getWidgetMeta,
  isHajatWidgetId,
  moveWidgetToTarget,
  removeWidgetFromLayout,
  replaceOrSwapWidgetInLayout,
  sanitizeWidgetLayout,
} from './home/homeWidgetConfig';
import { EditableWidgetSlot } from './home/EditableWidgetSlot';
import { HomeEditFloatingHeader, HomeWidgetPickerModal } from './home/HomeWidgetModals';
import { useWidgetDragReorder } from './home/useWidgetDragReorder';

const getContainerVariants = (prefersReducedMotion: boolean) => ({
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: prefersReducedMotion ? 0 : 0.03,
      delayChildren: 0.02,
    },
  },
});

const getCardVariants = (prefersReducedMotion: boolean) => ({
  hidden: {
    opacity: 0,
    y: prefersReducedMotion ? 0 : 8,
  },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'tween',
      ease: 'linear',
      duration: prefersReducedMotion ? 0 : 0.18,
    },
  },
});

export default function HomeView({
  navigateTo,
  openDoaDetail,
  userName,
  themeColor = 'blue',
}: {
  navigateTo: (tab: string, hajatCat?: string | null) => void;
  openDoaDetail: (id: string) => void;
  userName: string;
  themeColor?: 'blue' | 'pink';
}) {
  const isPink = themeColor === 'pink';
  const [themeMode] = useLocalStorage<'light' | 'dark' | 'auto'>('ruangDzikir_themeMode', 'auto');
  const isDarkMode =
    themeMode === 'dark' ||
    (themeMode === 'auto' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [lastYasinVerse] = useLocalStorage<number | null>('ruangDzikir_yasin_lastRead', null);
  const { selectedHabits, checkedToday, toggleHabitCheck } = useUserHabits();

  const [userCoords, setUserCoords] = useLocalStorage<LocationCoords | null>(
    'ruangDzikir_userLocationCoords',
    null
  );
  const [locationStatus, setLocationStatus] = useLocalStorage<
    'allowed' | 'declined' | 'pending' | 'later'
  >('ruangDzikir_userLocationStatus', 'pending');
  const [nowTime, setNowTime] = useState<Date>(new Date());
  const [requestingLocation, setRequestingLocation] = useState(false);
  const [showHeaderActions, setShowHeaderActions] = useState(true);
  const [headerActionTick, setHeaderActionTick] = useState(0);

  // Custom Widget Edit Mode state (persisted locally)
  const [rawWidgetLayout, setRawWidgetLayout] = useLocalStorage<HomeWidgetLayout>(
    'ruangDzikir_homeWidgets_v1',
    DEFAULT_HOME_WIDGET_LAYOUT
  );
  const [savedRemovedWidgets, setSavedRemovedWidgets] = useLocalStorage<SavedRemovedWidget[]>(
    'ruangDzikir_savedWidgets_v1',
    []
  );
  const widgetLayout = sanitizeWidgetLayout(rawWidgetLayout);
  const [isEditMode, setIsEditMode] = useState(false);
  const [pickerMode, setPickerMode] = useState<'replace' | 'add' | null>(null);
  const [replacingWidgetId, setReplacingWidgetId] = useState<HomeWidgetId | null>(null);
  const [justResetLayout, setJustResetLayout] = useState(false);
  const [recentlyAddedWidgetId, setRecentlyAddedWidgetId] = useState<HomeWidgetId | null>(null);

  const handleMoveWidgetToTarget = (sourceId: HomeWidgetId, targetId: HomeWidgetId) => {
    setRawWidgetLayout((prev) => moveWidgetToTarget(sanitizeWidgetLayout(prev), sourceId, targetId));
  };

  const { activeDrag, overlayRef, startDrag, captureLayoutPositions } = useWidgetDragReorder(
    isEditMode,
    widgetLayout,
    handleMoveWidgetToTarget
  );

  const handleEnterEditMode = () => {
    setIsEditMode(true);
  };

  const handleExitEditMode = () => {
    setIsEditMode(false);
    setPickerMode(null);
    setReplacingWidgetId(null);
  };

  const handleRemoveWidget = (id: HomeWidgetId) => {
    const prevPos = findWidgetPosition(widgetLayout, id);
    if (prevPos) {
      setSavedRemovedWidgets([
        { id, zone: prevPos.zone, index: prevPos.index },
        ...savedRemovedWidgets.filter((item) => item.id !== id),
      ]);
    }
    captureLayoutPositions();
    setRawWidgetLayout(removeWidgetFromLayout(widgetLayout, id));
  };

  const handleRequestReplaceWidget = (id: HomeWidgetId) => {
    setReplacingWidgetId(id);
    setPickerMode('replace');
  };

  const handleOpenAddWidget = () => {
    setReplacingWidgetId(null);
    setPickerMode('add');
  };

  const handleSelectPickerWidget = (chosenId: HomeWidgetId) => {
    captureLayoutPositions();
    const activeSet = new Set(getActiveWidgetIds(widgetLayout));

    if (pickerMode === 'replace' && replacingWidgetId) {
      // If replacing with a non-active widget, also remember the replaced widget in Widget Tersimpan
      const prevPos = findWidgetPosition(widgetLayout, replacingWidgetId);
      const nextSaved = savedRemovedWidgets.filter((item) => item.id !== chosenId);
      if (!activeSet.has(chosenId) && prevPos) {
        setSavedRemovedWidgets([
          { id: replacingWidgetId, zone: prevPos.zone, index: prevPos.index },
          ...nextSaved.filter((item) => item.id !== replacingWidgetId),
        ]);
      } else {
        setSavedRemovedWidgets(nextSaved);
      }
      setRawWidgetLayout(replaceOrSwapWidgetInLayout(widgetLayout, replacingWidgetId, chosenId));
    } else if (pickerMode === 'add') {
      const savedRecord = savedRemovedWidgets.find((item) => item.id === chosenId);
      setRawWidgetLayout(addWidgetToLayout(widgetLayout, chosenId, savedRecord));
      setSavedRemovedWidgets(savedRemovedWidgets.filter((item) => item.id !== chosenId));
    }

    setRecentlyAddedWidgetId(chosenId);
    window.setTimeout(() => {
      setRecentlyAddedWidgetId((curr) => (curr === chosenId ? null : curr));
    }, 320);

    setPickerMode(null);
    setReplacingWidgetId(null);
  };

  const handleResetDefaultWidgets = () => {
    captureLayoutPositions();
    setRawWidgetLayout(DEFAULT_HOME_WIDGET_LAYOUT);
    setSavedRemovedWidgets([]);
    setJustResetLayout(true);
    window.setTimeout(() => {
      setJustResetLayout(false);
    }, 1800);
  };

  useEffect(() => {
    if (!isEditMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pickerMode) {
          setPickerMode(null);
          setReplacingWidgetId(null);
        } else {
          setIsEditMode(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditMode, pickerMode]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!showHeaderActions) return;
    const hideTimer = window.setTimeout(() => {
      setShowHeaderActions(false);
    }, 5000);
    return () => window.clearTimeout(hideTimer);
  }, [showHeaderActions, headerActionTick]);

  const requestUserLocation = async () => {
    if (!navigator.geolocation) {
      return;
    }

    setRequestingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        let city = 'Lokasi aktif';
        try {
          city = await fetchCityName(lat, lng);
        } catch (e) {
          console.warn('Geolocation city name resolve failed:', e);
        }

        const coordsObj: LocationCoords = {
          lat,
          lng,
          city,
          updatedAt: Date.now(),
        };

        setUserCoords(coordsObj);
        setLocationStatus('allowed');
        setRequestingLocation(false);
      },
      (error) => {
        console.warn('Geolocation permission error:', error);
        setLocationStatus('declined');
        setRequestingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 1000 * 60 * 60 * 24,
      }
    );
  };

  const computedPrayers = userCoords
    ? calculatePrayerTimes(userCoords.lat, userCoords.lng, nowTime)
    : getFallbackPrayerTimes(nowTime);

  const getGregorianDateString = () => {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember',
    ];
    const d = nowTime;
    return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const getHijriDateString = () => {
    try {
      const formatter = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      let formatted = formatter.format(nowTime);
      formatted = formatted.replace('AH', 'H').replace('M', '').trim();
      if (!formatted.endsWith('H') && !formatted.endsWith('H.')) {
        formatted += ' H';
      }
      return formatted;
    } catch {
      const d = nowTime;
      const base = new Date('2026-05-26').getTime();
      const diffDays = Math.round((d.getTime() - base) / (1000 * 60 * 60 * 24));
      const estimatedDay = 9 + diffDays;
      if (estimatedDay <= 30) {
        return `${estimatedDay} Zulhijah 1447 H`;
      }
      return `${estimatedDay - 30} Muharram 1448 H`;
    }
  };

  const getHijriDateDetails = () => {
    try {
      const formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      });
      const parts = formatter.formatToParts(nowTime);
      let day = 1;
      let month = 1;
      let year = 1447;
      for (const part of parts) {
        if (part.type === 'day') day = parseInt(part.value, 10);
        if (part.type === 'month') month = parseInt(part.value, 10);
        if (part.type === 'year') year = parseInt(part.value, 10);
      }
      return { day, month, year };
    } catch {
      const d = nowTime;
      const base = new Date('2026-05-26').getTime();
      const diffDays = Math.round((d.getTime() - base) / (1000 * 60 * 60 * 24));
      const estimatedDay = 9 + diffDays;
      if (estimatedDay <= 30) {
        return { day: estimatedDay, month: 12, year: 1447 };
      }
      return { day: estimatedDay - 30, month: 1, year: 1448 };
    }
  };

  const getIslamicEvent = (day: number, month: number) => {
    if (month === 1 && day === 1) {
      return { title: 'Selamat Tahun Baru', subtitle: 'Tahun Baru Islam', illustration: 'islamic_new_year' };
    }
    if (month === 1 && day === 10) {
      return { title: 'Hari Mulia', subtitle: 'Hari Asyura (10 Muharram)', illustration: 'asyura' };
    }
    if (month === 3 && day === 12) {
      return { title: 'Selamat Memperingati', subtitle: 'Maulid Nabi', illustration: 'maulid' };
    }
    if (month === 7 && day === 27) {
      return { title: 'Selamat Memperingati', subtitle: "Isra Mi'raj", illustration: 'isra_miraj' };
    }
    if (month === 9 && day === 1) {
      return { title: 'Selamat Menunaikan', subtitle: 'Ibadah Puasa Ramadhan', illustration: 'ramadhan' };
    }
    if (month === 9 && day === 17) {
      return { title: 'Malam Penuh Berkah', subtitle: "Nuzulul Qur'an", illustration: 'nuzulul_quran' };
    }
    if (month === 9 && day >= 21 && day % 2 !== 0) {
      return { title: 'Memburu Keutamaan', subtitle: 'Malam Lailatul Qadar', illustration: 'lailatul_qadar' };
    }
    if (month === 10 && day === 1) {
      return { title: 'Selamat Hari Raya', subtitle: 'Idul Fitri', illustration: 'idul_fitri' };
    }
    if (month === 12 && day === 9) {
      return { title: 'Puasa Arafah', subtitle: 'Hari Arafah', illustration: 'arafah' };
    }
    return null;
  };

  const hijriDetails = getHijriDateDetails();
  const islamicEvent = getIslamicEvent(hijriDetails.day, hijriDetails.month);

  const [completedPostPrayerDzikir] = useLocalStorage<{
    date: string;
    subuh: boolean;
    dzuhur: boolean;
    ashar: boolean;
    maghrib: boolean;
    isya: boolean;
  }>('ruangDzikir_completedPostPrayerDzikir', {
    date: '',
    subuh: false,
    dzuhur: false,
    ashar: false,
    maghrib: false,
    isya: false,
  });

  const [afterPrayerStepIndex] = useLocalStorage<number>('ruangDzikir_afterPrayerStepIndex', 0);
  const totalAfterPrayerSteps = afterPrayerGuide.length;

  const todayStr = new Date().toLocaleDateString('en-CA');

  const isDzikirCompleted = (prayerKey: 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya') => {
    if (completedPostPrayerDzikir.date !== todayStr) return false;
    return !!completedPostPrayerDzikir[prayerKey];
  };

  const getActiveAfterPrayerBanner = () => {
    const currentMinutes = nowTime.getHours() * 60 + nowTime.getMinutes();
    const getMins = (d: Date) => d.getHours() * 60 + d.getMinutes();

    const subuhStart = getMins(computedPrayers.subuh);
    const dzuhurStart = getMins(computedPrayers.dzuhur);
    const asharStart = getMins(computedPrayers.ashar);
    const maghribStart = getMins(computedPrayers.maghrib);
    const isyaStart = getMins(computedPrayers.isya);

    const prayers = [
      { key: 'subuh', displayName: 'Subuh', start: subuhStart, end: dzuhurStart - 1 },
      { key: 'dzuhur', displayName: 'Dzuhur', start: dzuhurStart, end: asharStart - 1 },
      { key: 'ashar', displayName: 'Ashar', start: asharStart, end: maghribStart - 1 },
      { key: 'maghrib', displayName: 'Maghrib', start: maghribStart, end: isyaStart - 1 },
      { key: 'isya', displayName: 'Isya', start: isyaStart, end: 23 * 60 + 59 },
    ] as const;

    for (const prayer of prayers) {
      if (currentMinutes >= prayer.start && currentMinutes <= prayer.end) {
        if (!isDzikirCompleted(prayer.key)) {
          return prayer;
        }
      }
    }
    return null;
  };

  const activeAfterPrayerBanner = getActiveAfterPrayerBanner();

  const getBannerSlideCount = () => {
    let count = 4;
    if (islamicEvent) count += 1;

    const currentMinutes = nowTime.getHours() * 60 + nowTime.getMinutes();
    const getMins = (d: Date) => d.getHours() * 60 + d.getMinutes();
    const isWaqiahSubuhTime =
      currentMinutes >= getMins(computedPrayers.subuh) &&
      currentMinutes <= getMins(computedPrayers.subuh) + 90;
    if (isWaqiahSubuhTime) count += 1;

    const isTahajudTime = currentMinutes >= 1 * 60 && currentMinutes <= 4 * 60;
    if (isTahajudTime) {
      count += 1;
    } else {
      const hasRec =
        (currentMinutes >= 4 * 60 && currentMinutes <= 10 * 60 + 30) ||
        (currentMinutes >= 11 * 60 && currentMinutes <= 14 * 60 + 30) ||
        (currentMinutes >= 15 * 60 && currentMinutes <= 18 * 60 + 30) ||
        (currentMinutes >= 19 * 60 && currentMinutes <= 22 * 60 + 30);
      if (hasRec) count += 1;
    }
    return count;
  };

  const totalSlides = getBannerSlideCount();

  const [activeBannerSlide, setActiveBannerSlide] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveBannerSlide((prev) => (prev + 1) % totalSlides);
    }, 4500);
    return () => clearInterval(timer);
  }, [activeBannerSlide, totalSlides]);

  const [, setIsIOSOrSafari] = useLocalStorage<boolean>('ruangDzikir_isIOSOrSafari', false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    const isIOSDevice =
      /ipad|iphone|ipod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafariBrowser = ua.includes('safari') && !ua.includes('chrome') && !ua.includes('chromium');
    if (isIOSDevice || isSafariBrowser) {
      setIsIOSOrSafari(true);
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  const containerVariants = getContainerVariants(prefersReducedMotion);
  const cardVariants = getCardVariants(prefersReducedMotion);

  const handleOpenDoaHelper = (doaId: string) => {
    const foundDoa = allDoaData.find((d) => d.id === doaId);
    if (!foundDoa) {
      console.warn('Doa not found:', doaId);
    }
    openDoaDetail(doaId);
  };

  const period = getTimeOfDay(nowTime);

  const renderDynamicCard = () => {
    const handleTouchStart = (e: React.TouchEvent) => {
      setTouchStartX(e.touches[0].clientX);
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
      if (touchStartX === null) return;
      const diff = touchStartX - e.changedTouches[0].clientX;
      const threshold = 40;
      if (diff > threshold) {
        setActiveBannerSlide((prev) => (prev + 1) % totalSlides);
      } else if (diff < -threshold) {
        setActiveBannerSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
      }
      setTouchStartX(null);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
      setTouchStartX(e.clientX);
    };

    const handleMouseUp = (e: React.MouseEvent) => {
      if (touchStartX === null) return;
      const diff = touchStartX - e.clientX;
      const threshold = 40;
      if (diff > threshold) {
        setActiveBannerSlide((prev) => (prev + 1) % totalSlides);
      } else if (diff < -threshold) {
        setActiveBannerSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
      }
      setTouchStartX(null);
    };

    const handleShareApp = async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Ruang Dzikir',
            text: 'Aku lagi pakai Ruang Dzikir untuk membaca dzikir dan doa harian dengan lebih mudah. Coba juga ya:',
            url: 'https://ruangdzikir.vercel.app',
          });
        } catch (err) {
          console.log('Error sharing:', err);
        }
      } else {
        try {
          await navigator.clipboard.writeText(
            'Aku lagi pakai Ruang Dzikir untuk membaca dzikir dan doa harian dengan lebih mudah. Coba juga ya: https://ruangdzikir.vercel.app'
          );
          setIsCopied(true);
          setTimeout(() => setIsCopied(false), 2000);
        } catch (err) {
          console.log(err);
        }
      }
    };

    const slideShellClass =
      'w-full h-full shrink-0 relative overflow-hidden flex items-center justify-between px-5 text-left';

    const renderEventSlide = (evt: { title: string; subtitle: string; illustration: string }) => (
      <div className={slideShellClass}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full blur-2xl opacity-60"
          style={{ background: 'var(--primary-soft)' }}
        />
        <div className="flex flex-col z-10 py-1 font-sans pr-2">
          <span
            className="text-[10px] font-extrabold uppercase tracking-[0.14em] block leading-none mb-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            {evt.title}
          </span>
          <span
            className="text-[19px] sm:text-[21px] font-extrabold tracking-tight leading-none block"
            style={{ color: 'var(--text-accent)' }}
          >
            {evt.subtitle}
          </span>
        </div>
        <AnimatedFirework themeColor={themeColor} isDark={isDarkMode} size="md" />
      </div>
    );

    const renderCalendarSlide = () => (
      <div className={slideShellClass}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-10 w-40 h-40 rounded-full blur-2xl opacity-55"
          style={{ background: 'var(--primary-soft)' }}
        />
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span
            className="text-[11.5px] font-semibold block leading-none mb-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            {getGregorianDateString()}
          </span>
          <span
            className="text-[18px] sm:text-[20px] font-extrabold tracking-tight leading-none block"
            style={{ color: 'var(--text-accent)' }}
          >
            {getHijriDateString()}
          </span>
        </div>

        <GlassIconBadge size="lg" className="z-10">
          <CalendarDays className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const renderShareSlide = () => (
      <div className={slideShellClass}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span
            className="text-[14px] font-extrabold leading-none"
            style={{ color: 'var(--text-primary)' }}
          >
            Yuk bagikan Ruang Dzikir
          </span>
          <span
            className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            Ajak teman dan keluargamu ikut membaca dzikir dan doa harian dengan lebih mudah.
          </span>
          <button
            type="button"
            onClick={handleShareApp}
            className="mt-2.5 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            {isCopied ? 'Tersalin!' : 'Bagikan'}
          </button>
        </div>

        <GlassIconBadge size="lg" className="z-10">
          <Share className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const renderDzikirSlide = () => (
      <div className={slideShellClass}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span
            className="text-[14px] font-extrabold leading-none"
            style={{ color: 'var(--text-primary)' }}
          >
            Luangkan waktu berdzikir
          </span>
          <span
            className="text-[10.5px] leading-snug mt-1.5 font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Dzikir membantu menenangkan hati, menjaga fokus, dan mengingat Allah dalam aktivitas harian.
          </span>
        </div>

        <GlassIconBadge size="lg" className="z-10">
          <TasbihBeadsIcon className="w-6 h-6" />
        </GlassIconBadge>
      </div>
    );

    const renderSetelahSholatSlide = (prayerKey: string, displayName: string) => {
      let title = '';
      let subteks = '';
      if (prayerKey === 'subuh') {
        title = 'Baru selesai sholat Subuh?';
        subteks = 'Yuk lanjutkan dengan dzikir setelah sholat agar hati lebih tenang.';
      } else if (prayerKey === 'dzuhur') {
        title = 'Sudah sholat Dzuhur?';
        subteks = 'Lengkapi dengan dzikir singkat setelah sholat.';
      } else if (prayerKey === 'ashar') {
        title = 'Baru selesai sholat Ashar?';
        subteks = 'Yuk lanjut dzikir sebentar sebelum aktivitas berikutnya.';
      } else if (prayerKey === 'maghrib') {
        title = 'Baru selesai sholat Maghrib?';
        subteks = 'Luangkan waktu sejenak untuk dzikir setelah sholat.';
      } else {
        title = 'Sudah sholat Isya?';
        subteks = 'Tutup ibadah hari ini dengan dzikir yang menenangkan.';
      }

      return (
        <div className={slideShellClass}>
          <div className="flex flex-col z-10 py-1 max-w-[72%]">
            <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
              {title}
            </span>
            <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
              {subteks}
            </span>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('selectedDzikirPrayer', displayName);
                navigateTo('setelah-sholat');
              }}
              className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
            >
              Mulai Dzikir
            </button>
          </div>
          <GlassIconBadge size="lg" className="z-10">
            <ClipboardCheck className="w-5.5 h-5.5" strokeWidth={1.9} />
          </GlassIconBadge>
        </div>
      );
    };

    const renderWaqiahSubuhSlide = () => (
      <div className={`${slideShellClass} cursor-pointer`} onClick={() => navigateTo('waqiah')}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
            Amalan Setelah Subuh
          </span>
          <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            Membaca Surah Al-Waqi'ah sebagai ikhtiar dan amalan mulia pembuka pintu keberkahan.
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigateTo('waqiah');
            }}
            className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            Mulai Membaca
          </button>
        </div>
        <GlassIconBadge size="lg" className="z-10 flex-col">
          <span className="font-serif font-black text-[11px] leading-none">الواقعة</span>
        </GlassIconBadge>
      </div>
    );

    const renderTahajudSlide = () => (
      <div className={slideShellClass}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
            Ayo sholat Tahajud
          </span>
          <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            Waktu tenang untuk mendekat kepada Allah sebelum Subuh.
          </span>
          <button
            type="button"
            onClick={() => navigateTo('dzikir', 'sholat-tahajud')}
            className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            Niat Tahajud
          </button>
        </div>
        <GlassIconBadge size="lg" className="z-10">
          <MoonStar className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const renderPagiRecommendationSlide = () => (
      <div className={slideShellClass}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
            Awali pagi dengan dzikir
          </span>
          <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            Luangkan sebentar untuk membaca dzikir pagi.
          </span>
          <button
            type="button"
            onClick={() => navigateTo('dzikir', 'pagi')}
            className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            Baca Dzikir Pagi
          </button>
        </div>
        <GlassIconBadge size="lg" className="z-10">
          <Sun className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const renderSiangRecommendationSlide = () => (
      <div className={slideShellClass}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
            Jeda sejenak untuk berdoa
          </span>
          <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            Isi sela aktivitasmu dengan doa singkat agar hati tetap terarah.
          </span>
          <button
            type="button"
            onClick={() => navigateTo('dzikir', 'pilihan')}
            className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            Baca Doa
          </button>
        </div>
        <GlassIconBadge size="lg" className="z-10">
          <HandHeart className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const renderSoreRecommendationSlide = () => (
      <div className={slideShellClass}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
            Tenangkan sore dengan dzikir
          </span>
          <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            Dzikir petang bisa jadi penutup aktivitas yang lebih damai.
          </span>
          <button
            type="button"
            onClick={() => navigateTo('dzikir', 'petang')}
            className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            Baca Dzikir Petang
          </button>
        </div>
        <GlassIconBadge size="lg" className="z-10">
          <Sunset className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const renderMalamRecommendationSlide = () => (
      <div className={slideShellClass}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
            Tutup hari dengan doa
          </span>
          <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            Luangkan waktu sebentar untuk doa sebelum istirahat.
          </span>
          <button
            type="button"
            onClick={() => handleOpenDoaHelper('doa-sebelum-tidur')}
            className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            Baca Doa Tidur
          </button>
        </div>
        <GlassIconBadge size="lg" className="z-10">
          <MoonStar className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const renderMemahamiSholatSlide = () => (
      <div className={`${slideShellClass} cursor-pointer`} onClick={() => navigateTo('dzikir', 'paham')}>
        <div className="flex flex-col z-10 py-1 max-w-[72%]">
          <span className="text-[14px] font-extrabold leading-none" style={{ color: 'var(--text-primary)' }}>
            Memahami Sholat
          </span>
          <span className="text-[10.5px] leading-snug mt-1.5 font-medium line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            Biar sholat lebih terasa, bukan cuma selesai.
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigateTo('dzikir', 'paham');
            }}
            className="mt-2 px-4 py-1.5 self-start text-[10px] font-extrabold rounded-full cursor-pointer transition-transform active:scale-95 text-white bg-gradient-blue-active shadow-glow-blue"
          >
            Baca
          </button>
        </div>
        <GlassIconBadge size="lg" className="z-10">
          <BookOpen className="w-5.5 h-5.5" strokeWidth={1.9} />
        </GlassIconBadge>
      </div>
    );

    const slidesList: { id: string; render: () => React.ReactNode }[] = [];

    if (islamicEvent) {
      slidesList.push({ id: 'event', render: () => renderEventSlide(islamicEvent) });
    }

    const currentMins = nowTime.getHours() * 60 + nowTime.getMinutes();
    const getMins = (d: Date) => d.getHours() * 60 + d.getMinutes();
    const isWaqiahSubuhTime =
      currentMins >= getMins(computedPrayers.subuh) &&
      currentMins <= getMins(computedPrayers.subuh) + 90;
    if (isWaqiahSubuhTime) {
      slidesList.push({ id: 'waqiah_subuh', render: renderWaqiahSubuhSlide });
    }
    const isTahajudTime = currentMins >= 1 * 60 && currentMins <= 4 * 60;
    if (isTahajudTime) {
      slidesList.push({ id: 'tahajud', render: renderTahajudSlide });
    }

    const getActiveTimeRecommendation = () => {
      if (currentMins >= 4 * 60 && currentMins <= 10 * 60 + 30) {
        return { key: 'pagi', render: renderPagiRecommendationSlide };
      }
      if (currentMins >= 11 * 60 && currentMins <= 14 * 60 + 30) {
        return { key: 'siang', render: renderSiangRecommendationSlide };
      }
      if (currentMins >= 15 * 60 && currentMins <= 18 * 60 + 30) {
        return { key: 'sore', render: renderSoreRecommendationSlide };
      }
      if (currentMins >= 19 * 60 && currentMins <= 22 * 60 + 30) {
        return { key: 'malam', render: renderMalamRecommendationSlide };
      }
      return null;
    };

    const activeTimeRec = getActiveTimeRecommendation();
    if (activeTimeRec) {
      slidesList.push({ id: `rec_${activeTimeRec.key}`, render: activeTimeRec.render });
    }

    slidesList.push({ id: 'paham_sholat', render: renderMemahamiSholatSlide });
    slidesList.push({ id: 'calendar', render: renderCalendarSlide });
    slidesList.push({ id: 'share', render: renderShareSlide });
    slidesList.push({ id: 'dzikir', render: renderDzikirSlide });

    const safeActiveSlide = activeBannerSlide >= slidesList.length ? 0 : activeBannerSlide;

    return (
      <div className="relative w-full">
        <div
          className="relative overflow-hidden rounded-[24px] glass-card select-none h-[120px] w-full cursor-grab active:cursor-grabbing"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => setTouchStartX(null)}
        >
          <div
            className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.4,1)]"
            style={{
              width: `${slidesList.length * 100}%`,
              transform: `translate3d(-${safeActiveSlide * (100 / slidesList.length)}%, 0, 0)`,
            }}
          >
            {slidesList.map((slide) => (
              <div
                key={slide.id}
                className="h-full shrink-0"
                style={{ width: `${100 / slidesList.length}%` }}
              >
                {slide.render()}
              </div>
            ))}
          </div>

          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
            {slidesList.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveBannerSlide(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  safeActiveSlide === idx ? 'w-4 bg-gradient-blue-active' : 'w-1.5'
                }`}
                style={safeActiveSlide === idx ? undefined : { background: 'var(--divider-color)' }}
                aria-label={`Pilih slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  const hajatTileMap: Record<
    string,
    { title: string; desc: string; categoryName: string; icon: React.ReactNode }
  > = {
    'hajat-rezeki': {
      title: 'Rezeki',
      desc: 'Doa pintu berkah',
      categoryName: 'Rezeki',
      icon: <Coins className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
    'hajat-ketenangan': {
      title: 'Ketenangan',
      desc: 'Jiwa lebih tentram',
      categoryName: 'Ketenangan Hati',
      icon: <Heart className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
    'hajat-bicara': {
      title: 'Bicara',
      desc: 'Lancar berkomunikasi',
      categoryName: 'Kelancaran Bicara',
      icon: <MessageCircle className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
    'hajat-ilmu': {
      title: 'Ilmu & Kecerdasan',
      desc: 'Ilmu bermanfaat',
      categoryName: 'Ilmu & Kecerdasan',
      icon: <GraduationCap className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
    'hajat-ampunan': {
      title: 'Ampunan',
      desc: 'Rahmat & ampunan',
      categoryName: 'Ampunan',
      icon: <Sparkles className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
    'hajat-keselamatan': {
      title: 'Keselamatan',
      desc: 'Memohon perlindungan',
      categoryName: 'Perlindungan',
      icon: <ShieldCheck className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
    'hajat-kemudahan': {
      title: 'Kemudahan',
      desc: 'Memudahkan hal sulit',
      categoryName: 'Kemudahan Urusan',
      icon: <Compass className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
    'hajat-dunia-akhirat': {
      title: 'Dunia Akhirat',
      desc: 'Kebaikan & berkah',
      categoryName: 'Kebaikan Dunia Akhirat',
      icon: <Globe className="w-[19px] h-[19px]" strokeWidth={1.85} />,
    },
  };

  const getCard1Data = () => {
    const hour = nowTime.getHours();
    if (hour >= 4 && hour < 11) {
      return {
        id: 'dzikir_pagi',
        title: 'Dzikir Pagi',
        subtitle: 'Awali hari dengan dzikir',
        icon: <Sun className="w-[19px] h-[19px]" strokeWidth={1.85} />,
        onClick: () => navigateTo('dzikir', 'pagi'),
      };
    } else if (hour >= 11 && hour < 15) {
      return {
        id: 'doa_pilihan',
        title: 'Doa Pilihan',
        subtitle: 'Doa harian pilihan',
        icon: <HandHeart className="w-[19px] h-[19px]" strokeWidth={1.85} />,
        onClick: () => navigateTo('dzikir', 'pilihan'),
      };
    } else if (hour >= 15 && hour < 19) {
      return {
        id: 'dzikir_petang',
        title: 'Dzikir Petang',
        subtitle: 'Tenangkan hati sore ini',
        icon: <Sunset className="w-[19px] h-[19px]" strokeWidth={1.85} />,
        onClick: () => navigateTo('dzikir', 'petang'),
      };
    } else {
      return {
        id: 'doa_tidur',
        title: 'Doa Tidur',
        subtitle: 'Tutup hari dengan doa',
        icon: <MoonStar className="w-[19px] h-[19px]" strokeWidth={1.85} />,
        onClick: () => handleOpenDoaHelper('doa-sebelum-tidur'),
      };
    }
  };

  const card1 = getCard1Data();

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="flex flex-col relative overflow-x-clip"
      style={{ paddingBottom: 'calc(130px + env(safe-area-inset-bottom))' }}
    >
      {/* 1. Atmospheric Sky & Mosque Silhouette Horizon */}
      <SkyAtmosphere themeColor={themeColor} timeOfDay={period} />

      {/* Centered Responsive Content Canvas (100% portrait mobile, airy 2-column dashboard on landscape/desktop) */}
      <div className="w-full max-w-[1060px] mx-auto px-5 md:px-8 relative z-10 flex flex-col">
        {/* 2. Hero Greeting Section */}
        <motion.div
          variants={cardVariants}
          className="pb-3 md:pb-5 relative z-10 w-full flex justify-between items-start select-none"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 26px)' }}
        >
          <div className="flex-1 text-left relative z-10 pr-4">
            <span
              className="text-[10.5px] font-extrabold tracking-[0.16em] uppercase block mb-1.5"
              style={{ color: 'var(--text-accent)' }}
            >
              Halo, {userName}
            </span>

            <h1
              className="text-[30px] sm:text-[32px] md:text-[36px] font-extrabold font-sans tracking-tight leading-[1.08] mb-2"
              style={{ color: 'var(--text-primary)' }}
            >
              {period === 'pagi' && 'Selamat Pagi.'}
              {period === 'siang' && 'Selamat Siang.'}
              {period === 'sore' && 'Selamat Sore.'}
              {period === 'malam' && 'Selamat Malam.'}
            </h1>

            <p
              className="text-[12px] md:text-[13px] font-medium leading-relaxed font-sans max-w-[230px] md:max-w-[380px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {period === 'pagi' && 'Awali hari dengan dzikir dan doa terbaik.'}
              {period === 'siang' && 'Luangkan sebentar untuk mengingat Allah.'}
              {period === 'sore' && 'Waktunya menenangkan hati setelah aktivitas.'}
              {period === 'malam' && 'Tetaplah beribadah dan jaga hati dengan dzikir.'}
            </p>

            <ActiveUsersBadge />
          </div>

          <div className="relative z-10 flex items-center justify-end shrink-0 min-h-[40px]">
            <AnimatePresence mode="wait" initial={false}>
              {showHeaderActions ? (
                <motion.div
                  key="expanded-actions"
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 18 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onPointerDown={() => setHeaderActionTick((t) => t + 1)}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => navigateTo('ruang-pribadi')}
                    aria-label="Buka Catatan Pribadi"
                    title="Catatan Pribadi"
                    className="w-10 h-10 rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 hover:opacity-90"
                    style={{
                      color: 'var(--text-primary)',
                      boxShadow: '0 6px 18px var(--primary-shadow)',
                    }}
                  >
                    <PenLine className="w-[18px] h-[18px]" strokeWidth={2.05} />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('profil')}
                    aria-label="Buka Profil"
                    title="Profil & Pengaturan"
                    className="w-10 h-10 rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 hover:opacity-90"
                    style={{
                      color: 'var(--text-primary)',
                      boxShadow: '0 6px 18px var(--primary-shadow)',
                    }}
                  >
                    <User className="w-[19px] h-[19px]" strokeWidth={2.05} />
                  </button>
                </motion.div>
              ) : (
                <motion.button
                  key="collapsed-trigger"
                  type="button"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => {
                    setShowHeaderActions(true);
                    setHeaderActionTick((t) => t + 1);
                  }}
                  aria-label="Tampilkan Catatan Pribadi dan Profil"
                  title="Catatan Pribadi & Profil"
                  className="-mr-5 md:mr-0 pl-2.5 pr-1.5 md:px-0 md:w-10 h-10 rounded-l-[16px] rounded-r-none md:rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer active:opacity-80 transition-opacity border-r-0 md:border-r"
                  style={{
                    color: 'var(--text-primary)',
                    boxShadow: '-4px 6px 18px -6px var(--primary-shadow)',
                  }}
                >
                  <ChevronLeft className="w-[18px] h-[18px]" strokeWidth={2.2} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Main Adaptive Grid: 1-column on portrait, balanced 2-column split on landscape/tablet/desktop */}
        {(() => {
          const activeWidgetIds = getActiveWidgetIds(widgetLayout);
          const hasHiddenWidgets = activeWidgetIds.length < HOME_WIDGET_CATALOG.length;
          const isAllEmpty = activeWidgetIds.length === 0;

          const renderWidgetContent = (widgetId: HomeWidgetId): React.ReactNode => {
            switch (widgetId) {
              case 'prayer-schedule':
                return (
                  <PrayerScheduleWidget
                    computedPrayers={computedPrayers}
                    userCoords={userCoords}
                    locationStatus={locationStatus}
                    requestUserLocation={requestUserLocation}
                    requestingLocation={requestingLocation}
                    themeColor={themeColor}
                  />
                );

              case 'ruang-hati':
                return (
                  <RuangHatiHomeCard
                    onOpen={() => navigateTo('ruang-hati')}
                    themeColor={themeColor}
                  />
                );

              case 'hijri-calendar':
                return (
                  <div className="w-full glass-card rounded-[22px] p-3.5 px-4 flex items-center gap-3.5 text-left">
                    <GlassIconBadge size="md">
                      <CalendarDays className="w-5 h-5" strokeWidth={1.9} />
                    </GlassIconBadge>
                    <div className="flex flex-col min-w-0">
                      <span
                        className="text-[11px] font-semibold truncate"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {getGregorianDateString()}
                      </span>
                      <span
                        className="text-[14.5px] sm:text-[15.5px] font-extrabold tracking-tight truncate mt-0.5"
                        style={{ color: 'var(--text-accent)' }}
                      >
                        {getHijriDateString()}
                      </span>
                    </div>
                  </div>
                );

              case 'habits':
                if (selectedHabits.length === 0) {
                  if (!isEditMode) return null;
                  return (
                    <div className="p-4 rounded-[22px] glass-card flex items-center justify-between gap-3 text-left">
                      <div className="flex items-center gap-3 min-w-0">
                        <GlassIconBadge size="sm">
                          <ListChecks className="w-[18px] h-[18px]" strokeWidth={1.85} />
                        </GlassIconBadge>
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                            Kebiasaanmu
                          </span>
                          <p className="text-[10.5px] font-medium mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
                            Atur target kebiasaan ibadah harian di Profil
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                }
                return (
                  <KebiasaanmuCard
                    selectedHabits={selectedHabits}
                    checkedToday={checkedToday}
                    onToggleCheck={toggleHabitCheck}
                    onOpenSettings={() => navigateTo('profil')}
                    navigateTo={navigateTo}
                    computedPrayers={computedPrayers}
                    nowTime={nowTime}
                  />
                );

              case 'dynamic-context':
                return renderDynamicCard();

              case 'quick-dynamic-time':
                return (
                  <div
                    onClick={card1.onClick}
                    className="p-4 h-full glass-card rounded-[22px] flex flex-col gap-3 transition-transform active:scale-95 cursor-pointer text-left"
                  >
                    <GlassIconBadge size="sm">{card1.icon}</GlassIconBadge>
                    <div className="flex flex-col">
                      <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                        {card1.title}
                      </span>
                      <span className="text-[10.5px] font-medium mt-1 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        {card1.subtitle}
                      </span>
                    </div>
                  </div>
                );

              case 'quick-yasin':
                return (
                  <div
                    onClick={() => navigateTo('yasin')}
                    className="p-4 h-full glass-card rounded-[22px] flex flex-col gap-3 transition-transform active:scale-95 cursor-pointer text-left"
                  >
                    <GlassIconBadge size="sm">
                      <BookMarked className="w-[19px] h-[19px]" strokeWidth={1.85} />
                    </GlassIconBadge>
                    <div className="flex flex-col">
                      <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                        Surat Yasin
                      </span>
                      <span className="text-[10.5px] font-medium mt-1 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        Bacaan lengkap
                      </span>
                    </div>
                  </div>
                );

              case 'quick-setelah-sholat':
                return (
                  <div
                    onClick={() => navigateTo('setelah-sholat')}
                    className="p-4 h-full glass-card rounded-[22px] flex flex-col gap-3 transition-transform active:scale-95 cursor-pointer text-left"
                  >
                    <GlassIconBadge size="sm">
                      <ListChecks className="w-[19px] h-[19px]" strokeWidth={1.85} />
                    </GlassIconBadge>
                    <div className="flex flex-col">
                      <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                        Setelah Sholat
                      </span>
                      <span className="text-[10.5px] font-medium mt-1 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        Panduan dzikir
                      </span>
                    </div>
                  </div>
                );

              case 'quick-asmaul-husna':
                return (
                  <div
                    onClick={() => navigateTo('dzikir', 'pilihan')}
                    className="p-4 h-full glass-card rounded-[22px] flex flex-col gap-3 transition-transform active:scale-95 cursor-pointer text-left"
                  >
                    <GlassIconBadge size="sm">
                      <RubElHizbIcon className="w-[19px] h-[19px]" />
                    </GlassIconBadge>
                    <div className="flex flex-col">
                      <span className="font-bold text-xs leading-tight" style={{ color: 'var(--text-primary)' }}>
                        Asmaul Husna
                      </span>
                      <span className="text-[10.5px] font-medium mt-1 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        99 nama indah Allah
                      </span>
                    </div>
                  </div>
                );

              case 'shortcut-kiblat':
                return (
                  <div
                    onClick={() => navigateTo('kiblat')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm" accent>
                        <Compass className="w-[18px] h-[18px]" strokeWidth={1.9} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Arah Kiblat
                        </span>
                        <p
                          className="text-[10.5px] font-medium mt-0.5 leading-none truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Kompas Ka&apos;bah presisi sesuai lokasi GPS
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-amalan-malam':
                return (
                  <div
                    onClick={() => navigateTo('amalan-malam')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm">
                        <MoonStar className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Amalan Malam
                        </span>
                        <p
                          className="text-[10.5px] font-medium mt-0.5 leading-none truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Rutinitas dari sebelum tidur hingga Subuh
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-catatan':
                return (
                  <div
                    onClick={() => navigateTo('ruang-pribadi')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm">
                        <PenLine className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Catatan Pribadi
                        </span>
                        <p
                          className="text-[10.5px] font-medium mt-0.5 leading-none truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Simpan refleksi doa & kutipan pribadi
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-fatihah':
                return (
                  <div
                    onClick={() => openDoaDetail('surah-fatihah')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm">
                        <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Surah Al-Fatihah
                        </span>
                        <p
                          className="text-[10.5px] font-medium mt-0.5 leading-none truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Shortcut Bacaan Pembuka
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'hajat-rezeki':
              case 'hajat-ketenangan':
              case 'hajat-bicara':
              case 'hajat-ilmu':
              case 'hajat-ampunan':
              case 'hajat-keselamatan':
              case 'hajat-kemudahan':
              case 'hajat-dunia-akhirat': {
                const item = hajatTileMap[widgetId];
                if (!item) return null;
                return (
                  <div
                    onClick={() => navigateTo('ruang-hajat', item.categoryName)}
                    className="p-4 h-full rounded-[22px] glass-card cursor-pointer transition-transform active:scale-95 flex flex-col gap-2.5 text-left"
                  >
                    <GlassIconBadge size="sm">{item.icon}</GlassIconBadge>
                    <div>
                      <h4 className="font-bold text-xs leading-tight" style={{ color: 'var(--text-primary)' }}>
                        {item.title}
                      </h4>
                      <p className="text-[10.5px] mt-1 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              }

              // Bonus swappable widgets
              case 'shortcut-waqiah':
                return (
                  <div
                    onClick={() => navigateTo('waqiah')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm" accent>
                        <BookMarked className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Surat Al-Waqiah
                        </span>
                        <p className="text-[10.5px] font-medium mt-0.5 leading-none truncate" style={{ color: 'var(--text-secondary)' }}>
                          Bacaan lengkap 96 ayat & terjemahan
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-tasbih':
                return (
                  <div
                    onClick={() => navigateTo('tasbih')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm" accent>
                        <TasbihBeadsIcon className="w-[18px] h-[18px]" />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Tasbih Digital
                        </span>
                        <p className="text-[10.5px] font-medium mt-0.5 leading-none truncate" style={{ color: 'var(--text-secondary)' }}>
                          Penghitung dzikir tenang dengan target fleksibel
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-sholat-sunnah':
                return (
                  <div
                    onClick={() => navigateTo('dzikir', 'sholat')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm">
                        <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Sholat Sunnah
                        </span>
                        <p className="text-[10.5px] font-medium mt-0.5 leading-none truncate" style={{ color: 'var(--text-secondary)' }}>
                          Panduan Dhuha, Tahajud, Witir & Rawatib
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-wudhu':
                return (
                  <div
                    onClick={() => navigateTo('dzikir', 'paham')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm">
                        <Droplets className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Panduan Wudhu
                        </span>
                        <p className="text-[10.5px] font-medium mt-0.5 leading-none truncate" style={{ color: 'var(--text-secondary)' }}>
                          Urutan tata cara wudhu wajib & sunnah
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-doa-harian':
                return (
                  <div
                    onClick={() => navigateTo('dzikir')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm">
                        <ScrollText className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Kumpulan Doa
                        </span>
                        <p className="text-[10.5px] font-medium mt-0.5 leading-none truncate" style={{ color: 'var(--text-secondary)' }}>
                          Daftar doa harian lengkap Arab, Latin & arti
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              case 'shortcut-dzikir-pagi-petang':
                return (
                  <div
                    onClick={() => navigateTo('dzikir', period === 'sore' || period === 'malam' ? 'petang' : 'pagi')}
                    className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <GlassIconBadge size="sm" accent>
                        <Sunrise className="w-[18px] h-[18px]" strokeWidth={1.85} />
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          Dzikir Pagi & Petang
                        </span>
                        <p className="text-[10.5px] font-medium mt-0.5 leading-none truncate" style={{ color: 'var(--text-secondary)' }}>
                          Rangkaian dzikir shahih pagi dan sore hari
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                  </div>
                );

              default:
                return null;
            }
          };

          const renderEditableWidget = (widgetId: HomeWidgetId, zone: WidgetZone) => {
            const content = renderWidgetContent(widgetId);
            if (!content) return null;
            const meta = getWidgetMeta(widgetId);
            const spanClass =
              meta.size === 'tile'
                ? 'col-span-1'
                : zone === 'bottom'
                ? 'col-span-2 sm:col-span-4'
                : 'col-span-2';

            return (
              <div key={widgetId} className={spanClass}>
                <EditableWidgetSlot
                  widgetId={widgetId}
                  widgetTitle={meta.title}
                  widgetSize={meta.size}
                  isEditMode={isEditMode}
                  isDraggingSelf={activeDrag?.widgetId === widgetId}
                  isJustAdded={recentlyAddedWidgetId === widgetId}
                  isDarkMode={isDarkMode}
                  onEnterEditMode={handleEnterEditMode}
                  onRemove={handleRemoveWidget}
                  onRequestReplace={handleRequestReplaceWidget}
                  onStartDrag={startDrag}
                >
                  {content}
                </EditableWidgetSlot>
              </div>
            );
          };

          const hasBottomHajat = widgetLayout.bottom.some((id) => isHajatWidgetId(id));
          const zoneGapClass = isEditMode ? 'gap-x-3.5 gap-y-4.5' : 'gap-3.5';

          return (
            <>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 md:gap-5 items-start mt-1.5">
                {/* LEFT / PRIMARY COLUMN */}
                <div className={`md:col-span-7 grid grid-cols-2 ${zoneGapClass} items-stretch`}>
                  {/* Contextual Post-Prayer Prompt Card */}
                  <AnimatePresence initial={false}>
                    {activeAfterPrayerBanner && (() => {
                      const isInProgress =
                        afterPrayerStepIndex > 0 && afterPrayerStepIndex < totalAfterPrayerSteps;
                      const progressPct = Math.min((afterPrayerStepIndex / totalAfterPrayerSteps) * 100, 100);

                      return (
                        <motion.div
                          key={`top-after-prayer-${activeAfterPrayerBanner.key}`}
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="col-span-2 relative z-10"
                        >
                          <div
                            onClick={() => {
                              if (isEditMode) return;
                              sessionStorage.setItem('selectedDzikirPrayer', activeAfterPrayerBanner.displayName);
                              navigateTo('setelah-sholat');
                            }}
                            className="relative overflow-hidden w-full glass-card rounded-[24px] px-4.5 py-4 flex flex-col gap-3 text-left cursor-pointer active:scale-[0.985] transition-transform"
                          >
                            <div
                              className="pointer-events-none absolute inset-x-7 top-0 h-px opacity-65"
                              style={{
                                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 50%, transparent 100%)',
                              }}
                            />

                            <div className="flex items-center justify-between gap-3">
                              <div className="flex flex-col min-w-0 flex-1">
                                <span
                                  className="text-[14.5px] font-extrabold leading-snug tracking-tight"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {isInProgress
                                    ? `Lanjutkan dzikir ${activeAfterPrayerBanner.displayName}`
                                    : `Baru selesai sholat ${activeAfterPrayerBanner.displayName}?`}
                                </span>
                                <span
                                  className="text-[11.5px] font-medium mt-0.5 leading-snug"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {isInProgress
                                    ? `${totalAfterPrayerSteps - afterPrayerStepIndex} bacaan lagi untuk menyelesaikan.`
                                    : 'Luangkan sebentar untuk dzikir setelah sholat.'}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isEditMode) return;
                                  sessionStorage.setItem('selectedDzikirPrayer', activeAfterPrayerBanner.displayName);
                                  navigateTo('setelah-sholat');
                                }}
                                className="shrink-0 h-9 px-4 rounded-full bg-gradient-blue-active text-white text-[11.5px] font-bold tracking-wide shadow-glow-blue cursor-pointer active:scale-95 transition-transform"
                              >
                                {isInProgress ? 'Lanjut' : 'Mulai'}
                              </button>
                            </div>

                            {isInProgress && (
                              <div
                                className="w-full h-1.5 rounded-full overflow-hidden"
                                style={{ background: 'var(--primary-soft)' }}
                              >
                                <div
                                  className="h-full bg-gradient-blue-active rounded-full transition-all duration-300"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })()}
                  </AnimatePresence>

                  {widgetLayout.left.map((id) => renderEditableWidget(id, 'left'))}
                </div>

                {/* RIGHT / SECONDARY COLUMN */}
                <div className={`md:col-span-5 grid grid-cols-2 ${zoneGapClass} items-stretch`}>
                  {/* Contextual Yasin Resume Card */}
                  {lastYasinVerse && (
                    <motion.div variants={cardVariants} className="col-span-2 z-10">
                      <div
                        onClick={() => {
                          if (isEditMode) return;
                          navigateTo('yasin');
                        }}
                        className="p-3.5 rounded-[22px] glass-card cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 text-left min-w-0">
                          <GlassIconBadge size="sm" accent>
                            <span className="font-extrabold text-xs">{lastYasinVerse}</span>
                          </GlassIconBadge>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                              Lanjutkan Bacaan Yasin
                            </span>
                            <p
                              className="text-[10.5px] font-medium mt-0.5 leading-none truncate"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              Ayat terakhir ditandai: Ayat {lastYasinVerse}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isEditMode) return;
                            navigateTo('yasin');
                          }}
                          className="bg-gradient-blue-active text-white font-extrabold text-[10.5px] py-1.5 px-3.5 rounded-full active:scale-95 transition-transform shadow-glow-blue cursor-pointer shrink-0"
                        >
                          Baca
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {widgetLayout.right.map((id) => renderEditableWidget(id, 'right'))}
                </div>
              </div>

              {/* BOTTOM FULL-WIDTH / RUANG HAJAT WIDGET ZONE */}
              {widgetLayout.bottom.length > 0 && (
                <div className="mt-5 md:mt-6 relative z-10">
                  {hasBottomHajat && (
                    <div className="flex items-center justify-between mb-3 px-0.5">
                      <h3 className="font-extrabold text-sm tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        Ruang Hajat
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditMode) return;
                          navigateTo('ruang-hajat');
                        }}
                        className="text-[11px] font-bold cursor-pointer"
                        style={{ color: 'var(--text-accent)' }}
                      >
                        Lihat Semua
                      </button>
                    </div>
                  )}

                  <div className={`grid grid-cols-2 sm:grid-cols-4 ${zoneGapClass} items-stretch`}>
                    {widgetLayout.bottom.map((id) => renderEditableWidget(id, 'bottom'))}
                  </div>
                </div>
              )}

              {/* Empty state safeguard if user removes every single widget */}
              {isAllEmpty && (
                <div className="mt-6 p-6 rounded-[24px] glass-card flex flex-col items-center text-center gap-3 relative z-10">
                  <p className="text-[14px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Belum ada widget di Beranda
                  </p>
                  <p className="text-[12px] font-medium max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                    Tambahkan widget pilihanmu atau kembalikan tampilan Beranda seperti semula.
                  </p>
                  <div className="flex items-center gap-2.5 mt-1 flex-wrap justify-center">
                    <button
                      type="button"
                      onClick={handleOpenAddWidget}
                      className="h-10 px-4 rounded-full bg-gradient-blue-active text-white text-[12px] font-bold shadow-glow-blue inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                    >
                      <Plus className="w-4 h-4" strokeWidth={2.4} />
                      <span>Tambah Widget</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDefaultWidgets}
                      className="h-10 px-4 rounded-full glass-subtle text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.3} />
                      <span>Atur seperti semula</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Edit Mode: "+ Tambah Widget Lainnya" button with saved widget count indicator */}
              {isEditMode && hasHiddenWidgets && !isAllEmpty && (() => {
                const activeSet = new Set(activeWidgetIds);
                const savedIdSet = new Set<HomeWidgetId>();
                savedRemovedWidgets.forEach((rec) => {
                  if (!activeSet.has(rec.id)) savedIdSet.add(rec.id);
                });
                HOME_WIDGET_CATALOG.forEach((w) => {
                  if (DEFAULT_WIDGET_ID_SET.has(w.id) && !activeSet.has(w.id)) {
                    savedIdSet.add(w.id);
                  }
                });
                const savedCount = savedIdSet.size;

                return (
                  <div className="mt-5 flex justify-center relative z-20 hw-card-pop-in">
                    <button
                      type="button"
                      onClick={handleOpenAddWidget}
                      className="w-full max-w-sm h-12 px-4 rounded-[20px] glass-card border-dashed flex items-center justify-center gap-2 text-[12.5px] font-extrabold tracking-tight cursor-pointer transition-transform active:scale-[0.98]"
                      style={{
                        color: 'var(--text-accent)',
                        borderColor: 'var(--glass-border-accent)',
                      }}
                    >
                      <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                      <span>Tambah Widget Lainnya</span>
                      {savedCount > 0 && (
                        <span
                          className="ml-0.5 px-2 py-0.5 rounded-full text-[10.5px] font-extrabold"
                          style={{
                            background: 'var(--primary-soft)',
                            color: 'var(--text-accent)',
                          }}
                        >
                          {savedCount} tersimpan
                        </span>
                      )}
                    </button>
                  </div>
                );
              })()}

              {/* Lightweight Floating Drag Overlay (moved directly via DOM translate3d) */}
              {activeDrag && (
                <div
                  ref={overlayRef}
                  aria-hidden="true"
                  className="fixed top-0 left-0 z-[75] pointer-events-none rounded-[22px]"
                  style={{
                    width: `${activeDrag.width}px`,
                    height: `${activeDrag.height}px`,
                    transform: `translate3d(${activeDrag.initialLeft}px, ${activeDrag.initialTop}px, 0) scale(1.03)`,
                    boxShadow: isDarkMode
                      ? '0 22px 44px rgba(0, 0, 0, 0.55), 0 0 0 1.5px rgba(147, 197, 253, 0.45)'
                      : '0 22px 44px rgba(15, 23, 42, 0.18), 0 0 0 1.5px var(--primary-glow)',
                    willChange: 'transform',
                  }}
                >
                  <div className="w-full h-full pointer-events-none opacity-[0.96]">
                    {renderWidgetContent(activeDrag.widgetId)}
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </div>

      {/* Floating Edit Mode Header Card ("Atur seperti semula? | OK") */}
      <HomeEditFloatingHeader
        isOpen={isEditMode}
        isDarkMode={isDarkMode}
        layout={widgetLayout}
        justReset={justResetLayout}
        onResetDefault={handleResetDefaultWidgets}
        onDone={handleExitEditMode}
      />

      {/* Replace / Add Widget Bottom Sheet Picker */}
      <HomeWidgetPickerModal
        mode={pickerMode}
        targetWidgetId={replacingWidgetId}
        layout={widgetLayout}
        savedRemovedWidgets={savedRemovedWidgets}
        isDarkMode={isDarkMode}
        onSelect={handleSelectPickerWidget}
        onClose={() => {
          setPickerMode(null);
          setReplacingWidgetId(null);
        }}
      />
    </motion.div>
  );
}

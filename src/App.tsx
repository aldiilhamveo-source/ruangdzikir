import React, { useState, useEffect, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import { Home, Heart, BookOpen, User } from 'lucide-react';
import { usePerformanceConfig } from './performance';
import { usePWAInstall } from './hooks/usePWAInstall';
import Splash from './components/Splash';
import Onboarding from './components/Onboarding';
import PwaInstallGate from './components/PwaInstallGate';
import { useLocalStorage } from './hooks/useLocalStorage';
import { ActiveTab } from './types/appTypes';

import HomeView from './components/HomeView';
import DzikirView from './components/DzikirView';
import TasbihView from './components/TasbihView';
import FavoritView from './components/FavoritView';
import RuangPribadiView from './components/RuangPribadiView';
import EditorCatatanView from './components/EditorCatatanView';
import ProfilView from './components/ProfilView';
import DoaDetailView from './components/DoaDetailView';
import RuangHajatView from './components/RuangHajatView';
import SetelahSholatGuideView from './components/SetelahSholatGuideView';
import SuratYasinView from './components/SuratYasinView';
import SuratWaqiahView from './components/SuratWaqiahView';
import CustomDoaView from './components/CustomDoaView';
import BacaCustomDoaView from './components/BacaCustomDoaView';
import RiwayatPembaruanView from './components/RiwayatPembaruanView';
import AmalanMalamView from './components/AmalanMalamView';
import PesanDeveloperView from './components/PesanDeveloperView';
import KiblatView from './components/KiblatView';
import QadhaShalatView from './components/QadhaShalatView';
import RuangHatiView from './components/ruangHati/RuangHatiView';
import { RuangHatiLiquidTransition } from './components/ruangHati/RuangHatiLiquidTransition';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import DailyDzikirReminderModal from './components/DailyDzikirReminderModal';
import BaqarahNightReminderModal from './components/BaqarahNightReminderModal';
import RuangHatiPromoModal from './components/RuangHatiPromoModal';
import { getDailyReminderData, isRizqReminderEnabled, isNightReminderEnabled } from './utils/dailyReminder';
import { shouldTriggerBaqarahReminder } from './utils/baqarahNightReminder';
import { allDoaData } from './data/doaData';
import { getRuangHatiSoundEnabled, unlockRuangHatiAudio } from './utils/ruangHatiAudio';
import { stopProgressiveAmbient } from './utils/ruangHatiProcessingAudio';
import { velvetAudioEngine } from './utils/velvetAudioEngine';
import { EmotionId } from './data/ruangHatiContextEngine';
import { applySystemStatusBarColor, getAppThemeTopHex } from './utils/statusBarColor';

export default function App() {
  const perfConfig = usePerformanceConfig();
  const motionReducedMode =
    perfConfig.reducedMotion || perfConfig.tier === 'minimal' ? 'always' : 'user';
  const { isStandalone } = usePWAInstall();
  const [previewBypassed, setPreviewBypassed] = useState(false);
  const [hasSeenSplash, setHasSeenSplash] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useLocalStorage('ruangDzikir_onboardingCompleted', false);
  const [hasSeenRuangHatiPromo, setHasSeenRuangHatiPromo] = useLocalStorage<boolean>('ruangDzikir_seenRuangHatiPromo_v1', false);
  const [userName, setUserName] = useLocalStorage('ruangDzikir_userName', 'Aldi');
  const [themeColor, setThemeColor] = useLocalStorage<'blue' | 'pink'>('themeColor', 'blue');
  const [themeMode, setThemeMode] = useLocalStorage<'light' | 'dark' | 'auto'>('ruangDzikir_themeMode', 'auto');
  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [ruangHatiStage, setRuangHatiStage] = useState<'closed' | 'entering' | 'open' | 'exiting'>('closed');
  const [ruangHatiTransitionActive, setRuangHatiTransitionActive] = useState<boolean>(false);
  const [ruangHatiTransitionRunId, setRuangHatiTransitionRunId] = useState<number>(0);
  const [ruangHatiTransitionDirection, setRuangHatiTransitionDirection] = useState<'forward' | 'reverse'>('forward');
  const [ruangHatiExitMood, setRuangHatiExitMood] = useState<EmotionId | null>(null);
  const ruangHatiPortalRef = useRef<HTMLDivElement | null>(null);
  const ruangHatiStageRef = useRef(ruangHatiStage);
  ruangHatiStageRef.current = ruangHatiStage;
  const ruangHatiDirectionRef = useRef(ruangHatiTransitionDirection);
  ruangHatiDirectionRef.current = ruangHatiTransitionDirection;

  const isEmbeddedPreview = (() => {
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname;
    const isDevHost = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app');
    if (!isDevHost) return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const queryTheme = params.get('theme');
      if (queryTheme === 'pink' || queryTheme === 'blue') {
        setThemeColor(queryTheme);
      }
    } catch {
      // Ignore query parse error
    }
  }, []);

  useEffect(() => {
    return () => {
      velvetAudioEngine.disposeImmediate();
    };
  }, []);
  const [selectedGlobalDoaId, setSelectedGlobalDoaId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedNoteIdForEditor, setSelectedNoteIdForEditor] = useState<string | null>(null);
  const navStackRef = useRef<
    Array<{
      tab: ActiveTab;
      doaId: string | null;
      category: string | null;
      noteId: string | null;
    }>
  >([]);

  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setSystemIsDark(e.matches);
    };

    setSystemIsDark(mediaQuery.matches);

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange);
    } else if ((mediaQuery as any).addListener) {
      (mediaQuery as any).addListener(handleMediaChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleMediaChange);
      } else if ((mediaQuery as any).removeListener) {
        (mediaQuery as any).removeListener(handleMediaChange);
      }
    };
  }, []);

  const isDarkMode = themeMode === 'dark' || (themeMode === 'auto' && systemIsDark);

  const [nightReminderEnabled, setNightReminderEnabled] = useLocalStorage<boolean>('ruangDzikir_nightReminderEnabled', true);
  const [rizqReminderEnabled, setRizqReminderEnabled] = useLocalStorage<boolean>('ruangDzikir_rizqReminderEnabled', true);

  const [showDailyReminder, setShowDailyReminder] = useState<boolean>(() => {
    if (!isRizqReminderEnabled()) return false;
    const reminder = getDailyReminderData();
    return !reminder.completed && reminder.count < 9;
  });

  const [showBaqarahReminder, setShowBaqarahReminder] = useState<boolean>(() => {
    if (!isNightReminderEnabled()) return false;
    const dailyReminder = getDailyReminderData();
    const isDailyActive = isRizqReminderEnabled() && !dailyReminder.completed && dailyReminder.count < 9;
    if (isDailyActive) {
      return false;
    }
    return shouldTriggerBaqarahReminder();
  });

  const [reminderSnoozed, setReminderSnoozed] = useState<boolean>(false);

  const handleCloseDailyReminder = () => {
    setShowDailyReminder(false);
    if (nightReminderEnabled && !reminderSnoozed && activeTab !== 'tasbih' && shouldTriggerBaqarahReminder()) {
      setTimeout(() => {
        setShowBaqarahReminder(true);
      }, 250);
    }
  };

  const handleSnoozeDailyReminder = () => {
    setReminderSnoozed(true);
    setShowDailyReminder(false);
  };

  const handleSnoozeBaqarahReminder = () => {
    setReminderSnoozed(true);
    setShowBaqarahReminder(false);
  };

  useEffect(() => {
    if (!rizqReminderEnabled) setShowDailyReminder(false);
  }, [rizqReminderEnabled]);

  useEffect(() => {
    if (!nightReminderEnabled) setShowBaqarahReminder(false);
  }, [nightReminderEnabled]);

  useEffect(() => {
    const checkNightReminder = () => {
      if (!nightReminderEnabled || reminderSnoozed || activeTab === 'tasbih') return;
      if (!showDailyReminder && !showBaqarahReminder && shouldTriggerBaqarahReminder()) {
        setShowBaqarahReminder(true);
      }
    };

    const intervalId = setInterval(checkNightReminder, 15000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkNightReminder();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [showDailyReminder, showBaqarahReminder, nightReminderEnabled, reminderSnoozed, activeTab]);

  const [isBottomNavCompact, setIsBottomNavCompact] = useState(false);
  const scrollTopRef = React.useRef(0);

  useEffect(() => {
    const handleUrlDeepLink = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        const catParam = params.get('cat');

        if (tabParam) {
          if (tabParam === 'ruang-hati') {
            setRuangHatiStage('open');
            setRuangHatiTransitionActive(false);
          } else {
            setActiveTab(tabParam as ActiveTab);
          }
          setSelectedGlobalDoaId(null);
          if (catParam) {
            setSelectedCategory(catParam);
          }
        }
      } catch (err) {
        console.error('[DeepLink] Failed to parse URL search parameters:', err);
      }
    };

    handleUrlDeepLink();

    const handleSWMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'navigate' && event.data.url) {
        try {
          const parsedUrl = new URL(event.data.url, window.location.origin);
          const tabParam = parsedUrl.searchParams.get('tab');
          const catParam = parsedUrl.searchParams.get('cat');

          if (tabParam) {
            setActiveTab(tabParam as ActiveTab);
            setSelectedGlobalDoaId(null);
            if (catParam) setSelectedCategory(catParam);
          } else {
            const pathname = parsedUrl.pathname;
            if (pathname === '/setelah-sholat') {
              setActiveTab('setelah-sholat');
              setSelectedGlobalDoaId(null);
            } else if (pathname === '/baca-custom-doa') {
              setActiveTab('baca-custom-doa');
              setSelectedGlobalDoaId(null);
            } else if (pathname === '/dzikir') {
              setActiveTab('dzikir');
              setSelectedGlobalDoaId(null);
            }
          }
        } catch (e) {
          console.error('[DeepLink] Error executing service worker navigation prompt:', e);
        }
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSWMessage);
      return () => {
        navigator.serviceWorker.removeEventListener('message', handleSWMessage);
      };
    }
  }, []);

  useEffect(() => {
    setIsBottomNavCompact(false);
    scrollTopRef.current = 0;
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [activeTab]);

  const updateCompactNavFromScroll = (currentScrollTop: number, maxScroll: number) => {
    if (currentScrollTop <= 16) {
      setIsBottomNavCompact((prev) => (prev ? false : prev));
      scrollTopRef.current = Math.max(0, currentScrollTop);
      return;
    }

    // Ignore rubber-band bounce at the very bottom edge
    if (maxScroll > 0 && currentScrollTop >= maxScroll - 4) {
      scrollTopRef.current = currentScrollTop;
      return;
    }

    const diff = currentScrollTop - scrollTopRef.current;

    if (diff > 18 && currentScrollTop > 48) {
      setIsBottomNavCompact((prev) => (prev ? prev : true));
      scrollTopRef.current = currentScrollTop;
    } else if (diff < -14) {
      setIsBottomNavCompact((prev) => (prev ? false : prev));
      scrollTopRef.current = currentScrollTop;
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onWindowScroll = () => {
      const currentScrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      updateCompactNavFromScroll(currentScrollTop, maxScroll);
    };
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWindowScroll);
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    updateCompactNavFromScroll(el.scrollTop, Math.max(0, el.scrollHeight - el.clientHeight));
  };

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', themeColor);
    root.setAttribute('data-mode', isDarkMode ? 'dark' : 'light');

    if (isDarkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }

    if (themeColor === 'pink') {
      root.classList.add('theme-pink');
      root.classList.remove('theme-blue');
    } else {
      root.classList.add('theme-blue');
      root.classList.remove('theme-pink');
    }

    const themeHex = getAppThemeTopHex(themeColor, isDarkMode);

    const manifestFile = themeColor === 'pink' ? '/manifest-pink.json' : '/manifest-blue.json';
    const iconFile = themeColor === 'pink' ? '/icon-pink-192.svg' : '/icon-192.svg';
    const appleIconFile = themeColor === 'pink' ? '/apple-touch-icon-pink.png' : '/apple-touch-icon.png';

    if (ruangHatiStage === 'closed') {
      applySystemStatusBarColor(themeHex);
    }
    const manifestLink = document.getElementById('pwa-manifest');
    if (manifestLink) manifestLink.setAttribute('href', manifestFile);
    const faviconLink = document.getElementById('app-favicon');
    if (faviconLink) faviconLink.setAttribute('href', iconFile);
    const touchIconLink = document.getElementById('apple-touch-icon');
    if (touchIconLink) touchIconLink.setAttribute('href', appleIconFile);
  }, [themeColor, isDarkMode, activeTab, selectedGlobalDoaId, ruangHatiStage]);

  useEffect(() => {
    if (!window.history.state) {
      window.history.replaceState({ tab: 'beranda', doaId: null, category: null }, '', window.location.href);
    }

    const handlePopState = (event: PopStateEvent) => {
      if (event.state) {
        if (event.state.tab === 'ruang-hati') {
          setRuangHatiStage('open');
          setRuangHatiTransitionActive(false);
          return;
        }
        const wasOpen = ruangHatiStageRef.current === 'open';
        setActiveTab(event.state.tab || 'beranda');
        setSelectedGlobalDoaId(event.state.doaId || null);
        setSelectedCategory(event.state.category || null);
        setSelectedNoteIdForEditor(event.state.noteId || null);
        if (wasOpen) {
          stopProgressiveAmbient(0.7, { includeSfx: true, includeResolving: true });
          setRuangHatiStage('exiting');
          setRuangHatiTransitionDirection('reverse');
          setRuangHatiTransitionRunId((n) => n + 1);
          setRuangHatiTransitionActive(true);
        } else {
          setRuangHatiStage('closed');
          setRuangHatiTransitionActive(false);
        }
      } else {
        const wasOpen = ruangHatiStageRef.current === 'open';
        setActiveTab('beranda');
        setSelectedGlobalDoaId(null);
        setSelectedCategory(null);
        setSelectedNoteIdForEditor(null);
        if (wasOpen) {
          stopProgressiveAmbient(0.7, { includeSfx: true, includeResolving: true });
          setRuangHatiStage('exiting');
          setRuangHatiTransitionDirection('reverse');
          setRuangHatiTransitionRunId((n) => n + 1);
          setRuangHatiTransitionActive(true);
        } else {
          setRuangHatiStage('closed');
          setRuangHatiTransitionActive(false);
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (!isStandalone && !previewBypassed) {
    return (
      <MotionConfig reducedMotion={motionReducedMode}>
        <PwaInstallGate
          themeColor={themeColor}
          setThemeColor={setThemeColor}
          canBypassInEmbeddedPreview={isEmbeddedPreview}
          onBypassPreview={() => setPreviewBypassed(true)}
        />
      </MotionConfig>
    );
  }

  if (!hasSeenSplash) {
    return <Splash themeColor={themeColor} onComplete={() => setHasSeenSplash(true)} />;
  }

  if (!hasSeenOnboarding) {
    return (
      <Onboarding
        themeColor={themeColor}
        setThemeColor={setThemeColor}
        onComplete={(name, theme) => {
          setUserName(name);
          setThemeColor(theme);
          setHasSeenOnboarding(true);
        }}
      />
    );
  }

  const pushCurrentToStack = () => {
    const current = {
      tab: activeTab,
      doaId: selectedGlobalDoaId,
      category: selectedCategory,
      noteId: selectedNoteIdForEditor,
    };
    const last = navStackRef.current[navStackRef.current.length - 1];
    if (
      last &&
      last.tab === current.tab &&
      last.doaId === current.doaId &&
      last.category === current.category &&
      last.noteId === current.noteId
    ) {
      return;
    }
    navStackRef.current.push(current);
    if (navStackRef.current.length > 30) {
      navStackRef.current.shift();
    }
  };

  const openRuangHatiWithShapeTransition = (pushHistory: boolean = true) => {
    if (ruangHatiStageRef.current !== 'closed') return;
    if (pushHistory) {
      pushCurrentToStack();
      try {
        window.history.pushState(
          { tab: 'ruang-hati', doaId: null, category: null, noteId: null },
          '',
          window.location.href
        );
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }
    // Rotate to next session theme (Fajar Tenang -> Malam Teduh -> Angin Senja -> Embun Pagi)
    // with 2.0s intro chimes + 1.8s fade-in, locked until Prayer / Exit.
    if (getRuangHatiSoundEnabled()) {
      unlockRuangHatiAudio();
      velvetAudioEngine.enterRuangHatiSession();
    }

    // Pre-mount RuangHatiView underneath while keeping the current view visible,
    // and trigger the persistent forward portal Shape Transition immediately on Frame 0.
    setRuangHatiExitMood(null);
    setRuangHatiTransitionDirection('forward');
    setRuangHatiStage('entering');
    setRuangHatiTransitionRunId((n) => n + 1);
    setRuangHatiTransitionActive(true);
  };

  const handleCloseRuangHati = (exitingMood?: EmotionId | null) => {
    if (ruangHatiStageRef.current === 'exiting' || ruangHatiStageRef.current === 'closed') return;
    stopProgressiveAmbient(1.1, { includeSfx: true, includeResolving: true });
    if (navStackRef.current.length > 0) {
      const prev = navStackRef.current.pop()!;
      try {
        window.history.replaceState(prev, '', window.location.href);
      } catch {
        // Ignore history restrictions
      }
    }
    // Collapse live Ruang Hati back into center portal (Squircle -> 12-Scallop -> Diamond -> Circle -> Beranda)
    setRuangHatiExitMood(exitingMood ?? null);
    setRuangHatiTransitionDirection('reverse');
    setRuangHatiStage('exiting');
    setRuangHatiTransitionRunId((n) => n + 1);
    setRuangHatiTransitionActive(true);
  };

  const navigateTo = (tab: string, category: string | null = null, pushHistory: boolean = true) => {
    const nextTab = tab as ActiveTab;
    if (nextTab === 'ruang-hati') {
      openRuangHatiWithShapeTransition(pushHistory);
      return;
    }
    if (ruangHatiStageRef.current !== 'closed') {
      stopProgressiveAmbient(1.1, { includeSfx: true, includeResolving: true });
    }
    if (pushHistory) {
      pushCurrentToStack();
      try {
        window.history.pushState({ tab: nextTab, doaId: null, category, noteId: null }, '', window.location.href);
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }
    setRuangHatiStage('closed');
    setRuangHatiTransitionActive(false);
    setActiveTab(nextTab);
    setSelectedGlobalDoaId(null);
    setSelectedCategory(category);
    setSelectedNoteIdForEditor(null);
  };

  const handleOpenDoa = (id: string | null, pushHistory: boolean = true) => {
    if (pushHistory && id) {
      pushCurrentToStack();
      try {
        window.history.pushState({ tab: activeTab, doaId: id, category: selectedCategory, noteId: null }, '', window.location.href);
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }
    setSelectedGlobalDoaId(id);
  };

  const handleOpenNoteEditor = (noteId?: string | null, pushHistory: boolean = true) => {
    if (pushHistory) {
      pushCurrentToStack();
      try {
        window.history.pushState({ tab: 'editor-catatan', doaId: null, category: null, noteId: noteId || null }, '', window.location.href);
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }
    setSelectedNoteIdForEditor(noteId || null);
    setActiveTab('editor-catatan');
  };

  const handleSafeBack = (fallbackTab: string = 'beranda') => {
    while (navStackRef.current.length > 0) {
      const prev = navStackRef.current.pop()!;
      const isSameView =
        prev.tab === activeTab &&
        prev.doaId === selectedGlobalDoaId &&
        prev.category === selectedCategory &&
        prev.noteId === selectedNoteIdForEditor;
      if (!isSameView) {
        setActiveTab(prev.tab);
        setSelectedGlobalDoaId(prev.doaId);
        setSelectedCategory(prev.category);
        setSelectedNoteIdForEditor(prev.noteId);
        try {
          window.history.replaceState(prev, '', window.location.href);
        } catch {
          // Ignore history restrictions
        }
        return;
      }
    }

    const fallback = fallbackTab as ActiveTab;
    setActiveTab(fallback);
    setSelectedGlobalDoaId(null);
    setSelectedCategory(null);
    setSelectedNoteIdForEditor(null);
    try {
      window.history.replaceState({ tab: fallback, doaId: null, category: null, noteId: null }, '', window.location.href);
    } catch {
      // Ignore history restrictions
    }
  };

  const renderView = () => {
    if (selectedGlobalDoaId) {
      const doa = allDoaData.find((d) => d.id === selectedGlobalDoaId);
      if (doa) {
        return <DoaDetailView doa={doa} onBack={() => handleSafeBack('beranda')} />;
      }
    }

    switch (activeTab) {
      case 'beranda':
        return <HomeView navigateTo={navigateTo} openDoaDetail={handleOpenDoa} userName={userName} themeColor={themeColor} />;
      case 'dzikir':
        return <DzikirView navigateTo={navigateTo} openDoaDetail={handleOpenDoa} initialCategory={selectedCategory} />;
      case 'tasbih':
        return <TasbihView navigateTo={navigateTo} />;
      case 'ruang-pribadi':
      case 'feed':
        return (
          <RuangPribadiView
            themeColor={themeColor}
            isDark={isDarkMode}
            onOpenEditor={handleOpenNoteEditor}
            onBack={() => handleSafeBack('beranda')}
          />
        );
      case 'editor-catatan':
        return (
          <EditorCatatanView
            noteId={selectedNoteIdForEditor}
            onBack={() => handleSafeBack('ruang-pribadi')}
            themeColor={themeColor}
            isDark={isDarkMode}
          />
        );
      case 'favorit':
        return <FavoritView navigateTo={navigateTo} openDoaDetail={handleOpenDoa} onBack={() => handleSafeBack('beranda')} />;
      case 'profil':
        return (
          <ProfilView
            userName={userName}
            setUserName={setUserName}
            themeColor={themeColor}
            setThemeColor={setThemeColor}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            navigateTo={navigateTo}
            nightReminderEnabled={nightReminderEnabled}
            setNightReminderEnabled={setNightReminderEnabled}
            rizqReminderEnabled={rizqReminderEnabled}
            setRizqReminderEnabled={setRizqReminderEnabled}
          />
        );
      case 'ruang-hajat':
        return (
          <RuangHajatView
            onBack={() => handleSafeBack('beranda')}
            openDoaDetail={handleOpenDoa}
            initialCategory={selectedCategory}
          />
        );
      case 'setelah-sholat':
        return (
          <SetelahSholatGuideView
            onBack={() => handleSafeBack('beranda')}
            navigateTo={navigateTo}
            openDoaDetail={handleOpenDoa}
          />
        );
      case 'yasin':
        return <SuratYasinView onBack={() => handleSafeBack('beranda')} />;
      case 'waqiah':
        return <SuratWaqiahView onBack={() => handleSafeBack('beranda')} />;
      case 'custom-doa':
        return <CustomDoaView onBack={() => handleSafeBack('profil')} themeColor={themeColor} />;
      case 'baca-custom-doa':
        return <BacaCustomDoaView onBack={() => handleSafeBack('profil')} navigateTo={navigateTo} themeColor={themeColor} />;
      case 'riwayat-pembaruan':
        return <RiwayatPembaruanView onBack={() => handleSafeBack('profil')} themeColor={themeColor} />;
      case 'amalan-malam':
        return <AmalanMalamView onBack={() => handleSafeBack('beranda')} onOpenWaqiah={() => navigateTo('waqiah')} themeColor={themeColor} />;
      case 'pesan-developer':
        return (
          <PesanDeveloperView
            onBack={() => handleSafeBack('profil')}
            themeColor={themeColor}
            userName={userName}
            setUserName={setUserName}
            navigateTo={navigateTo}
          />
        );
      case 'kiblat':
        return <KiblatView onBack={() => handleSafeBack('beranda')} themeColor={themeColor} />;
      case 'qadha':
        return <QadhaShalatView onBack={() => handleSafeBack('beranda')} />;
      case 'ruang-hati':
      default:
        return <HomeView navigateTo={navigateTo} openDoaDetail={handleOpenDoa} userName={userName} themeColor={themeColor} />;
    }
  };

  const isRuangHatiMounted = ruangHatiStage !== 'closed';
  const isRuangHatiVisible = ruangHatiStage === 'open';
  const showRuangHatiPromo =
    !hasSeenRuangHatiPromo &&
    activeTab === 'beranda' &&
    !isRuangHatiMounted &&
    !selectedGlobalDoaId;

  const showBottomNav =
    !selectedGlobalDoaId &&
    ['beranda', 'dzikir', 'profil', 'ruang-pribadi', 'feed'].includes(activeTab);

  const isScrollLocked =
    !!selectedGlobalDoaId ||
    isRuangHatiVisible ||
    ['setelah-sholat', 'tasbih', 'custom-doa', 'baca-custom-doa', 'riwayat-pembaruan', 'amalan-malam', 'pesan-developer', 'kiblat', 'ruang-hati', 'qadha'].includes(activeTab);

  return (
    <MotionConfig reducedMotion={motionReducedMode}>
    <div
      className="app-root-shell flex flex-col relative select-none"
      style={{
        background: 'var(--app-bg)',
      }}
    >
      <PwaUpdateBanner />
      <RuangHatiPromoModal
        isOpen={showRuangHatiPromo}
        onTry={() => {
          setHasSeenRuangHatiPromo(true);
          openRuangHatiWithShapeTransition();
        }}
        onDismiss={() => setHasSeenRuangHatiPromo(true)}
      />
      <DailyDzikirReminderModal
        isOpen={showDailyReminder && !reminderSnoozed && activeTab !== 'tasbih' && !isRuangHatiMounted && !showRuangHatiPromo}
        onClose={handleCloseDailyReminder}
        onSnooze={handleSnoozeDailyReminder}
        themeColor={themeColor}
      />
      <BaqarahNightReminderModal
        isOpen={showBaqarahReminder && !reminderSnoozed && activeTab !== 'tasbih' && !isRuangHatiMounted && !showRuangHatiPromo}
        onClose={() => setShowBaqarahReminder(false)}
        onSnooze={handleSnoozeBaqarahReminder}
        themeColor={themeColor}
      />
      <div
        onScroll={isScrollLocked ? handleScroll : undefined}
        className={
          isScrollLocked
            ? 'fixed inset-0 flex flex-col overflow-hidden'
            : 'flex-1 w-full flex flex-col'
        }
        style={{
          background: isScrollLocked ? 'var(--app-bg)' : undefined,
          paddingLeft: 'env(safe-area-inset-left, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
      >
        {renderView()}
      </div>

      {/* Silky Soft Bottom Fade Scrim Under Floating Navigation */}
      {showBottomNav && (
        <div
          className={`bottom-nav-fade-scrim${isBottomNavCompact ? ' is-compact' : ''}`}
          aria-hidden="true"
        />
      )}

      {/* Floating Glass Pill Bottom Navigation (Beranda | Ruang Hati | [Tasbih Orb <-> Inline] | Dzikir | Profil) */}
      {showBottomNav && (
        <nav
          id="floating-bottom-nav"
          aria-label="Navigasi Utama"
          className={`fixed left-0 right-0 mx-auto glass-nav flex items-center justify-between z-40 floating-nav-morph${
            isBottomNavCompact ? ' is-compact' : ''
          }`}
          style={{
            bottom: isBottomNavCompact
              ? 'max(12px, env(safe-area-inset-bottom, 0px))'
              : 'max(16px, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <NavItem
            tab="beranda"
            activeTab={activeTab}
            setActiveTab={navigateTo}
            isCompact={isBottomNavCompact}
            label="Beranda"
            icon={(active: boolean) => (
              <Home className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.85} />
            )}
          />

          <NavItem
            tab="ruang-hati"
            activeTab={activeTab}
            setActiveTab={navigateTo}
            isCompact={isBottomNavCompact}
            label="Ruang Hati"
            icon={(active: boolean) => (
              <Heart className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.85} />
            )}
          />

          {/* Center Elevated Glowing Tasbih Button — morphs smoothly into inline icon on scroll down */}
          <NavItem
            tab="tasbih"
            activeTab={activeTab}
            setActiveTab={navigateTo}
            isCenter
            isCompact={isBottomNavCompact}
            label="Tasbih"
            icon={() => <TasbihOrbIconSvg className="nav-tasbih-svg" />}
          />

          <NavItem
            tab="dzikir"
            activeTab={activeTab}
            setActiveTab={navigateTo}
            isCompact={isBottomNavCompact}
            label="Dzikir"
            icon={(active: boolean) => (
              <BookOpen className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.85} />
            )}
          />

          <NavItem
            tab="profil"
            activeTab={activeTab}
            setActiveTab={navigateTo}
            isCompact={isBottomNavCompact}
            label="Profil"
            icon={(active: boolean) => (
              <User className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.85} />
            )}
          />
        </nav>
      )}
      {/* Persistent App-Level 3-Shape Portal Tunnel (forward opening & reverse closing portal to Beranda) */}
      <RuangHatiLiquidTransition
        active={ruangHatiTransitionActive}
        runId={ruangHatiTransitionRunId}
        direction={ruangHatiTransitionDirection}
        themeColor={themeColor}
        isDarkMode={isDarkMode}
        mood={ruangHatiTransitionDirection === 'reverse' ? ruangHatiExitMood : null}
        targetMood={ruangHatiTransitionDirection === 'forward' ? 'bahagia' : null}
        positionClass="fixed inset-0 z-[75]"
        portalTargetRef={ruangHatiPortalRef}
        onComplete={() => {
          if (ruangHatiDirectionRef.current === 'reverse') {
            setRuangHatiStage('closed');
            setRuangHatiExitMood(null);
          } else {
            setRuangHatiStage('open');
          }
          setRuangHatiTransitionActive(false);
        }}
      />

      {/* Live Pre-Rendered Ruang Hati Portal Layer (opens & collapses directly inside Shape 4 over Beranda) */}
      {isRuangHatiMounted && (
        <RuangHatiView
          onClose={handleCloseRuangHati}
          themeColor={themeColor}
          isDarkMode={isDarkMode}
          portalContainerRef={ruangHatiPortalRef}
          isPortalEntering={ruangHatiStage === 'entering' || ruangHatiStage === 'exiting'}
          isExiting={ruangHatiStage === 'exiting'}
          enteredViaShapeTransition={ruangHatiTransitionRunId > 0}
        />
      )}
    </div>
    </MotionConfig>
  );
}

function TasbihOrbIconSvg({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="9.8" r="6.2" stroke="currentColor" strokeWidth="1" opacity="0.34" />
      <circle cx="12" cy="3.6" r="1.3" fill="currentColor" />
      <circle cx="15.64" cy="4.78" r="1.3" fill="currentColor" />
      <circle cx="17.9" cy="7.88" r="1.3" fill="currentColor" />
      <circle cx="17.9" cy="11.72" r="1.3" fill="currentColor" />
      <circle cx="15.64" cy="14.82" r="1.3" fill="currentColor" />
      <ellipse cx="12" cy="16.1" rx="1.45" ry="1.8" fill="currentColor" />
      <circle cx="8.36" cy="14.82" r="1.3" fill="currentColor" />
      <circle cx="6.1" cy="11.72" r="1.3" fill="currentColor" />
      <circle cx="6.1" cy="7.88" r="1.3" fill="currentColor" />
      <circle cx="8.36" cy="4.78" r="1.3" fill="currentColor" />
      <path d="M12 17.9v3.1" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" opacity="0.92" />
      <path d="M11.6 18.2l-1.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.82" />
      <path d="M12.4 18.2l1.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.82" />
    </svg>
  );
}

function NavItem({ tab, activeTab, setActiveTab, icon, label, isCenter = false, isCompact = false }: any) {
  const isActive = activeTab === tab;

  if (isCenter) {
    return (
      <button
        type="button"
        onClick={() => setActiveTab(tab)}
        aria-label={label}
        className={`nav-tasbih-center-btn flex flex-col items-center justify-center cursor-pointer shrink-0 group${
          isCompact ? ' is-compact' : ''
        }`}
        style={{
          color: isCompact
            ? isActive
              ? 'var(--text-accent)'
              : 'var(--text-secondary)'
            : '#ffffff',
        }}
      >
        <div className="nav-tasbih-orb-shell relative flex items-center justify-center">
          <span className="nav-tasbih-orb nav-tasbih-orb-bg absolute inset-0 rounded-full pointer-events-none" aria-hidden="true" />
          <div className="nav-tasbih-icon-wrap relative z-10 flex items-center justify-center">
            {icon(isActive)}
          </div>
        </div>
        <span
          className={`nav-tasbih-label text-[10px] leading-none tracking-tight ${
            isActive ? 'font-bold' : 'font-medium'
          }`}
        >
          {label}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setActiveTab(tab)}
      className={`nav-side-btn relative flex flex-col items-center justify-center cursor-pointer active:scale-95${
        isCompact ? ' is-compact' : ''
      }`}
      style={{
        color: isActive ? 'var(--text-accent)' : 'var(--text-secondary)',
      }}
    >
      <div className={`nav-side-icon ${isActive ? 'drop-shadow-[0_0_8px_var(--primary-glow)]' : ''}`}>
        {icon(isActive)}
      </div>
      <span className={`nav-side-label text-[9.5px] leading-none tracking-tight whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
        {label}
      </span>
    </button>
  );
}

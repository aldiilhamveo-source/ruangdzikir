export type HomeWidgetId =
  // Left / primary widgets
  | 'prayer-schedule'
  | 'hijri-calendar'
  | 'habits'
  | 'dynamic-context'
  // Individual square quick-menu tiles (previously grouped as 'quick-menu')
  | 'quick-dynamic-time'
  | 'quick-yasin'
  | 'quick-setelah-sholat'
  | 'quick-asmaul-husna'
  // Full-width shortcut cards
  | 'shortcut-kiblat'
  | 'shortcut-amalan-malam'
  | 'shortcut-qadha'
  | 'shortcut-catatan'
  | 'shortcut-fatihah'
  // Individual Ruang Hajat square tiles (previously grouped as 'ruang-hajat')
  | 'hajat-rezeki'
  | 'hajat-ketenangan'
  | 'hajat-bicara'
  | 'hajat-ilmu'
  | 'hajat-ampunan'
  | 'hajat-keselamatan'
  | 'hajat-kemudahan'
  | 'hajat-dunia-akhirat'
  // Bonus swappable widgets
  | 'shortcut-waqiah'
  | 'shortcut-tasbih'
  | 'shortcut-sholat-sunnah'
  | 'shortcut-wudhu'
  | 'shortcut-doa-harian'
  | 'shortcut-dzikir-pagi-petang';

export type WidgetZone = 'left' | 'right' | 'bottom';
export type WidgetSize = 'full' | 'tile';

export interface HomeWidgetLayout {
  left: HomeWidgetId[];
  right: HomeWidgetId[];
  bottom: HomeWidgetId[];
}

export interface HomeWidgetMeta {
  id: HomeWidgetId;
  title: string;
  description: string;
  defaultZone: WidgetZone;
  size: WidgetSize;
  iconKey:
    | 'clock'
    | 'sparkles'
    | 'calendar'
    | 'check'
    | 'sun'
    | 'grid'
    | 'compass'
    | 'moon'
    | 'pen'
    | 'book-open'
    | 'heart'
    | 'book-marked'
    | 'tasbih'
    | 'hands'
    | 'droplets'
    | 'scroll'
    | 'sunrise'
    | 'coins'
    | 'message'
    | 'graduation'
    | 'shield'
    | 'globe'
    | 'rub-el-hizb';
}

export const QUICK_TILE_IDS: HomeWidgetId[] = [
  'quick-dynamic-time',
  'quick-yasin',
  'quick-setelah-sholat',
  'quick-asmaul-husna',
];

export const HAJAT_TILE_IDS: HomeWidgetId[] = [
  'hajat-rezeki',
  'hajat-ketenangan',
  'hajat-bicara',
  'hajat-ilmu',
  'hajat-ampunan',
  'hajat-keselamatan',
  'hajat-kemudahan',
  'hajat-dunia-akhirat',
];

export const DEFAULT_HOME_WIDGET_LAYOUT: HomeWidgetLayout = {
  left: ['prayer-schedule', 'hijri-calendar', 'habits', 'dynamic-context'],
  right: [
    'quick-dynamic-time',
    'quick-yasin',
    'quick-setelah-sholat',
    'quick-asmaul-husna',
    'shortcut-kiblat',
    'shortcut-amalan-malam',
    'shortcut-qadha',
    'shortcut-catatan',
    'shortcut-fatihah',
  ],
  bottom: [
    'hajat-rezeki',
    'hajat-ketenangan',
    'hajat-bicara',
    'hajat-ilmu',
    'hajat-ampunan',
    'hajat-keselamatan',
    'hajat-kemudahan',
    'hajat-dunia-akhirat',
  ],
};

export const HOME_WIDGET_CATALOG: HomeWidgetMeta[] = [
  {
    id: 'prayer-schedule',
    title: 'Jadwal Sholat',
    description: 'Waktu sholat harian & hitung mundur otomatis',
    defaultZone: 'left',
    size: 'full',
    iconKey: 'clock',
  },
  {
    id: 'hijri-calendar',
    title: 'Kalender Hijriah',
    description: 'Penanggalan Masehi dan Hijriah hari ini',
    defaultZone: 'left',
    size: 'full',
    iconKey: 'calendar',
  },
  {
    id: 'habits',
    title: 'Kebiasaanmu',
    description: 'Pelacak rutinitas dzikir & amalan harian',
    defaultZone: 'left',
    size: 'full',
    iconKey: 'check',
  },
  {
    id: 'dynamic-context',
    title: 'Rekomendasi Waktu',
    description: 'Dzikir dan amalan sesuai pagi, siang, sore, malam',
    defaultZone: 'left',
    size: 'full',
    iconKey: 'sun',
  },
  // Individual Quick Menu Tiles
  {
    id: 'quick-dynamic-time',
    title: 'Dzikir & Doa Waktu',
    description: 'Otomatis Pagi, Doa Pilihan, Petang & Doa Tidur',
    defaultZone: 'right',
    size: 'tile',
    iconKey: 'moon',
  },
  {
    id: 'quick-yasin',
    title: 'Surat Yasin',
    description: 'Bacaan lengkap Surah Yasin',
    defaultZone: 'right',
    size: 'tile',
    iconKey: 'book-marked',
  },
  {
    id: 'quick-setelah-sholat',
    title: 'Setelah Sholat',
    description: 'Panduan dzikir setelah sholat',
    defaultZone: 'right',
    size: 'tile',
    iconKey: 'check',
  },
  {
    id: 'quick-asmaul-husna',
    title: 'Asmaul Husna',
    description: '99 nama indah Allah',
    defaultZone: 'right',
    size: 'tile',
    iconKey: 'rub-el-hizb',
  },
  // Shortcut full-width cards
  {
    id: 'shortcut-kiblat',
    title: 'Arah Kiblat',
    description: "Kompas Ka'bah presisi sesuai lokasi GPS",
    defaultZone: 'right',
    size: 'full',
    iconKey: 'compass',
  },
  {
    id: 'shortcut-amalan-malam',
    title: 'Amalan Malam',
    description: 'Rutinitas sunnah sebelum tidur hingga Subuh',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'moon',
  },
  {
    id: 'shortcut-qadha',
    title: 'Qadha Shalat',
    description: 'Cicil shalat terlewat dengan tenang & teratur',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'hands',
  },
  {
    id: 'shortcut-catatan',
    title: 'Catatan Pribadi',
    description: 'Simpan refleksi doa & kutipan pribadi',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'pen',
  },
  {
    id: 'shortcut-fatihah',
    title: 'Surah Al-Fatihah',
    description: 'Pintasan cepat bacaan pembuka',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'book-open',
  },
  // Individual Ruang Hajat Tiles
  {
    id: 'hajat-rezeki',
    title: 'Rezeki',
    description: 'Doa pintu berkah',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'coins',
  },
  {
    id: 'hajat-ketenangan',
    title: 'Ketenangan',
    description: 'Jiwa lebih tentram',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'heart',
  },
  {
    id: 'hajat-bicara',
    title: 'Bicara',
    description: 'Lancar berkomunikasi',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'message',
  },
  {
    id: 'hajat-ilmu',
    title: 'Ilmu & Kecerdasan',
    description: 'Ilmu bermanfaat',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'graduation',
  },
  {
    id: 'hajat-ampunan',
    title: 'Ampunan',
    description: 'Rahmat & ampunan',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'sparkles',
  },
  {
    id: 'hajat-keselamatan',
    title: 'Keselamatan',
    description: 'Memohon perlindungan',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'shield',
  },
  {
    id: 'hajat-kemudahan',
    title: 'Kemudahan',
    description: 'Memudahkan hal sulit',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'compass',
  },
  {
    id: 'hajat-dunia-akhirat',
    title: 'Dunia Akhirat',
    description: 'Kebaikan & berkah',
    defaultZone: 'bottom',
    size: 'tile',
    iconKey: 'globe',
  },
  // Bonus swappable widgets
  {
    id: 'shortcut-waqiah',
    title: 'Surat Al-Waqiah',
    description: 'Bacaan lengkap 96 ayat beserta terjemahan',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'book-marked',
  },
  {
    id: 'shortcut-tasbih',
    title: 'Tasbih Digital',
    description: 'Penghitung dzikir tenang dengan target fleksibel',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'tasbih',
  },
  {
    id: 'shortcut-sholat-sunnah',
    title: 'Sholat Sunnah',
    description: 'Panduan Dhuha, Tahajud, Witir & Rawatib',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'hands',
  },
  {
    id: 'shortcut-wudhu',
    title: 'Panduan Wudhu',
    description: 'Urutan tata cara wudhu wajib & sunnah',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'droplets',
  },
  {
    id: 'shortcut-doa-harian',
    title: 'Kumpulan Doa',
    description: 'Daftar doa harian lengkap Arab, Latin & arti',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'scroll',
  },
  {
    id: 'shortcut-dzikir-pagi-petang',
    title: 'Dzikir Pagi & Petang',
    description: 'Rangkaian dzikir shahih pagi dan sore hari',
    defaultZone: 'right',
    size: 'full',
    iconKey: 'sunrise',
  },
];

const VALID_WIDGET_IDS = new Set<string>(HOME_WIDGET_CATALOG.map((w) => w.id));

export function getWidgetMeta(id: HomeWidgetId): HomeWidgetMeta {
  return HOME_WIDGET_CATALOG.find((w) => w.id === id) || HOME_WIDGET_CATALOG[0];
}

export function isHajatWidgetId(id: HomeWidgetId): boolean {
  return id.startsWith('hajat-');
}

/**
 * Sanitizes persisted widget layouts and automatically migrates legacy grouped IDs
 * ('quick-menu' and 'ruang-hajat') into individual square tile widgets.
 */
export function sanitizeWidgetLayout(raw: HomeWidgetLayout | null | undefined): HomeWidgetLayout {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_HOME_WIDGET_LAYOUT;
  }
  const seen = new Set<string>();
  const cleanZone = (arr: unknown): HomeWidgetId[] => {
    if (!Array.isArray(arr)) return [];
    const result: HomeWidgetId[] = [];
    const pushIfValid = (candidate: string) => {
      if (VALID_WIDGET_IDS.has(candidate) && !seen.has(candidate)) {
        seen.add(candidate);
        result.push(candidate as HomeWidgetId);
      }
    };
    for (const item of arr) {
      if (typeof item !== 'string') continue;
      if (item === 'quick-menu') {
        QUICK_TILE_IDS.forEach(pushIfValid);
      } else if (item === 'ruang-hajat') {
        HAJAT_TILE_IDS.forEach(pushIfValid);
      } else {
        pushIfValid(item);
      }
    }
    return result;
  };

  return {
    left: cleanZone(raw.left),
    right: cleanZone(raw.right),
    bottom: cleanZone(raw.bottom),
  };
}

export function getActiveWidgetIds(layout: HomeWidgetLayout): HomeWidgetId[] {
  return [...layout.left, ...layout.right, ...layout.bottom];
}

export function isDefaultWidgetLayout(layout: HomeWidgetLayout): boolean {
  const eq = (a: HomeWidgetId[], b: HomeWidgetId[]) =>
    a.length === b.length && a.every((v, idx) => v === b[idx]);
  return (
    eq(layout.left, DEFAULT_HOME_WIDGET_LAYOUT.left) &&
    eq(layout.right, DEFAULT_HOME_WIDGET_LAYOUT.right) &&
    eq(layout.bottom, DEFAULT_HOME_WIDGET_LAYOUT.bottom)
  );
}

export function removeWidgetFromLayout(
  layout: HomeWidgetLayout,
  targetId: HomeWidgetId
): HomeWidgetLayout {
  return {
    left: layout.left.filter((id) => id !== targetId),
    right: layout.right.filter((id) => id !== targetId),
    bottom: layout.bottom.filter((id) => id !== targetId),
  };
}

/**
 * Replaces `targetId` with `replacementId`.
 * If `replacementId` is already present elsewhere in the layout, cleanly swaps both positions.
 */
export function replaceOrSwapWidgetInLayout(
  layout: HomeWidgetLayout,
  targetId: HomeWidgetId,
  replacementId: HomeWidgetId
): HomeWidgetLayout {
  if (targetId === replacementId) return layout;

  const activeIds = getActiveWidgetIds(layout);
  const isAlreadyActive = activeIds.includes(replacementId);

  const mapZone = (list: HomeWidgetId[]): HomeWidgetId[] =>
    list.map((id) => {
      if (id === targetId) return replacementId;
      if (isAlreadyActive && id === replacementId) return targetId;
      return id;
    });

  return {
    left: mapZone(layout.left),
    right: mapZone(layout.right),
    bottom: mapZone(layout.bottom),
  };
}

export function findWidgetPosition(
  layout: HomeWidgetLayout,
  widgetId: HomeWidgetId
): { zone: WidgetZone; index: number } | null {
  const zones: WidgetZone[] = ['left', 'right', 'bottom'];
  for (const zone of zones) {
    const idx = layout[zone].indexOf(widgetId);
    if (idx !== -1) {
      return { zone, index: idx };
    }
  }
  return null;
}

/**
 * Moves `sourceId` to the position currently occupied by `targetId`
 * (supports reordering within the same zone AND moving across zones).
 */
export function moveWidgetToTarget(
  layout: HomeWidgetLayout,
  sourceId: HomeWidgetId,
  targetId: HomeWidgetId
): HomeWidgetLayout {
  if (sourceId === targetId) return layout;

  const sourcePos = findWidgetPosition(layout, sourceId);
  const targetPos = findWidgetPosition(layout, targetId);
  if (!sourcePos || !targetPos) return layout;

  const next: HomeWidgetLayout = {
    left: [...layout.left],
    right: [...layout.right],
    bottom: [...layout.bottom],
  };

  if (sourcePos.zone === targetPos.zone) {
    const list = next[sourcePos.zone];
    list.splice(sourcePos.index, 1);
    list.splice(targetPos.index, 0, sourceId);
    return next;
  }

  // Cross-zone move
  next[sourcePos.zone].splice(sourcePos.index, 1);
  next[targetPos.zone].splice(targetPos.index, 0, sourceId);
  return next;
}

export interface SavedRemovedWidget {
  id: HomeWidgetId;
  zone: WidgetZone;
  index: number;
}

export const DEFAULT_WIDGET_ID_SET = new Set<HomeWidgetId>([
  ...DEFAULT_HOME_WIDGET_LAYOUT.left,
  ...DEFAULT_HOME_WIDGET_LAYOUT.right,
  ...DEFAULT_HOME_WIDGET_LAYOUT.bottom,
]);

export function addWidgetToLayout(
  layout: HomeWidgetLayout,
  widgetId: HomeWidgetId,
  savedRecord?: SavedRemovedWidget
): HomeWidgetLayout {
  if (getActiveWidgetIds(layout).includes(widgetId)) return layout;

  const meta = getWidgetMeta(widgetId);
  const targetZone: WidgetZone = savedRecord?.zone || meta.defaultZone;
  const nextZoneList = [...layout[targetZone]];

  if (savedRecord && typeof savedRecord.index === 'number') {
    const clampedIndex = Math.max(0, Math.min(savedRecord.index, nextZoneList.length));
    nextZoneList.splice(clampedIndex, 0, widgetId);
  } else {
    // If it belongs to the default layout, try restoring near its original default index
    const defaultList = DEFAULT_HOME_WIDGET_LAYOUT[targetZone];
    const defaultIdx = defaultList.indexOf(widgetId);
    if (defaultIdx !== -1) {
      const clampedIndex = Math.max(0, Math.min(defaultIdx, nextZoneList.length));
      nextZoneList.splice(clampedIndex, 0, widgetId);
    } else {
      nextZoneList.push(widgetId);
    }
  }

  return {
    ...layout,
    [targetZone]: nextZoneList,
  };
}


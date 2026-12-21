/**
 * Ruang Hati — Local Rule-Based Dynamic Contextual Question Engine
 * 100% Offline, deterministic, zero AI API or external network calls.
 *
 * Modular Architecture:
 * - moodOptions        (Question 1: Emotional State)
 * - needMappings       (Question 2: Dynamic Needs keyed by Emotional State)
 * - intentionMappings  (Question 3: Dynamic Personal Intention keyed by Mood + Need)
 * - durationOptions    (Question 4: Consistent Available Duration)
 * - guideMappings      (Semantic bridge from dynamic answers to verified local practices)
 */

export type EmotionId =
  | 'bahagia'
  | 'sedih'
  | 'cemas'
  | 'lelah'
  | 'ingin-tenang'
  | 'gelisah'
  | 'bersyukur'
  | 'kesepian'
  | 'butuh-semangat'
  | 'kosong';

/** Dynamic contextual need IDs (depend on selected EmotionId) */
export type NeedId = string;

/** Dynamic contextual personal intention IDs (depend on EmotionId + NeedId) */
export type IntentionId = string;

export type DurationMinutes = 3 | 5 | 10 | 15;

/** Canonical practice scoring domains used to match curated verified Islamic practices */
export type CanonicalNeed =
  | 'menenangkan-pikiran'
  | 'memohon-ampun'
  | 'meminta-perlindungan'
  | 'memohon-kemudahan'
  | 'memperkuat-iman'
  | 'bersyukur'
  | 'menghadapi-kesulitan'
  | 'mendekatkan-diri';

export type CanonicalIntention =
  | 'diri-sendiri'
  | 'keluarga'
  | 'orang-tua'
  | 'seseorang'
  | 'masa-depan'
  | 'tidak-khusus';

export interface RuangHatiAnswers {
  emotion: EmotionId | null;
  need: NeedId | null;
  intention: IntentionId | null;
  duration: DurationMinutes | null;
}

export interface RuangHatiChoice<T extends string | number = string> {
  id: T;
  label: string;
}

export interface ContextualNeedChoice extends RuangHatiChoice<NeedId> {
  canonicalNeeds: CanonicalNeed[];
  /** Key pointing to an explicit Question 3 template in intentionMappings */
  intentionGroup: IntentionTemplateKey;
  /** Short natural phrase describing what the user is seeking (used in guide summary) */
  summaryFocus: string;
  /** Optional preferred opening practice id */
  preferredOpening?: 'tahmid-syukur' | 'sayyidul-istighfar' | 'istighfar-pembuka';
}

export interface ContextualNeedQuestionConfig {
  title: string;
  subtitle: string;
  choices: ReadonlyArray<ContextualNeedChoice>;
}

export interface ContextualIntentionChoice extends RuangHatiChoice<IntentionId> {
  canonicalIntention: CanonicalIntention;
  /** Optional extra practice ID guaranteed when this specific intention is chosen */
  guaranteedPracticeId?: string;
  /** Natural reflection sentence appended to the final guide introduction */
  intentionNote: string;
}

export interface ContextualIntentionQuestionConfig {
  title: string;
  subtitle: string;
  choices: ReadonlyArray<ContextualIntentionChoice>;
}

export interface RuangHatiQuestion {
  step: 0 | 1 | 2 | 3;
  field: keyof RuangHatiAnswers;
  title: string;
  subtitle: string;
  choices: ReadonlyArray<RuangHatiChoice<string | number>>;
}

export type IntentionTemplateKey =
  | 'berkah-siapa'
  | 'syukur-nikmat'
  | 'orang-tersayang'
  | 'sedih-hadapi'
  | 'serahkan-beban'
  | 'cemas-bagian'
  | 'perlindungan-siapa'
  | 'lelah-lepaskan'
  | 'munajat-hadirkan'
  | 'jeda-konteks'
  | 'gelisah-sumber'
  | 'semangat-langkah'
  | 'kesepian-sekitar';

/* ============================================================================
   1. QUESTION 1 — MOOD OPTIONS
   ============================================================================ */
export const moodOptions: ReadonlyArray<RuangHatiChoice<EmotionId>> = [
  { id: 'bahagia', label: 'Bahagia' },
  { id: 'sedih', label: 'Sedih' },
  { id: 'cemas', label: 'Sedang cemas' },
  { id: 'lelah', label: 'Lelah' },
  { id: 'ingin-tenang', label: 'Ingin tenang' },
  { id: 'gelisah', label: 'Merasa gelisah' },
  { id: 'bersyukur', label: 'Bersyukur' },
  { id: 'kesepian', label: 'Kesepian' },
  { id: 'butuh-semangat', label: 'Butuh semangat' },
  { id: 'kosong', label: 'Merasa kosong' },
];

export const QUESTION_1_META = {
  step: 0 as const,
  field: 'emotion' as const,
  title: 'Bagaimana keadaan hatimu hari ini?',
  subtitle: 'Ceritakan sedikit tentang apa yang sedang kamu rasakan.',
};

/* ============================================================================
   2. QUESTION 2 — DYNAMIC NEED MAPPINGS (KEYED BY EMOTIONAL STATE)
   ============================================================================ */
export const needMappings: Record<EmotionId, ContextualNeedQuestionConfig> = {
  bahagia: {
    title: 'Bagaimana kamu ingin menjaga perasaan ini?',
    subtitle: 'Ikat kebahagiaan hari ini dengan dzikir dan doa yang lembut.',
    choices: [
      {
        id: 'lebih-banyak-bersyukur',
        label: 'Lebih banyak bersyukur',
        canonicalNeeds: ['bersyukur', 'mendekatkan-diri'],
        intentionGroup: 'syukur-nikmat',
        summaryFocus: 'mengikat nikmat hari ini dengan syukur yang tulus',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'memohon-keberkahan',
        label: 'Memohon keberkahan',
        canonicalNeeds: ['bersyukur', 'memohon-kemudahan'],
        intentionGroup: 'berkah-siapa',
        summaryFocus: 'memohon keberkahan agar kebaikan ini terus bertumbuh',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'menjaga-keimanan',
        label: 'Menjaga keimanan',
        canonicalNeeds: ['memperkuat-iman', 'bersyukur'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'menjaga keteguhan hati dan iman di saat lapang',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'memperbanyak-kebaikan',
        label: 'Memperbanyak kebaikan',
        canonicalNeeds: ['bersyukur', 'memperkuat-iman'],
        intentionGroup: 'berkah-siapa',
        summaryFocus: 'memohon taufik agar kelapangan ini membawa lebih banyak kebaikan',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'memohon-kebahagiaan-keluarga',
        label: 'Memohon kebahagiaan untuk keluarga',
        canonicalNeeds: ['bersyukur', 'meminta-perlindungan'],
        intentionGroup: 'orang-tersayang',
        summaryFocus: 'mengalirkan kebahagiaan ini dalam doa untuk orang-orang tersayang',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'mendekatkan-diri-allah',
        label: 'Mendekatkan diri kepada Allah',
        canonicalNeeds: ['mendekatkan-diri', 'bersyukur'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'menjadikan rasa bahagia ini jalan untuk semakin dekat kepada Allah',
        preferredOpening: 'tahmid-syukur',
      },
    ],
  },

  sedih: {
    title: 'Apa yang paling kamu butuhkan saat ini?',
    subtitle: 'Tidak apa-apa merasa sedih. Pilih yang paling dekat dengan isi hatimu.',
    choices: [
      {
        id: 'menguatkan-hati',
        label: 'Menguatkan hati',
        canonicalNeeds: ['menghadapi-kesulitan', 'memperkuat-iman'],
        intentionGroup: 'sedih-hadapi',
        summaryFocus: 'menguatkan kembali hati yang sedang terasa berat',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-ketabahan',
        label: 'Memohon ketabahan',
        canonicalNeeds: ['menghadapi-kesulitan', 'mendekatkan-diri'],
        intentionGroup: 'serahkan-beban',
        summaryFocus: 'memohon kelapangan dada dan kesabaran yang meneduhkan',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'menenangkan-perasaan',
        label: 'Menenangkan perasaan',
        canonicalNeeds: ['menenangkan-pikiran', 'mendekatkan-diri'],
        intentionGroup: 'serahkan-beban',
        summaryFocus: 'meredakan sesak di dada secara perlahan melalui dzikir',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-pertolongan-allah',
        label: 'Memohon pertolongan Allah',
        canonicalNeeds: ['menghadapi-kesulitan', 'memohon-kemudahan'],
        intentionGroup: 'sedih-hadapi',
        summaryFocus: 'bersandar penuh pada pertolongan Allah Yang Maha Mendengar',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'belajar-menerima-keadaan',
        label: 'Belajar menerima keadaan',
        canonicalNeeds: ['menenangkan-pikiran', 'memohon-ampun'],
        intentionGroup: 'serahkan-beban',
        summaryFocus: 'melapangkan hati untuk menerima takdir dengan tenang dan ikhlas',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'menemukan-harapan-kembali',
        label: 'Menemukan harapan kembali',
        canonicalNeeds: ['memohon-kemudahan', 'memperkuat-iman'],
        intentionGroup: 'serahkan-beban',
        summaryFocus: 'menyalakan kembali harapan baik atas keluasan rahmat Allah',
        preferredOpening: 'istighfar-pembuka',
      },
    ],
  },

  cemas: {
    title: 'Apa yang ingin kamu rasakan setelah berdoa?',
    subtitle: 'Tarik napas pelan, lalu arahkan hatimu pada ketenangan yang kamu harapkan.',
    choices: [
      {
        id: 'hati-lebih-tenang',
        label: 'Hati lebih tenang',
        canonicalNeeds: ['menenangkan-pikiran', 'mendekatkan-diri'],
        intentionGroup: 'cemas-bagian',
        summaryFocus: 'meredakan kecemasan agar hati kembali teduh dan lapang',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'merasa-lebih-terlindungi',
        label: 'Merasa lebih terlindungi',
        canonicalNeeds: ['meminta-perlindungan', 'menenangkan-pikiran'],
        intentionGroup: 'perlindungan-siapa',
        summaryFocus: 'menghadirkan rasa aman di bawah penjagaan Allah',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'lebih-percaya-kepada-allah',
        label: 'Lebih percaya kepada Allah',
        canonicalNeeds: ['memperkuat-iman', 'menenangkan-pikiran'],
        intentionGroup: 'cemas-bagian',
        summaryFocus: 'menyerahkan hal-hal di luar kendalimu kepada Allah dengan tawakal',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-kemudahan',
        label: 'Memohon kemudahan',
        canonicalNeeds: ['memohon-kemudahan', 'menghadapi-kesulitan'],
        intentionGroup: 'cemas-bagian',
        summaryFocus: 'memohon agar urusan yang membuat cemas segera dimudahkan jalannya',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'lebih-kuat-hadapi-ketidakpastian',
        label: 'Lebih kuat menghadapi ketidakpastian',
        canonicalNeeds: ['menghadapi-kesulitan', 'memperkuat-iman'],
        intentionGroup: 'cemas-bagian',
        summaryFocus: 'memperkokoh keteguhan batin menghadapi hal yang belum pasti',
        preferredOpening: 'istighfar-pembuka',
      },
    ],
  },

  lelah: {
    title: 'Apa yang paling ingin kamu pulihkan?',
    subtitle: 'Berhenti sejenak tidak apa-apa. Pilih bagian yang paling butuh ruang istirahat.',
    choices: [
      {
        id: 'ketenangan-pikiran',
        label: 'Ketenangan pikiran',
        canonicalNeeds: ['menenangkan-pikiran', 'mendekatkan-diri'],
        intentionGroup: 'lelah-lepaskan',
        summaryFocus: 'mengistirahatkan pikiran yang terlalu penuh agar kembali hening',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'kekuatan-hati',
        label: 'Kekuatan hati',
        canonicalNeeds: ['menghadapi-kesulitan', 'memperkuat-iman'],
        intentionGroup: 'lelah-lepaskan',
        summaryFocus: 'memulihkan kembali kekuatan batin dengan bersandar kepada Allah',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'semangat-beribadah',
        label: 'Semangat beribadah',
        canonicalNeeds: ['mendekatkan-diri', 'memperkuat-iman'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'menumbuhkan kembali kelembutan dan semangat dalam beribadah',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'kesabaran-menghadapi-keadaan',
        label: 'Kesabaran menghadapi keadaan',
        canonicalNeeds: ['menghadapi-kesulitan', 'memohon-kemudahan'],
        intentionGroup: 'lelah-lepaskan',
        summaryFocus: 'memohon kesabaran dan keringanan atas tanggung jawab yang terasa berat',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'kedekatan-dengan-allah',
        label: 'Kedekatan dengan Allah',
        canonicalNeeds: ['mendekatkan-diri', 'memohon-ampun'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'kembali pulang dalam ketenangan dzikir dan munajat kepada Allah',
        preferredOpening: 'istighfar-pembuka',
      },
    ],
  },

  'ingin-tenang': {
    title: 'Ketenangan seperti apa yang sedang kamu cari?',
    subtitle: 'Hadirkan jeda yang lembut dari hiruk-pikuk hari ini.',
    choices: [
      {
        id: 'jeda-dari-kesibukan',
        label: 'Jeda sejenak dari kesibukan',
        canonicalNeeds: ['menenangkan-pikiran', 'mendekatkan-diri'],
        intentionGroup: 'jeda-konteks',
        summaryFocus: 'mengambil jeda yang teduh di tengah kesibukan hari',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'melapangkan-dada',
        label: 'Melapangkan dada dan pikiran',
        canonicalNeeds: ['menenangkan-pikiran', 'memohon-kemudahan'],
        intentionGroup: 'jeda-konteks',
        summaryFocus: 'melapangkan kembali dada dan menjernihkan pikiran',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-ampunan-keteduhan',
        label: 'Memohon ampunan & keteduhan',
        canonicalNeeds: ['memohon-ampun', 'menenangkan-pikiran'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'membersihkan hati melalui istighfar agar jiwa terasa lebih ringan',
        preferredOpening: 'sayyidul-istighfar',
      },
      {
        id: 'merasa-dijaga-allah',
        label: 'Merasa tenang dalam penjagaan Allah',
        canonicalNeeds: ['meminta-perlindungan', 'mendekatkan-diri'],
        intentionGroup: 'perlindungan-siapa',
        summaryFocus: 'menyerahkan hari ini sepenuhnya dalam penjagaan Allah',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'berdzikir-dengan-khusyuk',
        label: 'Berdzikir pelan dengan lebih khusyuk',
        canonicalNeeds: ['mendekatkan-diri', 'bersyukur'],
        intentionGroup: 'jeda-konteks',
        summaryFocus: 'menikmati alunan dzikir secara perlahan tanpa terburu-buru',
        preferredOpening: 'tahmid-syukur',
      },
    ],
  },

  gelisah: {
    title: 'Apa yang paling ingin kamu redakan saat ini?',
    subtitle: 'Perlahan urai rasa tidak nyaman di dalam dada satu per satu.',
    choices: [
      {
        id: 'pikiran-yang-ramai',
        label: 'Pikiran yang terus berputar',
        canonicalNeeds: ['menenangkan-pikiran', 'mendekatkan-diri'],
        intentionGroup: 'gelisah-sumber',
        summaryFocus: 'menenangkan pikiran yang terasa terlalu ramai dan sulit berhenti',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'rasa-khawatir-berlebihan',
        label: 'Rasa khawatir yang mengganggu',
        canonicalNeeds: ['meminta-perlindungan', 'menenangkan-pikiran'],
        intentionGroup: 'gelisah-sumber',
        summaryFocus: 'mengganti rasa khawatir dengan ketenangan tawakal kepada Allah',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-kejelasan-arah',
        label: 'Memohon ketenangan dan kejelasan',
        canonicalNeeds: ['memohon-kemudahan', 'memperkuat-iman'],
        intentionGroup: 'cemas-bagian',
        summaryFocus: 'memohon kelapangan hati dan petunjuk atas hal yang sedang dipikirkan',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-ampun-ketenangan',
        label: 'Memohon ampunan agar hati lega',
        canonicalNeeds: ['memohon-ampun', 'menenangkan-pikiran'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'melegakan batin lewat istighfar dan permohonan ampun yang tulus',
        preferredOpening: 'sayyidul-istighfar',
      },
      {
        id: 'kembali-merasa-aman',
        label: 'Kembali merasa aman bersama Allah',
        canonicalNeeds: ['meminta-perlindungan', 'mendekatkan-diri'],
        intentionGroup: 'perlindungan-siapa',
        summaryFocus: 'menghadirkan kembali rasa aman di bawah lindungan Allah',
        preferredOpening: 'istighfar-pembuka',
      },
    ],
  },

  bersyukur: {
    title: 'Bagaimana kamu ingin mengungkapkan syukur hari ini?',
    subtitle: 'Syukur yang diucapkan dengan tenang akan memperdalam nikmat di dalam hati.',
    choices: [
      {
        id: 'memuji-allah-atas-nikmat',
        label: 'Memuji Allah atas nikmat hari ini',
        canonicalNeeds: ['bersyukur', 'mendekatkan-diri'],
        intentionGroup: 'syukur-nikmat',
        summaryFocus: 'memuji Allah atas segala kebaikan yang masih hadir hari ini',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'memohon-nikmat-tetap-berkah',
        label: 'Memohon agar nikmat ini terus berkah',
        canonicalNeeds: ['bersyukur', 'memohon-kemudahan'],
        intentionGroup: 'berkah-siapa',
        summaryFocus: 'memohon keberkahan agar nikmat yang diterima membawa kebaikan jangka panjang',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'mendoakan-orang-yang-disayangi',
        label: 'Mendoakan orang-orang yang aku sayangi',
        canonicalNeeds: ['bersyukur', 'meminta-perlindungan'],
        intentionGroup: 'orang-tersayang',
        summaryFocus: 'berbagi kebaikan syukur lewat doa tulus bagi orang tersayang',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'menjaga-hati-tetap-rendah',
        label: 'Menjaga hati tetap rendah dan istiqamah',
        canonicalNeeds: ['memperkuat-iman', 'bersyukur'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'memohon agar hati selalu terjaga dalam kerendahan hati dan istiqamah',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'memperindah-ibadah',
        label: 'Memohon kekuatan untuk memperindah ibadah',
        canonicalNeeds: ['mendekatkan-diri', 'bersyukur'],
        intentionGroup: 'syukur-nikmat',
        summaryFocus: 'mewujudkan rasa syukur dalam dzikir dan ibadah yang lebih baik',
        preferredOpening: 'tahmid-syukur',
      },
    ],
  },

  kesepian: {
    title: 'Apa yang ingin kamu temukan dalam perjalanan ini?',
    subtitle: 'Di ruang yang hening ini, ingatlah bahwa Allah selalu dekat mendengar setiap bisikan hatimu.',
    choices: [
      {
        id: 'merasakan-kedekatan-allah',
        label: 'Merasakan kedekatan dengan Allah',
        canonicalNeeds: ['mendekatkan-diri', 'menenangkan-pikiran'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'menghadirkan rasa ditemani oleh kedekatan dan kasih sayang Allah',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'menguatkan-hati-sendiri',
        label: 'Menguatkan hati',
        canonicalNeeds: ['menghadapi-kesulitan', 'memperkuat-iman'],
        intentionGroup: 'serahkan-beban',
        summaryFocus: 'menguatkan hati agar tetap tegar meski sedang merasa sendiri',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'mendoakan-orang-tersayang',
        label: 'Mendoakan orang tersayang',
        canonicalNeeds: ['mendekatkan-diri', 'bersyukur'],
        intentionGroup: 'orang-tersayang',
        summaryFocus: 'mengubah rasa rindu dan sepi menjadi doa hangat bagi orang tersayang',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-teman-lingkungan-baik',
        label: 'Memohon teman dan lingkungan yang baik',
        canonicalNeeds: ['memohon-kemudahan', 'mendekatkan-diri'],
        intentionGroup: 'kesepian-sekitar',
        summaryFocus: 'memohon dipertemukan dengan lingkungan dan sahabat yang membawa kebaikan',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'menemukan-ketenangan',
        label: 'Menemukan ketenangan',
        canonicalNeeds: ['menenangkan-pikiran', 'meminta-perlindungan'],
        intentionGroup: 'jeda-konteks',
        summaryFocus: 'menjadikan kesendirian ini ruang tenang yang menyejukkan jiwa',
        preferredOpening: 'istighfar-pembuka',
      },
    ],
  },

  'butuh-semangat': {
    title: 'Dorongan apa yang paling kamu perlukan hari ini?',
    subtitle: 'Mulai perlahan dari satu langkah kecil sambil memohon pertolongan Allah.',
    choices: [
      {
        id: 'kekuatan-melangkah-kembali',
        label: 'Kekuatan untuk melangkah kembali',
        canonicalNeeds: ['menghadapi-kesulitan', 'memperkuat-iman'],
        intentionGroup: 'semangat-langkah',
        summaryFocus: 'memperbarui daya dan keyakinan hati untuk melangkah lagi',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-kemudahan-urusan',
        label: 'Memohon kemudahan dalam urusan',
        canonicalNeeds: ['memohon-kemudahan', 'menghadapi-kesulitan'],
        intentionGroup: 'semangat-langkah',
        summaryFocus: 'memohon agar urusan dan ikhtiarmu hari ini dibukakan jalannya',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'melapangkan-pikiran-fokus',
        label: 'Melapangkan pikiran agar lebih fokus',
        canonicalNeeds: ['menenangkan-pikiran', 'memohon-kemudahan'],
        intentionGroup: 'semangat-langkah',
        summaryFocus: 'menjernihkan pikiran agar langkah terasa lebih ringan dan terarah',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'menumbuhkan-rasa-optimis',
        label: 'Menumbuhkan harapan dan optimisme',
        canonicalNeeds: ['memperkuat-iman', 'bersyukur'],
        intentionGroup: 'semangat-langkah',
        summaryFocus: 'menguatkan prasangka baik kepada pertolongan dan karunia Allah',
        preferredOpening: 'tahmid-syukur',
      },
      {
        id: 'perlindungan-dari-rasa-malas',
        label: 'Berlindung dari rasa lemah dan malas',
        canonicalNeeds: ['meminta-perlindungan', 'menghadapi-kesulitan'],
        intentionGroup: 'semangat-langkah',
        summaryFocus: 'memohon perlindungan dari kelemahan diri dan menumbuhkan tekad baru',
        preferredOpening: 'istighfar-pembuka',
      },
    ],
  },

  kosong: {
    title: 'Apa yang ingin perlahan kamu isi kembali?',
    subtitle: 'Hati yang terasa hampa sering kali hanya butuh jeda lembut untuk kembali tersambung.',
    choices: [
      {
        id: 'menghidupkan-kembali-hati',
        label: 'Menghidupkan kembali ketenangan hati',
        canonicalNeeds: ['mendekatkan-diri', 'menenangkan-pikiran'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'mengisi kembali ruang sunyi di dalam hati dengan keteduhan dzikir',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'meneguhkan-kembali-iman',
        label: 'Meneguhkan kembali iman',
        canonicalNeeds: ['memperkuat-iman', 'mendekatkan-diri'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'memohon keteguhan hati dan petunjuk langsung kepada Pemilik hati',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'memohon-ampunan-awal-baru',
        label: 'Memohon ampunan untuk memulai lagi',
        canonicalNeeds: ['memohon-ampun', 'mendekatkan-diri'],
        intentionGroup: 'munajat-hadirkan',
        summaryFocus: 'membersihkan hati lewat istighfar sebagai awal baru yang lembut',
        preferredOpening: 'sayyidul-istighfar',
      },
      {
        id: 'menemukan-makna-dan-arah',
        label: 'Menemukan kembali makna dan arah',
        canonicalNeeds: ['memperkuat-iman', 'memohon-kemudahan'],
        intentionGroup: 'serahkan-beban',
        summaryFocus: 'memohon petunjuk dan kebaikan yang Allah siapkan di langkah berikutnya',
        preferredOpening: 'istighfar-pembuka',
      },
      {
        id: 'sekadar-hadir-tenang',
        label: 'Sekadar hadir tenang bersama Allah',
        canonicalNeeds: ['mendekatkan-diri', 'menenangkan-pikiran'],
        intentionGroup: 'jeda-konteks',
        summaryFocus: 'duduk sejenak dengan tenang tanpa beban, cukup mengingat Allah',
        preferredOpening: 'istighfar-pembuka',
      },
    ],
  },
};

/* ============================================================================
   3. QUESTION 3 — DYNAMIC PERSONAL INTENTION MAPPINGS (MOOD + NEED)
   ============================================================================ */
export const intentionTemplates: Record<IntentionTemplateKey, ContextualIntentionQuestionConfig> = {
  // CASE A (e.g. Bahagia + Memohon keberkahan)
  'berkah-siapa': {
    title: 'Siapa yang ingin kamu sertakan dalam doa ini?',
    subtitle: 'Sertakan dirimu atau orang-orang yang ingin kamu doakan keberkahannya.',
    choices: [
      {
        id: 'diri-sendiri',
        label: 'Diri sendiri',
        canonicalIntention: 'diri-sendiri',
        intentionNote: 'Rangkaian ini diarahkan agar keberkahan dan kebaikan selalu menyertai langkahmu.',
      },
      {
        id: 'orang-tua',
        label: 'Orang tua',
        canonicalIntention: 'orang-tua',
        guaranteedPracticeId: 'doa-orang-tua',
        intentionNote: 'Di dalamnya turut disertakan doa tulus bagi kesehatan, ampunan, dan keberkahan kedua orang tuamu.',
      },
      {
        id: 'keluarga',
        label: 'Keluarga',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya turut disertakan doa khusus untuk kehangatan dan keberkahan keluargamu.',
      },
      {
        id: 'sahabat',
        label: 'Sahabat',
        canonicalIntention: 'seseorang',
        guaranteedPracticeId: 'doa-untuk-seseorang',
        intentionNote: 'Di dalamnya disertakan doa kebaikan yang bisa kamu niatkan khusus bagi sahabatmu.',
      },
      {
        id: 'semua-orang-disayangi',
        label: 'Semua orang yang aku sayangi',
        canonicalIntention: 'seseorang',
        guaranteedPracticeId: 'doa-untuk-seseorang',
        intentionNote: 'Di dalamnya disertakan doa kasih sayang dan kebaikan bagi semua orang yang kamu cintai.',
      },
      {
        id: 'tidak-khusus',
        label: 'Tidak ada yang khusus',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  'syukur-nikmat': {
    title: 'Nikmat apa yang paling terasa ingin kamu syukuri hari ini?',
    subtitle: 'Sebutkan dalam hati satu hal baik yang masih Allah titipkan hari ini.',
    choices: [
      {
        id: 'kesehatan-ketenangan',
        label: 'Kesehatan & ketenangan',
        canonicalIntention: 'diri-sendiri',
        intentionNote: 'Rangkaian ini mengajakmu mensyukuri nikmat sehat dan lapangnya hati hari ini.',
      },
      {
        id: 'keluarga-orang-tersayang',
        label: 'Keluarga & orang tersayang',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya turut disertakan doa agar keluarga dan orang tersayang selalu dalam penjagaan Allah.',
      },
      {
        id: 'rezeki-kemudahan',
        label: 'Rezeki & kemudahan hari ini',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-sapu-jagat',
        intentionNote: 'Di dalamnya turut disertakan doa kebaikan agar rezeki dan kemudahan ini terus membawa berkah.',
      },
      {
        id: 'kesempatan-memperbaiki-diri',
        label: 'Kesempatan memperbaiki diri',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-rahmat-petunjuk',
        intentionNote: 'Rangkaian ini diarahkan untuk menjaga hidayah dan langkah baik yang sedang kamu bangun.',
      },
      {
        id: 'hal-kecil-berharga',
        label: 'Hal-hal kecil yang sering terlupa',
        canonicalIntention: 'diri-sendiri',
        intentionNote: 'Rangkaian ini mengundangmu menikmati kembali nikmat-nikmat kecil yang menenangkan.',
      },
      {
        id: 'semua-nikmat-allah',
        label: 'Semua nikmat Allah secara keseluruhan',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  'orang-tersayang': {
    title: 'Siapa yang paling terlintas di hatimu saat ini?',
    subtitle: 'Hadiah terbaik untuk mereka adalah doa yang tulus dari hatimu.',
    choices: [
      {
        id: 'orang-tua',
        label: 'Orang tua',
        canonicalIntention: 'orang-tua',
        guaranteedPracticeId: 'doa-orang-tua',
        intentionNote: 'Di dalamnya disertakan doa khusus bagi ampunan, kasih sayang, dan kebaikan kedua orang tuamu.',
      },
      {
        id: 'keluarga-di-rumah',
        label: 'Keluarga di rumah',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya disertakan doa agar keluargamu senantiasa menjadi penyejuk hati dalam berkah Allah.',
      },
      {
        id: 'pasangan-orang-terdekat',
        label: 'Pasangan atau orang terdekat',
        canonicalIntention: 'seseorang',
        guaranteedPracticeId: 'doa-untuk-seseorang',
        intentionNote: 'Di dalamnya disertakan doa kebaikan dan kelembutan hati untuk orang terdekat yang kamu ingat.',
      },
      {
        id: 'sahabat-dekat',
        label: 'Sahabat dekat',
        canonicalIntention: 'seseorang',
        guaranteedPracticeId: 'doa-untuk-seseorang',
        intentionNote: 'Di dalamnya disertakan doa kebaikan yang tulus bagi sahabat-sahabatmu.',
      },
      {
        id: 'semua-orang-disayangi',
        label: 'Semua orang yang aku sayangi',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya disertakan doa kebaikan menyeluruh untuk seluruh keluarga dan orang tercinta.',
      },
      {
        id: 'tidak-khusus',
        label: 'Tidak ada yang khusus',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  // CASE B (e.g. Sedih + Menguatkan hati)
  'sedih-hadapi': {
    title: 'Ada hal tertentu yang sedang kamu hadapi?',
    subtitle: 'Kamu tidak harus menjelaskan detailnya—cukup pilih yang paling dekat dengan keadaanmu.',
    choices: [
      {
        id: 'masalah-keluarga',
        label: 'Masalah keluarga',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya turut disertakan doa memohon ketenangan dan kebaikan untuk keluargamu.',
      },
      {
        id: 'pekerjaan-pendidikan',
        label: 'Pekerjaan atau pendidikan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kemudahan',
        intentionNote: 'Di dalamnya disertakan doa kemudahan agar beban pekerjaan maupun pendidikanmu terasa lebih ringan.',
      },
      {
        id: 'hubungan-seseorang',
        label: 'Hubungan dengan seseorang',
        canonicalIntention: 'seseorang',
        guaranteedPracticeId: 'doa-untuk-seseorang',
        intentionNote: 'Di dalamnya disertakan doa kelapangan dada dan kelembutan hati dalam menyikapi hubungan dengan sesama.',
      },
      {
        id: 'masa-depan',
        label: 'Masa depan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kebaikan-takdir',
        intentionNote: 'Di dalamnya disertakan doa penuh harap akan kebaikan yang Allah siapkan di masa depanmu.',
      },
      {
        id: 'keadaan-diri-sendiri',
        label: 'Keadaan diri sendiri',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'ya-hayyu-ya-qayyum',
        intentionNote: 'Rangkaian ini diarahkan untuk memeluk dan menguatkan dirimu sendiri dengan penuh kelembutan.',
      },
      {
        id: 'tidak-ingin-menceritakan',
        label: 'Tidak ingin menceritakannya',
        canonicalIntention: 'tidak-khusus',
        intentionNote: 'Cukup Allah Yang Maha Mengetahui setiap detail yang tersembunyi di dalam hatimu.',
      },
    ],
  },

  'serahkan-beban': {
    title: 'Apa yang paling ingin kamu serahkan kepada Allah hari ini?',
    subtitle: 'Biarkan dzikir ini menjadi tempat meletakkan beban yang terlalu berat untuk dipikul sendiri.',
    choices: [
      {
        id: 'luka-yang-terasa',
        label: 'Rasa sedih yang masih membekas',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-hilang-gundah',
        intentionNote: 'Rangkaian ini menemanimu memohon penghiburan dan kesembuhan batin kepada Allah.',
      },
      {
        id: 'rencana-belum-terwujud',
        label: 'Harapan yang belum terwujud',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kebaikan-takdir',
        intentionNote: 'Di dalamnya disertakan doa pengharapan akan ganti dan kebaikan terbaik dari sisi Allah.',
      },
      {
        id: 'keadaan-keluarga',
        label: 'Keadaan keluarga',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya disertakan doa ketenangan dan penjagaan bagi keluargamu.',
      },
      {
        id: 'keraguan-hari-esok',
        label: 'Keraguan tentang hari esok',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'hasbunallah',
        intentionNote: 'Di dalamnya disertakan dzikir tawakal untuk menyerahkan hari esok kepada Sebaik-baik Pelindung.',
      },
      {
        id: 'tekanan-yang-dihadapi',
        label: 'Tekanan yang sedang dihadapi',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-nabi-yunus',
        intentionNote: 'Rangkaian ini membantu melapangkan dada saat tekanan terasa menghimpit.',
      },
      {
        id: 'tidak-ingin-menyebutkan',
        label: 'Tidak ingin menyebutkannya',
        canonicalIntention: 'tidak-khusus',
        intentionNote: 'Allah Maha Mendengar bahkan doa-doa yang tak sanggup terucap oleh lisan.',
      },
    ],
  },

  // CASE C (e.g. Cemas + Memohon kemudahan)
  'cemas-bagian': {
    title: 'Bagian mana yang ingin kamu sertakan dalam doa?',
    subtitle: 'Serahkan bagian yang paling menyita pikiranmu kepada Allah Yang Maha Mengatur.',
    choices: [
      {
        id: 'masa-depan',
        label: 'Masa depan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-sapu-jagat',
        intentionNote: 'Di dalamnya disertakan doa penuh harap untuk kebaikan masa depan dan langkah di hadapanmu.',
      },
      {
        id: 'pekerjaan',
        label: 'Pekerjaan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kemudahan',
        intentionNote: 'Di dalamnya disertakan doa khusus memohon kemudahan dan kelancaran dalam urusan pekerjaanmu.',
      },
      {
        id: 'pendidikan',
        label: 'Pendidikan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-lapang-dada',
        intentionNote: 'Di dalamnya disertakan doa kelapangan dada dan kemudahan untuk perjalanan pendidikanmu.',
      },
      {
        id: 'keluarga',
        label: 'Keluarga',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya turut disertakan doa ketenangan dan kebaikan bagi keluargamu.',
      },
      {
        id: 'keputusan-penting',
        label: 'Keputusan penting',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'ya-hayyu-ya-qayyum',
        intentionNote: 'Di dalamnya disertakan doa memohon perbaikan urusan dan bimbingan terbaik dalam mengambil keputusan.',
      },
      {
        id: 'tidak-khusus',
        label: 'Tidak ada yang khusus',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  'perlindungan-siapa': {
    title: 'Siapa atau hal apa yang ingin kamu mohonkan penjagaan Allah?',
    subtitle: 'Hadirkannya dalam hatimu saat memanjatkan dzikir perlindungan.',
    choices: [
      {
        id: 'diri-sendiri',
        label: 'Diri sendiri',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'dzikir-perlindungan',
        intentionNote: 'Rangkaian ini dilengkapi dzikir perlindungan agar dirimu senantiasa merasa aman dalam penjagaan Allah.',
      },
      {
        id: 'keluarga-dan-rumah',
        label: 'Keluarga dan rumah',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya turut disertakan doa penjagaan dan ketenteraman untuk keluarga serta rumahmu.',
      },
      {
        id: 'orang-tua',
        label: 'Orang tua',
        canonicalIntention: 'orang-tua',
        guaranteedPracticeId: 'doa-orang-tua',
        intentionNote: 'Di dalamnya turut disertakan doa khusus memohon penjagaan dan rahmat bagi kedua orang tuamu.',
      },
      {
        id: 'aktivitas-perjalanan',
        label: 'Aktivitas & perjalanan hari ini',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'dzikir-perlindungan',
        intentionNote: 'Di dalamnya disertakan dzikir perlindungan untuk menemani setiap langkah aktivitasmu hari ini.',
      },
      {
        id: 'hati-dan-pikiran',
        label: 'Hati dan pikiran',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-hilang-gundah',
        intentionNote: 'Rangkaian ini diarahkan untuk menjaga keteduhan hati dan pikiran dari segala kegelisahan.',
      },
      {
        id: 'tidak-khusus',
        label: 'Tidak ada yang khusus',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  // CASE D (e.g. Lelah + Ketenangan pikiran)
  'lelah-lepaskan': {
    title: 'Apa yang ingin kamu lepaskan sejenak?',
    subtitle: 'Izinkan dirimu meletakkan beban ini sementara waktu agar napasmu kembali lega.',
    choices: [
      {
        id: 'pikiran-terlalu-penuh',
        label: 'Pikiran yang terlalu penuh',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-lapang-dada',
        intentionNote: 'Rangkaian ini disusun perlahan untuk membantu melonggarkan pikiran yang terasa terlalu penuh.',
      },
      {
        id: 'beban-pekerjaan',
        label: 'Beban pekerjaan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kemudahan',
        intentionNote: 'Di dalamnya disertakan doa kemudahan dan kekuatan agar beban pekerjaanmu terasa lebih ringan.',
      },
      {
        id: 'kekhawatiran-masa-depan',
        label: 'Kekhawatiran masa depan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'hasbunallah',
        intentionNote: 'Di dalamnya disertakan dzikir tawakal untuk melepaskan kekhawatiran tentang hari esok.',
      },
      {
        id: 'masalah-pribadi',
        label: 'Masalah pribadi',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'ya-hayyu-ya-qayyum',
        intentionNote: 'Di dalamnya disertakan doa penyerahan urusan agar Allah memperbaiki hal-hal yang terasa rumit.',
      },
      {
        id: 'lelah-tak-terjelaskan',
        label: 'Rasa lelah yang tidak bisa dijelaskan',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'hauqalah',
        intentionNote: 'Di dalamnya disertakan dzikir Hauqalah untuk memulihkan tenaga batin saat lelah sulit diungkapkan.',
      },
      {
        id: 'tidak-menentukan-khusus',
        label: 'Tidak ingin menentukan secara khusus',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  'munajat-hadirkan': {
    title: 'Apa yang paling ingin kamu hadirkan dalam munajat ini?',
    subtitle: 'Niatkan dengan tenang sebelum memulai rangkaian dzikir dan doamu.',
    choices: [
      {
        id: 'rasa-tenang-khusyuk',
        label: 'Rasa tenang dan khusyuk',
        canonicalIntention: 'diri-sendiri',
        intentionNote: 'Rangkaian ini dirancang dengan ritme pelan agar hatimu mudah merasakan kekhusyukan.',
      },
      {
        id: 'ampunan-atas-kekhilafan',
        label: 'Ampunan atas kekhilafan',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'sayyidul-istighfar',
        intentionNote: 'Di dalamnya disertakan Sayyidul Istighfar untuk memohon ampunan dengan sepenuh kerendahan hati.',
      },
      {
        id: 'arah-hidup-lebih-jelas',
        label: 'Arah hidup yang lebih jelas',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-rahmat-petunjuk',
        intentionNote: 'Di dalamnya disertakan doa memohon keteguhan petunjuk dan rahmat bagi langkah hidupmu.',
      },
      {
        id: 'hati-lembut-lapang',
        label: 'Hati yang lembut dan lapang',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-teguh-hati',
        intentionNote: 'Di dalamnya disertakan doa keteguhan hati agar batinmu selalu lembut dan terjaga.',
      },
      {
        id: 'semangat-baru-ibadah',
        label: 'Semangat baru dalam beribadah',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-syukur-ibadah',
        intentionNote: 'Di dalamnya disertakan wasiat doa Rasulullah ﷺ untuk memohon pertolongan dalam dzikir dan ibadah.',
      },
      {
        id: 'cukup-hadir-tenang',
        label: 'Cukup hadir tenang di hadapan Allah',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  'jeda-konteks': {
    title: 'Di momen seperti apa kamu mengambil jeda ini?',
    subtitle: 'Sesuaikan suasana hatimu agar rangkaian dzikir terasa lebih menyatu dengan waktumu.',
    choices: [
      {
        id: 'tengah-kesibukan',
        label: 'Di tengah kesibukan hari ini',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-lapang-dada',
        intentionNote: 'Rangkaian ringkas ini menjadi ruang napas yang menenangkan di sela aktivitasmu.',
      },
      {
        id: 'setelah-hari-panjang',
        label: 'Setelah menjalani hari yang panjang',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'tasbih-ringan-agung',
        intentionNote: 'Rangkaian ini membantu menutup lelah harimu dengan dzikir yang lembut.',
      },
      {
        id: 'sebelum-mulai-aktivitas',
        label: 'Sebelum memulai aktivitas',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-sapu-jagat',
        intentionNote: 'Di dalamnya disertakan doa kebaikan untuk mengawali langkahmu dengan penuh berkah.',
      },
      {
        id: 'pikiran-terasa-bising',
        label: 'Saat pikiran terasa terlalu bising',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'hasbunallah',
        intentionNote: 'Rangkaian ini menuntun pikiranmu perlahan kembali menuju hening dan tawakal.',
      },
      {
        id: 'sekadar-menyapa-allah',
        label: 'Sekadar ingin menyapa Allah dengan tenang',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  'gelisah-sumber': {
    title: 'Apa yang paling membuat hatimu terasa kurang tenang?',
    subtitle: 'Tidak perlu terburu-buru—kenali sumbernya lalu serahkan perlahan lewat doa.',
    choices: [
      {
        id: 'hal-belum-pasti',
        label: 'Hal yang belum pasti di depan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'hasbunallah',
        intentionNote: 'Di dalamnya disertakan dzikir tawakal agar hatimu tenang menyerahkan ketidakpastian kepada Allah.',
      },
      {
        id: 'urusan-belum-selesai',
        label: 'Urusan yang belum selesai',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kemudahan',
        intentionNote: 'Di dalamnya disertakan doa memohon kemudahan untuk urusan yang masih menggantung.',
      },
      {
        id: 'kesalahan-masa-lalu',
        label: 'Rasa bersalah atau penyesalan',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'sayyidul-istighfar',
        intentionNote: 'Di dalamnya disertakan istighfar utama untuk memohon ampunan dan kelapangan batin.',
      },
      {
        id: 'hubungan-sekitar',
        label: 'Hubungan dengan orang sekitar',
        canonicalIntention: 'seseorang',
        guaranteedPracticeId: 'doa-untuk-seseorang',
        intentionNote: 'Di dalamnya disertakan doa kelembutan hati agar Allah mendamaikan hubunganmu dengan sesama.',
      },
      {
        id: 'tidak-tahu-penyebabnya',
        label: 'Tidak tahu pasti penyebabnya',
        canonicalIntention: 'tidak-khusus',
        guaranteedPracticeId: 'doa-nabi-yunus',
        intentionNote: 'Meski penyebabnya tak selalu jelas, dzikir akan menenangkan ruang terdalam di hatimu.',
      },
    ],
  },

  'semangat-langkah': {
    title: 'Langkah apa yang sedang kamu persiapkan?',
    subtitle: 'Iringi ikhtiarmu dengan doa agar setiap usaha terasa lebih lapang dan bernilai ibadah.',
    choices: [
      {
        id: 'pekerjaan-tanggung-jawab',
        label: 'Pekerjaan dan tanggung jawab',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kemudahan',
        intentionNote: 'Di dalamnya disertakan doa kemudahan untuk mengiringi pekerjaan dan amanahmu.',
      },
      {
        id: 'pendidikan-ujian',
        label: 'Pendidikan atau ujian',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-lapang-dada',
        intentionNote: 'Di dalamnya disertakan doa Nabi Musa agar dadamu lapang dan belajarmu dimudahkan.',
      },
      {
        id: 'target-impian-pribadi',
        label: 'Target dan impian pribadi',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-kebaikan-takdir',
        intentionNote: 'Di dalamnya disertakan doa harapan kebaikan untuk mengiringi target dan cita-citamu.',
      },
      {
        id: 'memulai-kebiasaan-baik',
        label: 'Memulai kebiasaan baik',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-syukur-ibadah',
        intentionNote: 'Di dalamnya disertakan doa memohon pertolongan Allah agar konsisten dalam kebaikan.',
      },
      {
        id: 'keputusan-penting',
        label: 'Keputusan penting ke depan',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'ya-hayyu-ya-qayyum',
        intentionNote: 'Di dalamnya disertakan doa memohon perbaikan urusan dan bimbingan terbaik dari Allah.',
      },
      {
        id: 'menjalani-hari-lebih-baik',
        label: 'Menjalani hari ini dengan lebih baik',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },

  'kesepian-sekitar': {
    title: 'Kebaikan apa yang ingin kamu mohonkan untuk sekitarmu?',
    subtitle: 'Doakan hadirnya kehangatan dan orang-orang tulus yang mendekatkanmu kepada Allah.',
    choices: [
      {
        id: 'teman-tulus-menguatkan',
        label: 'Teman yang tulus dan saling menguatkan',
        canonicalIntention: 'seseorang',
        guaranteedPracticeId: 'doa-kebaikan-takdir',
        intentionNote: 'Di dalamnya disertakan doa memohon karunia kebaikan dan kehadiran teman-teman yang tulus.',
      },
      {
        id: 'kehangatan-keluarga',
        label: 'Kehangatan dalam keluarga',
        canonicalIntention: 'keluarga',
        guaranteedPracticeId: 'doa-keluarga',
        intentionNote: 'Di dalamnya disertakan doa memohon kehangatan dan penyejuk hati dalam keluarga.',
      },
      {
        id: 'lingkungan-kerja-belajar-baik',
        label: 'Lingkungan kerja atau belajar yang baik',
        canonicalIntention: 'masa-depan',
        guaranteedPracticeId: 'doa-sapu-jagat',
        intentionNote: 'Di dalamnya disertakan doa kebaikan menyeluruh untuk lingkungan dan keseharianmu.',
      },
      {
        id: 'hati-cukup-bersama-allah',
        label: 'Hati yang merasa cukup bersama Allah',
        canonicalIntention: 'diri-sendiri',
        guaranteedPracticeId: 'doa-teguh-hati',
        intentionNote: 'Rangkaian ini diarahkan untuk menguatkan rasa cukup dan tenang bersama Allah.',
      },
      {
        id: 'tidak-khusus',
        label: 'Tidak ada yang khusus',
        canonicalIntention: 'tidak-khusus',
        intentionNote: '',
      },
    ],
  },
};

/**
 * Explicit (mood + need) override map — allows fine-grained customization for any specific pair
 * while seamlessly falling back to the need's semantic `intentionGroup`.
 */
export const intentionMappings: Partial<
  Record<`${EmotionId}:${NeedId}`, IntentionTemplateKey>
> = {
  'bahagia:memohon-keberkahan': 'berkah-siapa',
  'sedih:menguatkan-hati': 'sedih-hadapi',
  'cemas:memohon-kemudahan': 'cemas-bagian',
  'lelah:ketenangan-pikiran': 'lelah-lepaskan',
  'kesepian:memohon-teman-lingkungan-baik': 'kesepian-sekitar',
};

/* ============================================================================
   4. QUESTION 4 — CONSISTENT DURATION OPTIONS
   ============================================================================ */
export const durationOptions: ReadonlyArray<RuangHatiChoice<DurationMinutes>> = [
  { id: 3, label: '3 menit' },
  { id: 5, label: '5 menit' },
  { id: 10, label: '10 menit' },
  { id: 15, label: '15 menit' },
];

export const QUESTION_4_META = {
  step: 3 as const,
  field: 'duration' as const,
  title: 'Berapa waktu yang ingin kamu luangkan?',
  subtitle: 'Rangkaian dzikir dan doa akan disesuaikan dengan waktumu.',
};

export const TOTAL_QUESTION_STEPS = 4;

/* ============================================================================
   5. DETERMINISTIC LOOKUP & BACKWARD-NAVIGATION HELPERS
   ============================================================================ */
export function isValidEmotion(value: unknown): value is EmotionId {
  return typeof value === 'string' && moodOptions.some((m) => m.id === value);
}

export function getNeedConfigForEmotion(emotion: EmotionId | null): ContextualNeedQuestionConfig {
  const safeEmotion: EmotionId = emotion && isValidEmotion(emotion) ? emotion : 'ingin-tenang';
  return needMappings[safeEmotion];
}

export function getNeedChoice(
  emotion: EmotionId | null,
  needId: NeedId | null
): ContextualNeedChoice | null {
  if (!needId) return null;
  const config = getNeedConfigForEmotion(emotion);
  return config.choices.find((c) => c.id === needId) || null;
}

export function getIntentionConfigForContext(
  emotion: EmotionId | null,
  needId: NeedId | null
): ContextualIntentionQuestionConfig {
  const safeEmotion: EmotionId = emotion && isValidEmotion(emotion) ? emotion : 'ingin-tenang';
  const needConfig = needMappings[safeEmotion];
  const matchedNeed =
    (needId ? needConfig.choices.find((c) => c.id === needId) : null) || needConfig.choices[0];

  const pairKey = `${safeEmotion}:${matchedNeed.id}` as `${EmotionId}:${NeedId}`;
  const templateKey: IntentionTemplateKey =
    intentionMappings[pairKey] || matchedNeed.intentionGroup;

  return intentionTemplates[templateKey];
}

export function getIntentionChoice(
  emotion: EmotionId | null,
  needId: NeedId | null,
  intentionId: IntentionId | null
): ContextualIntentionChoice | null {
  if (!intentionId) return null;
  const config = getIntentionConfigForContext(emotion, needId);
  return config.choices.find((c) => c.id === intentionId) || null;
}

/**
 * Dynamically generates the exact question & options for step 0..3
 * based deterministically on the user's previous answers.
 */
export function getContextualQuestion(
  step: number,
  answers: RuangHatiAnswers
): RuangHatiQuestion {
  if (step === 0) {
    return {
      ...QUESTION_1_META,
      choices: moodOptions,
    };
  }

  if (step === 1) {
    const needConfig = getNeedConfigForEmotion(answers.emotion);
    return {
      step: 1,
      field: 'need',
      title: needConfig.title,
      subtitle: needConfig.subtitle,
      choices: needConfig.choices,
    };
  }

  if (step === 2) {
    const intentionConfig = getIntentionConfigForContext(answers.emotion, answers.need);
    return {
      step: 2,
      field: 'intention',
      title: intentionConfig.title,
      subtitle: intentionConfig.subtitle,
      choices: intentionConfig.choices,
    };
  }

  return {
    ...QUESTION_4_META,
    choices: durationOptions,
  };
}

/**
 * Backward-navigation answer reconciliation:
 * Whenever an earlier answer changes, automatically removes any downstream answer
 * that is no longer valid in the newly generated contextual branch.
 */
export function reconcileAnswersAfterChange(
  prevAnswers: RuangHatiAnswers,
  field: keyof RuangHatiAnswers,
  value: string | number
): RuangHatiAnswers {
  if (field === 'emotion') {
    const nextEmotion = value as EmotionId;
    const isSameEmotion = prevAnswers.emotion === nextEmotion;

    if (isSameEmotion) {
      return prevAnswers;
    }

    // Revalidate Q2 need under the new emotion
    const nextNeedConfig = getNeedConfigForEmotion(nextEmotion);
    const keepNeed =
      prevAnswers.need && nextNeedConfig.choices.some((c) => c.id === prevAnswers.need)
        ? prevAnswers.need
        : null;

    // Revalidate Q3 intention under (newEmotion, keepNeed)
    let keepIntention: IntentionId | null = null;
    if (keepNeed && prevAnswers.intention) {
      const nextIntentionConfig = getIntentionConfigForContext(nextEmotion, keepNeed);
      if (nextIntentionConfig.choices.some((c) => c.id === prevAnswers.intention)) {
        keepIntention = prevAnswers.intention;
      }
    }

    return {
      emotion: nextEmotion,
      need: keepNeed,
      intention: keepIntention,
      duration: prevAnswers.duration,
    };
  }

  if (field === 'need') {
    const nextNeed = value as NeedId;
    const isSameNeed = prevAnswers.need === nextNeed;

    if (isSameNeed) {
      return prevAnswers;
    }

    // Revalidate Q3 intention under (emotion, nextNeed)
    const nextIntentionConfig = getIntentionConfigForContext(prevAnswers.emotion, nextNeed);
    const keepIntention =
      prevAnswers.intention &&
      nextIntentionConfig.choices.some((c) => c.id === prevAnswers.intention)
        ? prevAnswers.intention
        : null;

    return {
      ...prevAnswers,
      need: nextNeed,
      intention: keepIntention,
    };
  }

  if (field === 'intention') {
    return {
      ...prevAnswers,
      intention: value as IntentionId,
    };
  }

  return {
    ...prevAnswers,
    duration: value as DurationMinutes,
  };
}

/**
 * Resolves the human-readable chip label for any answer using its contextual path,
 * with graceful fallback for older saved sessions.
 */
export function getContextualAnswerLabel(
  field: keyof RuangHatiAnswers,
  value: string | number | null,
  contextAnswers?: Partial<RuangHatiAnswers>
): string {
  if (value === null || value === undefined) return '';

  if (field === 'emotion') {
    return moodOptions.find((m) => m.id === value)?.label || String(value);
  }

  if (field === 'duration') {
    return durationOptions.find((d) => d.id === value)?.label || `${value} menit`;
  }

  if (field === 'need') {
    const emotion = (contextAnswers?.emotion as EmotionId | null) || null;
    if (emotion && isValidEmotion(emotion)) {
      const found = needMappings[emotion].choices.find((c) => c.id === value);
      if (found) return found.label;
    }
    // Fallback scan across all moods
    for (const cfg of Object.values(needMappings)) {
      const found = cfg.choices.find((c) => c.id === value);
      if (found) return found.label;
    }
    return '';
  }

  if (field === 'intention') {
    const emotion = (contextAnswers?.emotion as EmotionId | null) || null;
    const need = (contextAnswers?.need as NeedId | null) || null;
    const foundDirect = getIntentionChoice(emotion, need, String(value));
    if (foundDirect) return foundDirect.label;
    // Fallback scan across all intention templates
    for (const tpl of Object.values(intentionTemplates)) {
      const found = tpl.choices.find((c) => c.id === value);
      if (found) return found.label;
    }
    return '';
  }

  return String(value);
}

export function isNonSpecificIntention(
  emotion: EmotionId | null,
  need: NeedId | null,
  intention: IntentionId | null
): boolean {
  if (!intention) return true;
  const choice = getIntentionChoice(emotion, need, intention);
  return choice ? choice.canonicalIntention === 'tidak-khusus' : intention === 'tidak-khusus';
}

/**
 * Checks whether a persisted session's answers are compatible with the current dynamic tree.
 */
export function sanitizeSavedAnswers(raw: RuangHatiAnswers | null | undefined): RuangHatiAnswers | null {
  if (!raw || !isValidEmotion(raw.emotion)) return null;
  const needChoice = getNeedChoice(raw.emotion, raw.need);
  if (!needChoice) return null;
  const intentionChoice = getIntentionChoice(raw.emotion, needChoice.id, raw.intention);
  if (!intentionChoice) return null;
  const validDuration = durationOptions.some((d) => d.id === raw.duration)
    ? (raw.duration as DurationMinutes)
    : 5;

  return {
    emotion: raw.emotion,
    need: needChoice.id,
    intention: intentionChoice.id,
    duration: validDuration,
  };
}

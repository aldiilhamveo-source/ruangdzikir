/**
 * Ruang Hati — Local Rule-Based Dynamic Completion & Closing Engine
 * 100% Offline, deterministic, zero AI API or network calls.
 *
 * Dynamically adapts the completion title, supporting message, closing reflection,
 * suggested next action, visual atmosphere intensity, and sound profile based on:
 * 1. Emotional state
 * 2. Selected primary need
 * 3. Personal intention
 * 4. Completed worship sequence
 *
 * Strictly respectful, calm, non-promissory Indonesian copy.
 * Never fabricates religious claims or supplications.
 */

import {
  EmotionId,
  NeedId,
  IntentionId,
  DurationMinutes,
  CanonicalIntention,
  isValidEmotion,
  getNeedChoice,
  getIntentionChoice,
} from './ruangHatiContextEngine';

export type CompletionAudioProfile =
  | 'luminous'     // bahagia, bersyukur
  | 'comforting'   // sedih, kesepian, kosong
  | 'soothing'     // cemas, gelisah, ingin-tenang
  | 'restful'      // lelah
  | 'steady';      // butuh-semangat

export interface CompletionAtmosphere {
  /** Multiplier relative to calm/ambient aurora brightness (keeps active app theme palette) */
  brightness: number;
  /** Vertical aurora elevation (-0.28 low & restful ... +0.24 peaceful luminous bloom) */
  rise: number;
  /** Cloud spread multiplier */
  spread: number;
  /** Organic drift speed multiplier (lower = calmer/more stable) */
  speed: number;
  /** Subtle luminous core boost (0..0.22) without overriding theme hue */
  coreGlow: number;
  /** Audio closing profile */
  audioProfile: CompletionAudioProfile;
}

export interface MoodCompletionConfig {
  title: string;
  message: string;
  closingReflection: string;
  suggestedNextAction: string;
  atmosphere: CompletionAtmosphere;
}

export interface CompletedPracticeRef {
  id: string;
  title: string;
  categoryLabel: string;
}

export interface CompletionInput {
  emotion: EmotionId | null;
  need: NeedId | null;
  intention: IntentionId | null;
  duration: DurationMinutes;
  practices: ReadonlyArray<CompletedPracticeRef>;
}

export interface PersonalizedCompletion {
  title: string;
  message: string;
  contextualDetail: string;
  closingReflection: string;
  suggestedNextAction: string;
  sequenceSummary: string;
  atmosphere: CompletionAtmosphere;
}

/* ============================================================================
   1. MOOD-SPECIFIC BASE COMPLETION CONFIGURATIONS (ALL 10 EMOTIONAL STATES)
   ============================================================================ */
export const moodCompletionConfigs: Record<EmotionId, MoodCompletionConfig> = {
  bahagia: {
    title: 'Jaga Syukurmu',
    message:
      'Semoga kebahagiaan yang kamu rasakan hari ini menjadi jalan untuk semakin dekat kepada Allah. Semoga nikmat-Nya senantiasa membawa keberkahan.',
    closingReflection: 'Jangan lupa bersyukur atas hal-hal baik, sekecil apa pun.',
    suggestedNextAction: 'Teruskan kebiasaan baikmu.',
    atmosphere: {
      brightness: 1.08,
      rise: 0.14,
      spread: 1.12,
      speed: 0.82,
      coreGlow: 0.16,
      audioProfile: 'luminous',
    },
  },

  sedih: {
    title: 'Untuk Hati yang Sedang Bersedih',
    message:
      'Semoga Allah menguatkan hatimu, melapangkan setiap kesulitan, dan memberikan jalan terbaik dari setiap keadaan yang sedang kamu hadapi.',
    closingReflection:
      'Tidak apa-apa jika hari ini terasa berat. Tetaplah berdoa dan jangan kehilangan harapan.',
    suggestedNextAction: 'Luangkan waktu untuk beristirahat.',
    atmosphere: {
      brightness: 0.78,
      rise: -0.12,
      spread: 0.98,
      speed: 0.52,
      coreGlow: 0.06,
      audioProfile: 'comforting',
    },
  },

  cemas: {
    title: 'Semoga Hatimu Lebih Lapang',
    message:
      'Semoga Allah memberikan ketenangan, perlindungan, dan kemudahan dalam menghadapi segala hal yang belum pasti.',
    closingReflection:
      'Serahkan apa yang berada di luar kendalimu kepada Allah, sambil tetap berusaha melakukan yang terbaik.',
    suggestedNextAction: 'Jalani satu langkah kecil terlebih dahulu.',
    atmosphere: {
      brightness: 0.76,
      rise: -0.16,
      spread: 1.02,
      speed: 0.42,
      coreGlow: 0.04,
      audioProfile: 'soothing',
    },
  },

  lelah: {
    title: 'Untuk Dirimu yang Sudah Berusaha',
    message:
      'Semoga Allah memberikan kekuatan, kesabaran, dan keberkahan dalam setiap langkahmu. Semoga lelahmu tidak menjauhkanmu dari harapan.',
    closingReflection:
      'Beristirahatlah ketika diperlukan. Kamu tidak harus menyelesaikan semuanya sekaligus.',
    suggestedNextAction: 'Berikan dirimu waktu untuk beristirahat.',
    atmosphere: {
      brightness: 0.64,
      rise: -0.24,
      spread: 0.92,
      speed: 0.44,
      coreGlow: 0.05,
      audioProfile: 'restful',
    },
  },

  kesepian: {
    title: 'Kamu Tidak Sendiri',
    message:
      'Semoga Allah selalu menjaga hatimu, mendekatkanmu kepada kebaikan, dan mempertemukanmu dengan orang-orang yang membawa kebaikan dalam hidupmu.',
    closingReflection:
      'Semoga kamu selalu menemukan alasan untuk tetap berharap dan berbuat baik.',
    suggestedNextAction: 'Hubungi seseorang yang kamu percaya.',
    atmosphere: {
      brightness: 0.88,
      rise: 0.02,
      spread: 1.06,
      speed: 0.60,
      coreGlow: 0.12,
      audioProfile: 'comforting',
    },
  },

  bersyukur: {
    title: 'Rawat Rasa Syukurmu',
    message:
      'Semoga Allah melimpahkan keberkahan atas nikmat yang kamu terima dan menjadikanmu pribadi yang senantiasa bersyukur.',
    closingReflection: 'Semoga kebaikan hari ini menjadi awal dari lebih banyak kebaikan.',
    suggestedNextAction: 'Pertahankan kebiasaan bersyukur.',
    atmosphere: {
      brightness: 1.16,
      rise: 0.22,
      spread: 1.18,
      speed: 0.76,
      coreGlow: 0.20,
      audioProfile: 'luminous',
    },
  },

  'ingin-tenang': {
    title: 'Simpan Ketenangan Ini',
    message:
      'Semoga jeda dzikir yang baru saja kamu lalui menghadirkan keteduhan di hatimu dan kejernihan dalam menjalani sisa harimu.',
    closingReflection:
      'Bawalah ritme yang tenang ini saat kamu kembali melangkah pada aktivitas berikutnya.',
    suggestedNextAction: 'Tarik napas perlahan sebelum kembali beraktivitas.',
    atmosphere: {
      brightness: 0.82,
      rise: -0.08,
      spread: 1.00,
      speed: 0.48,
      coreGlow: 0.08,
      audioProfile: 'soothing',
    },
  },

  gelisah: {
    title: 'Biarkan Hatimu Perlahan Reda',
    message:
      'Semoga Allah menenangkan pikiran yang riuh, melapangkan dadamu, dan mengganti rasa gelisah ini dengan ketenteraman yang lembut.',
    closingReflection:
      'Tidak semua hal harus terjawab hari ini. Cukup jalani bagian yang ada di hadapanmu dengan tenang.',
    suggestedNextAction: 'Kurangi sejenak hal-hal yang membuat pikiranmu penuh.',
    atmosphere: {
      brightness: 0.72,
      rise: -0.18,
      spread: 0.96,
      speed: 0.44,
      coreGlow: 0.04,
      audioProfile: 'soothing',
    },
  },

  'butuh-semangat': {
    title: 'Melangkah Kembali dengan Tenang',
    message:
      'Semoga Allah meneguhkan niatmu, memudahkan setiap ikhtiarmu, dan memberkahi usaha baik yang sedang kamu jalani.',
    closingReflection:
      'Langkah kecil yang dijalani dengan tulus dan konsisten jauh lebih bermakna daripada tergesa-gesa.',
    suggestedNextAction: 'Mulai dari satu hal terpenting hari ini.',
    atmosphere: {
      brightness: 1.00,
      rise: 0.10,
      spread: 1.08,
      speed: 0.72,
      coreGlow: 0.14,
      audioProfile: 'steady',
    },
  },

  kosong: {
    title: 'Pelan-Pelan Kembali Terhubung',
    message:
      'Semoga dzikir yang baru saja kamu lantunkan menjadi ruang teduh yang perlahan menghidupkan kembali ketenangan di dalam hatimu.',
    closingReflection:
      'Meluangkan waktu untuk mengingat Allah hari ini, sekecil apa pun rasanya, adalah langkah yang berharga.',
    suggestedNextAction: 'Lakukan satu hal sederhana yang menenangkan untuk dirimu hari ini.',
    atmosphere: {
      brightness: 0.80,
      rise: -0.06,
      spread: 1.04,
      speed: 0.54,
      coreGlow: 0.09,
      audioProfile: 'comforting',
    },
  },
};

/* ============================================================================
   2. CONTEXTUAL OVERRIDES FOR HIGH-SIGNAL (EMOTION + NEED + INTENTION) PAIRS
   ============================================================================ */
interface ContextualCompletionOverride {
  title?: string;
  message?: string;
  contextualDetail?: string;
  closingReflection?: string;
  suggestedNextAction?: string;
}

const exactCombinationOverrides: Record<string, ContextualCompletionOverride> = {
  // Bahagia + Memohon keberkahan + Orang tua
  'bahagia:memohon-keberkahan:orang-tua': {
    title: 'Jaga Syukur & Doa untuk Orang Tua',
    message:
      'Semoga kebahagiaan yang kamu rasakan hari ini semakin mendekatkanmu kepada Allah, serta membawa keberkahan yang luas bagimu dan kedua orang tuamu.',
    contextualDetail:
      'Doa tulus untuk kedua orang tua adalah cara paling indah untuk merawat rasa syukur.',
    suggestedNextAction: 'Sapa atau kabari orang tuamu dengan hangat hari ini.',
  },
  // Bahagia + Memohon kebahagiaan keluarga + Keluarga
  'bahagia:kebahagiaan-keluarga:keluarga-di-rumah': {
    title: 'Jaga Syukur & Kehangatan Keluarga',
    message:
      'Semoga kebahagiaan hari ini meluas menjadi keberkahan dan ketenteraman bagi seluruh keluargamu di rumah.',
    contextualDetail:
      'Semoga Allah senantiasa menjaga kebersamaan dan kasih sayang di dalam keluargamu.',
    suggestedNextAction: 'Bagikan perhatian kecil untuk keluargamu hari ini.',
  },
  // Sedih + Menguatkan hati + Masalah keluarga
  'sedih:menguatkan-hati:masalah-keluarga': {
    title: 'Untuk Hati yang Sedang Menguatkan Diri',
    message:
      'Semoga Allah menguatkan hatimu, melapangkan kesabaranmu, dan membukakan jalan keluar yang penuh kelembutan bagi keadaan keluargamu.',
    contextualDetail:
      'Tetaplah menyimpan harapan baik sembari mendoakan ketenangan bagi dirimu dan keluargamu.',
    closingReflection:
      'Tidak apa-apa jika hari ini terasa berat. Tetaplah berdoa dengan sabar dan jangan kehilangan harapan.',
    suggestedNextAction: 'Luangkan waktu tenang untuk beristirahat dan menenangkan pikiran.',
  },
  // Cemas + Memohon kemudahan + Keputusan penting
  'cemas:memohon-kemudahan:keputusan-penting': {
    title: 'Semoga Langkahmu Dimudahkan',
    message:
      'Semoga Allah melapangkan dadamu, menjernihkan pertimbanganmu, dan membimbingmu menuju keputusan yang paling membawa kebaikan.',
    contextualDetail:
      'Setelah berdoa dan berusaha sebaik mungkin, serahkan hasil akhirnya kepada Allah dengan hati yang lebih tenang.',
    suggestedNextAction: 'Tulis satu hal paling jelas yang bisa kamu lakukan terlebih dahulu.',
  },
  // Lelah + Ketenangan pikiran + Beban pekerjaan
  'lelah:ketenangan-pikiran:beban-pekerjaan': {
    title: 'Untuk Dirimu yang Sudah Berusaha',
    message:
      'Semoga Allah mengganti lelahmu dalam bekerja dengan keberkahan, ketenangan pikiran, dan kekuatan yang baru.',
    contextualDetail:
      'Kamu sudah berusaha sejauh ini. Biarkan pikiranmu beristirahat sejenak dari tuntutan pekerjaan.',
    suggestedNextAction: 'Ambil jeda sejenak tanpa memikirkan pekerjaan.',
  },
  // Kesepian + Mendoakan orang tersayang + Orang tua
  'kesepian:mendoakan-orang-tersayang:orang-tua': {
    title: 'Kamu Tidak Sendiri',
    message:
      'Semoga Allah menghangatkan hatimu lewat doa yang baru saja kamu kirimkan, dan menjaga kedua orang tuamu dalam kasih sayang-Nya.',
    contextualDetail:
      'Jarak tidak pernah memutus hangatnya doa yang dipanjatkan dengan tulus.',
    suggestedNextAction: 'Kirim pesan singkat atau hubungi orang tuamu jika memungkinkan.',
  },
};

/* ============================================================================
   3. MOOD-TONE SAFE INTENTION CONTINUATIONS (NEVER CONTRADICTS EMOTION)
   ============================================================================ */
type MoodToneGroup = 'positive' | 'heavy' | 'anxious' | 'restful' | 'reflective';

function getMoodToneGroup(emotion: EmotionId): MoodToneGroup {
  if (emotion === 'bahagia' || emotion === 'bersyukur') return 'positive';
  if (emotion === 'sedih' || emotion === 'kesepian') return 'heavy';
  if (emotion === 'cemas' || emotion === 'gelisah') return 'anxious';
  if (emotion === 'lelah') return 'restful';
  return 'reflective'; // ingin-tenang, butuh-semangat, kosong
}

const toneIntentionDetails: Record<
  MoodToneGroup,
  Partial<Record<CanonicalIntention, string>>
> = {
  positive: {
    'orang-tua':
      'Semoga setiap doa baik untuk kedua orang tuamu turut mengundang rahmat dan keberkahan dalam langkahmu.',
    keluarga:
      'Semoga nikmat dan kehangatan hari ini senantiasa terjaga bagi dirimu dan keluargamu.',
    seseorang:
      'Mendoakan kebaikan bagi orang-orang tersayang adalah cara lembut untuk memperluas rasa syukur.',
    'masa-depan':
      'Semoga syukur hari ini menjadi bekal keberkahan bagi langkah-langkahmu di masa depan.',
    'diri-sendiri':
      'Semoga ketenangan dan rasa syukur ini terus bertumbuh di dalam hatimu.',
  },
  heavy: {
    'orang-tua':
      'Semoga doa yang kamu panjatkan untuk kedua orang tuamu membawa ketenangan bagi hatimu dan rahmat bagi mereka.',
    keluarga:
      'Semoga Allah melimpahkan kesabaran, kelembutan hati, dan kebaikan terbaik bagi keadaan keluargamu.',
    seseorang:
      'Semoga Allah melembutkan hati dan menghadirkan kebaikan atas hubungan maupun orang yang kamu ingat dalam doamu.',
    'masa-depan':
      'Semoga Allah menumbuhkan kembali harapan dan membukakan jalan yang lapang di hari-hari mendatang.',
    'diri-sendiri':
      'Semoga dirimu selalu diberi ketabahan dan kelapangan hati dalam melewati masa ini.',
  },
  anxious: {
    'orang-tua':
      'Semoga Allah menjaga kedua orang tuamu dengan penjagaan terbaik-Nya sehingga hatimu terasa lebih tenang.',
    keluarga:
      'Semoga Allah melimpahkan ketenteraman dan perlindungan bagi keluargamu.',
    seseorang:
      'Semoga Allah meredakan risau di hatimu dan menghadirkan kebaikan bagi orang-orang di sekitarmu.',
    'masa-depan':
      'Semoga Allah memudahkan urusan yang sedang kamu pikirkan dan menenangkan hatimu menghadapi hari esok.',
    'diri-sendiri':
      'Semoga pikiranmu terasa lebih lega setelah menyerahkan kerisauan ini lewat dzikir dan doa.',
  },
  restful: {
    'orang-tua':
      'Semoga doa tulus untuk orang tuamu menjadi penyejuk di tengah rasa lelah yang kamu jalani.',
    keluarga:
      'Semoga keluargamu senantiasa menjadi sumber ketenangan dan doa baik dalam keseharianmu.',
    seseorang:
      'Semoga Allah menghadirkan kemudahan dan kelembutan bagi dirimu maupun orang yang kamu doakan.',
    'masa-depan':
      'Kamu tidak perlu memikul seluruh hari esok malam ini; serahkan perlahan kepada Allah sambil memulihkan tenagamu.',
    'diri-sendiri':
      'Semoga jeda dzikir ini membantu memulihkan kekuatan batinmu secara perlahan.',
  },
  reflective: {
    'orang-tua':
      'Semoga doa untuk kedua orang tuamu menambah keteduhan dan keberkahan dalam langkahmu hari ini.',
    keluarga:
      'Semoga ketenangan ini turut membawa kebaikan dan kehangatan bagi keluargamu.',
    seseorang:
      'Semoga kebaikan yang kamu doakan bagi sesama kembali menghadirkan lapang dada untukmu.',
    'masa-depan':
      'Semoga setiap langkah dan rencana baik yang sedang kamu persiapkan selalu berada dalam bimbingan Allah.',
    'diri-sendiri':
      'Semoga keteduhan dari rangkaian dzikir ini menemani dirimu menjalani sisa hari.',
  },
};

/** Context-aware gentle next action overrides when personal intention points to loved ones */
function getContextualNextAction(
  emotion: EmotionId,
  canonicalIntention: CanonicalIntention,
  defaultAction: string
): string {
  if (canonicalIntention === 'orang-tua') {
    if (emotion === 'bahagia' || emotion === 'bersyukur') {
      return 'Sapa atau kabari kedua orang tuamu dengan hangat hari ini.';
    }
    if (emotion === 'kesepian') {
      return 'Kirim pesan singkat atau dengarkan suara orang tuamu jika memungkinkan.';
    }
  }
  if (canonicalIntention === 'keluarga' && (emotion === 'bahagia' || emotion === 'bersyukur')) {
    return 'Bagikan rasa syukur dan kehangatan ini bersama keluargamu.';
  }
  if (canonicalIntention === 'seseorang' && emotion === 'kesepian') {
    return 'Sapa sahabat atau seseorang yang kamu percaya hari ini.';
  }
  return defaultAction;
}

/** Builds a calm, factual summary of the completed worship sequence */
function buildSequenceSummary(
  practices: ReadonlyArray<CompletedPracticeRef>,
  duration: DurationMinutes,
  needSummaryFocus?: string
): string {
  const count = practices.length;
  if (count === 0) {
    return `Sesi Ruang Hati selesai · sekitar ${duration} menit.`;
  }

  // Pick a meaningful focal practice (prefer non-generic middle/tail practice)
  const focalPractice =
    practices.find(
      (p) =>
        p.id === 'doa-orang-tua' ||
        p.id === 'doa-keluarga' ||
        p.id === 'doa-untuk-seseorang' ||
        p.id === 'sayyidul-istighfar' ||
        p.id === 'doa-nabi-yunus' ||
        p.id === 'doa-kemudahan' ||
        p.id === 'doa-syukur-ibadah'
    ) || practices[Math.min(1, count - 1)];

  if (needSummaryFocus) {
    return `${count} bacaan dzikir & doa telah selesai dilantunkan untuk ${needSummaryFocus}.`;
  }

  if (focalPractice) {
    return `${count} rangkaian bacaan termasuk ${focalPractice.title} telah kamu selesaikan dengan tenang.`;
  }

  return `${count} rangkaian dzikir & doa selesai · sekitar ${duration} menit.`;
}

/* ============================================================================
   4. DETERMINISTIC COMPLETION GENERATOR
   ============================================================================ */
export function generateRuangHatiCompletion(input: CompletionInput): PersonalizedCompletion {
  const safeEmotion: EmotionId =
    input.emotion && isValidEmotion(input.emotion) ? input.emotion : 'ingin-tenang';

  const baseConfig =
    moodCompletionConfigs[safeEmotion] || moodCompletionConfigs['ingin-tenang'];

  const needChoice = getNeedChoice(safeEmotion, input.need);
  const intentionChoice = getIntentionChoice(
    safeEmotion,
    needChoice?.id ?? input.need,
    input.intention
  );
  const canonicalIntention: CanonicalIntention =
    intentionChoice?.canonicalIntention || 'tidak-khusus';

  // 1. Check exact (emotion:need:intention) deterministic override
  const exactKey = `${safeEmotion}:${needChoice?.id || ''}:${intentionChoice?.id || ''}`;
  const exactOverride = exactCombinationOverrides[exactKey];

  // 2. Determine mood-safe contextual detail from (moodTone + canonicalIntention)
  const toneGroup = getMoodToneGroup(safeEmotion);
  const fallbackIntentionDetail =
    canonicalIntention !== 'tidak-khusus'
      ? toneIntentionDetails[toneGroup][canonicalIntention] || ''
      : '';

  const title = exactOverride?.title || baseConfig.title;
  const message = exactOverride?.message || baseConfig.message;
  const contextualDetail = exactOverride?.contextualDetail ?? fallbackIntentionDetail;
  const closingReflection = exactOverride?.closingReflection || baseConfig.closingReflection;
  const suggestedNextAction =
    exactOverride?.suggestedNextAction ||
    getContextualNextAction(safeEmotion, canonicalIntention, baseConfig.suggestedNextAction);

  const sequenceSummary = buildSequenceSummary(
    input.practices,
    input.duration,
    needChoice?.summaryFocus
  );

  return {
    title,
    message,
    contextualDetail,
    closingReflection,
    suggestedNextAction,
    sequenceSummary,
    atmosphere: baseConfig.atmosphere,
  };
}

export function getCompletionAtmosphereForMood(emotion: EmotionId | null): CompletionAtmosphere {
  const safeEmotion: EmotionId = emotion && isValidEmotion(emotion) ? emotion : 'ingin-tenang';
  return (moodCompletionConfigs[safeEmotion] || moodCompletionConfigs['ingin-tenang']).atmosphere;
}

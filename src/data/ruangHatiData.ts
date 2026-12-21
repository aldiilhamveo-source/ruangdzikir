/**
 * Ruang Hati — 100% Offline Curated Reflection Data & Deterministic Recommendation Engine
 * All Quranic verses, dzikir, and supplications are curated from authentic, verified sources.
 * Optional repetition counts are explicitly distinguished from sourced Sunnah recommendations.
 */

import {
  EmotionId,
  NeedId,
  IntentionId,
  DurationMinutes,
  CanonicalNeed,
  CanonicalIntention,
  RuangHatiAnswers,
  RuangHatiChoice,
  RuangHatiQuestion,
  ContextualNeedChoice,
  ContextualNeedQuestionConfig,
  ContextualIntentionChoice,
  ContextualIntentionQuestionConfig,
  IntentionTemplateKey,
  moodOptions,
  needMappings,
  intentionTemplates,
  intentionMappings,
  durationOptions,
  TOTAL_QUESTION_STEPS,
  isValidEmotion,
  getNeedConfigForEmotion,
  getNeedChoice,
  getIntentionConfigForContext,
  getIntentionChoice,
  getContextualQuestion,
  reconcileAnswersAfterChange,
  getContextualAnswerLabel,
  isNonSpecificIntention,
  sanitizeSavedAnswers,
} from './ruangHatiContextEngine';

export {
  moodOptions,
  needMappings,
  intentionTemplates,
  intentionMappings,
  durationOptions,
  TOTAL_QUESTION_STEPS,
  isValidEmotion,
  getNeedConfigForEmotion,
  getNeedChoice,
  getIntentionConfigForContext,
  getIntentionChoice,
  getContextualQuestion,
  reconcileAnswersAfterChange,
  getContextualAnswerLabel,
  isNonSpecificIntention,
  sanitizeSavedAnswers,
};

export type {
  EmotionId,
  NeedId,
  IntentionId,
  DurationMinutes,
  CanonicalNeed,
  CanonicalIntention,
  RuangHatiAnswers,
  RuangHatiChoice,
  RuangHatiQuestion,
  ContextualNeedChoice,
  ContextualNeedQuestionConfig,
  ContextualIntentionChoice,
  ContextualIntentionQuestionConfig,
  IntentionTemplateKey,
};

export {
  moodCompletionConfigs,
  generateRuangHatiCompletion,
  getCompletionAtmosphereForMood,
} from './ruangHatiCompletionEngine';

export type {
  CompletionAudioProfile,
  CompletionAtmosphere,
  MoodCompletionConfig,
  CompletedPracticeRef,
  CompletionInput,
  PersonalizedCompletion,
} from './ruangHatiCompletionEngine';

export interface WorshipPractice {
  id: string;
  title: string;
  categoryLabel: string;
  arabic: string;
  latin: string;
  translation: string;
  source: string;
  /**
   * Repetition target ONLY when supported by a reliable hadith or general sunnah practice.
   * null means read calmly without a prescribed repetition count.
   */
  recommendedCount: number | null;
  /**
   * Explicitly clarifies whether the repetition count comes from a verified narration
   * or is simply a gentle personal reading suggestion.
   */
  practiceOrigin: 'sourced-sunnah' | 'personal-recommendation';
  countNote: string;
  reflectionNote: string;
  estimatedSeconds: number;
  emotions: EmotionId[];
  needs: CanonicalNeed[];
  intentions: CanonicalIntention[];
  priority: number;
}

export const RUANG_HATI_PRACTICES: ReadonlyArray<WorshipPractice> = [
  {
    id: 'istighfar-pembuka',
    title: 'Istighfar Pembuka Hati',
    categoryLabel: 'Istighfar',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
    latin: 'Astaghfirullāhal-‘aẓīm.',
    translation: 'Aku memohon ampun kepada Allah Yang Maha Agung.',
    source: 'Dzikir istighfar umum berdasarkan tuntunan Al-Qur’an dan Sunnah (HR. Abu Dawud & At-Tirmidzi)',
    recommendedCount: 3,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Saran pribadi: 3 kali perlahan untuk menenangkan napas (tidak mengikat)',
    reflectionNote: 'Tarik napas perlahan, lepaskan beban yang memenuhi pikiran, dan hadirkan rasa harap kepada ampunan Allah.',
    estimatedSeconds: 45,
    emotions: ['lelah', 'gelisah', 'sedih', 'cemas', 'kosong', 'ingin-tenang'],
    needs: ['memohon-ampun', 'menenangkan-pikiran', 'mendekatkan-diri'],
    intentions: ['diri-sendiri', 'tidak-khusus'],
    priority: 1,
  },
  {
    id: 'sayyidul-istighfar',
    title: 'Sayyidul Istighfar',
    categoryLabel: 'Istighfar Utama',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    latin:
      'Allāhumma anta rabbī lā ilāha illā anta, khalaqtanī wa ana ‘abduka, wa ana ‘alā ‘ahdika wa wa‘dika mastaṭa‘tu, a‘ūżu bika min syarri mā ṣana‘tu, abū’u laka bini‘matika ‘alayya, wa abū’u biżambī fagfir lī fa innahū lā yagfiruż-żunūba illā anta.',
    translation:
      'Ya Allah, Engkau adalah Rabb-ku, tiada sesembahan yang berhak disembah selain Engkau. Engkau menciptakanku dan aku adalah hamba-Mu. Aku setia pada perjanjian dan janji-Mu semampuku. Aku berlindung kepada-Mu dari keburukan yang kuperbuat. Aku mengakui nikmat-Mu kepadaku dan mengakui dosaku, maka ampunilah aku, karena sesungguhnya tiada yang mengampuni dosa selain Engkau.',
    source: 'HR. Al-Bukhari no. 6306',
    recommendedCount: 1,
    practiceOrigin: 'sourced-sunnah',
    countNote: 'Dibaca 1 kali dengan penuh penghayatan (riwayat shahih)',
    reflectionNote: 'Rasulullah ﷺ menyebut bacaan ini sebagai penghulu istighfar. Bacalah perlahan sambil meresapi setiap kalimatnya.',
    estimatedSeconds: 75,
    emotions: ['sedih', 'kosong', 'gelisah', 'ingin-tenang', 'lelah'],
    needs: ['memohon-ampun', 'mendekatkan-diri', 'memperkuat-iman'],
    intentions: ['diri-sendiri', 'tidak-khusus'],
    priority: 2,
  },
  {
    id: 'doa-nabi-yunus',
    title: 'Doa Nabi Yunus (Dzikir Dzun Nun)',
    categoryLabel: 'Doa Al-Qur’an',
    arabic: 'لَا إِلٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    latin: 'Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.',
    translation:
      'Tidak ada Tuhan selain Engkau. Maha Suci Engkau. Sungguh, aku termasuk orang-orang yang zalim.',
    source: 'QS. Al-Anbiya: 87 & HR. At-Tirmidzi no. 3505',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Bacalah dengan tenang tanpa batasan jumlah wajib',
    reflectionNote: 'Doa penuh kerendahan hati saat jiwa terasa sempit, gelisah, atau menghadapi jalan buntu.',
    estimatedSeconds: 60,
    emotions: ['sedih', 'cemas', 'gelisah', 'kesepian', 'lelah', 'kosong'],
    needs: ['menghadapi-kesulitan', 'menenangkan-pikiran', 'memohon-ampun', 'memohon-kemudahan'],
    intentions: ['diri-sendiri', 'masa-depan', 'tidak-khusus'],
    priority: 3,
  },
  {
    id: 'doa-hilang-gundah',
    title: 'Doa Berlindung dari Gundah & Sedih',
    categoryLabel: 'Doa Sunnah',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
    latin:
      'Allāhumma innī a‘ūżu bika minal-hammi wal-ḥazani, wal-‘ajzi wal-kasali, wal-jubni wal-bukhli, wa ḍala‘id-daini wa galabatir-rijāl.',
    translation:
      'Ya Allah, sesungguhnya aku berlindung kepada-Mu dari kegelisahan dan kesedihan, dari kelemahan dan kemalasan, dari sifat pengecut dan kikir, serta dari lilitan utang dan tekanan orang lain.',
    source: 'HR. Al-Bukhari no. 6369',
    recommendedCount: 1,
    practiceOrigin: 'sourced-sunnah',
    countNote: 'Doa ma’tsur yang sering dibaca Rasulullah ﷺ',
    reflectionNote: 'Serahkan segala rasa cemas atas masa depan dan kesedihan atas masa lalu kepada Allah Yang Maha Menjaga.',
    estimatedSeconds: 60,
    emotions: ['sedih', 'cemas', 'gelisah', 'lelah', 'butuh-semangat'],
    needs: ['menenangkan-pikiran', 'meminta-perlindungan', 'menghadapi-kesulitan'],
    intentions: ['diri-sendiri', 'masa-depan', 'tidak-khusus'],
    priority: 4,
  },
  {
    id: 'hasbunallah',
    title: 'Dzikir Tawakal & Penyerahan Diri',
    categoryLabel: 'Dzikir Al-Qur’an',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    latin: 'Ḥasbunallāhu wa ni‘mal-wakīl.',
    translation: 'Cukuplah Allah menjadi Penolong bagi kami, dan Dia sebaik-baik Pelindung.',
    source: 'QS. Ali ‘Imran: 173 & HR. Al-Bukhari no. 4563',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Bacalah perlahan sesuai kelapangan hati (tidak ada jumlah wajib)',
    reflectionNote: 'Ketika pikiran terlalu lelah memikirkan hal di luar kendali, kalimat ini mengembalikan sandaran hanya kepada Allah.',
    estimatedSeconds: 50,
    emotions: ['cemas', 'gelisah', 'lelah', 'kesepian', 'butuh-semangat'],
    needs: ['menenangkan-pikiran', 'meminta-perlindungan', 'menghadapi-kesulitan', 'memperkuat-iman'],
    intentions: ['diri-sendiri', 'masa-depan', 'tidak-khusus'],
    priority: 5,
  },
  {
    id: 'ya-hayyu-ya-qayyum',
    title: 'Doa Memohon Perbaikan Segala Urusan',
    categoryLabel: 'Doa Sunnah',
    arabic:
      'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    latin:
      'Yā Ḥayyu yā Qayyūmu biraḥmatika astagīṡu, aṣliḥ lī sya’nī kullahū wa lā takilnī ilā nafsī ṭarfata ‘ain.',
    translation:
      'Wahai Yang Maha Hidup lagi Maha Terus-Menerus Mengurus makhluk-Nya, dengan rahmat-Mu aku memohon pertolongan. Perbaikilah seluruh urusanku dan janganlah Engkau serahkan diriku kepada diriku sendiri meski sekejap mata.',
    source: 'HR. An-Nasa’i dalam As-Sunan Al-Kubra no. 10405 (Hasan)',
    recommendedCount: 1,
    practiceOrigin: 'sourced-sunnah',
    countNote: 'Dibaca 1 kali dengan penuh tawakal (riwayat hasan)',
    reflectionNote: 'Pengingat lembut bahwa kita tidak harus menanggung semuanya seorang diri; Allah selalu dekat untuk menolong.',
    estimatedSeconds: 60,
    emotions: ['lelah', 'cemas', 'butuh-semangat', 'kesepian', 'kosong'],
    needs: ['memohon-kemudahan', 'menghadapi-kesulitan', 'mendekatkan-diri'],
    intentions: ['diri-sendiri', 'masa-depan', 'tidak-khusus'],
    priority: 6,
  },
  {
    id: 'doa-kemudahan',
    title: 'Doa Memohon Kemudahan',
    categoryLabel: 'Doa Sunnah',
    arabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
    latin:
      'Allāhumma lā sahla illā mā ja‘altahū sahlā, wa anta taj‘alul-ḥazna iżā syi’ta sahlā.',
    translation:
      'Ya Allah, tidak ada kemudahan kecuali yang Engkau jadikan mudah. Dan Engkau menjadikan kesedihan (kesulitan), jika Engkau kehendaki, pasti akan menjadi mudah.',
    source: 'HR. Ibnu Hibban no. 974 (Shahih)',
    recommendedCount: 1,
    practiceOrigin: 'sourced-sunnah',
    countNote: 'Doa shahih saat menghadapi urusan yang terasa berat',
    reflectionNote: 'Setiap urusan yang tampak rumit menjadi ringan apabila Allah membukakan jalannya.',
    estimatedSeconds: 50,
    emotions: ['lelah', 'cemas', 'butuh-semangat', 'gelisah'],
    needs: ['memohon-kemudahan', 'menghadapi-kesulitan'],
    intentions: ['diri-sendiri', 'masa-depan', 'tidak-khusus'],
    priority: 7,
  },
  {
    id: 'doa-lapang-dada',
    title: 'Doa Kelapangan Dada (Nabi Musa)',
    categoryLabel: 'Doa Al-Qur’an',
    arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي',
    latin: 'Rabbisyraḥ lī ṣadrī, wa yassir lī amrī.',
    translation: 'Ya Rabb-ku, lapangkanlah dadaku dan mudahkanlah untukku urusanku.',
    source: 'QS. Taha: 25–26',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Bacalah dengan tenang tanpa batasan jumlah wajib',
    reflectionNote: 'Doa singkat dari Al-Qur’an untuk memohon hati yang lapang serta langkah yang dimudahkan.',
    estimatedSeconds: 45,
    emotions: ['cemas', 'gelisah', 'butuh-semangat', 'ingin-tenang', 'lelah'],
    needs: ['memohon-kemudahan', 'menenangkan-pikiran', 'menghadapi-kesulitan'],
    intentions: ['diri-sendiri', 'masa-depan', 'tidak-khusus'],
    priority: 8,
  },
  {
    id: 'dzikir-perlindungan',
    title: 'Dzikir Perlindungan dari Mudarat',
    categoryLabel: 'Dzikir Perlindungan',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    latin:
      'Bismillāhillażī lā yaḍurru ma‘asmihī syai’un fil-arḍi wa lā fis-samā’i wa huwas-samī‘ul-‘alīm.',
    translation:
      'Dengan nama Allah yang bersama nama-Nya tidak ada sesuatu pun di bumi maupun di langit yang dapat membahayakan, dan Dia Maha Mendengar lagi Maha Mengetahui.',
    source: 'HR. Abu Dawud no. 5088 & At-Tirmidzi no. 3388 (Hasan Shahih)',
    recommendedCount: 3,
    practiceOrigin: 'sourced-sunnah',
    countNote: 'Anjuran riwayat shahih: dibaca 3 kali di pagi dan petang',
    reflectionNote: 'Hadirkan rasa aman karena penjagaan Allah meliputi dirimu dan orang-orang yang kamu cintai.',
    estimatedSeconds: 60,
    emotions: ['cemas', 'gelisah', 'kesepian', 'ingin-tenang'],
    needs: ['meminta-perlindungan', 'menenangkan-pikiran'],
    intentions: ['diri-sendiri', 'keluarga', 'orang-tua', 'tidak-khusus'],
    priority: 9,
  },
  {
    id: 'doa-teguh-hati',
    title: 'Doa Keteguhan Hati & Iman',
    categoryLabel: 'Doa Sunnah',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    latin: 'Yā muqallibal-qulūbi ṡabbit qalbī ‘alā dīnik.',
    translation: 'Wahai Dzat Yang Maha Membolak-balikkan hati, teguhkanlah hatiku di atas agama-Mu.',
    source: 'HR. At-Tirmidzi no. 2140 (Shahih)',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Doa yang paling sering dibaca Rasulullah ﷺ (tanpa hitungan wajib)',
    reflectionNote: 'Saat hati terasa kosong atau iman naik-turun, mintalah keteguhan langsung kepada Pemilik hati.',
    estimatedSeconds: 45,
    emotions: ['kosong', 'gelisah', 'kesepian', 'ingin-tenang', 'butuh-semangat'],
    needs: ['memperkuat-iman', 'mendekatkan-diri'],
    intentions: ['diri-sendiri', 'tidak-khusus'],
    priority: 10,
  },
  {
    id: 'doa-rahmat-petunjuk',
    title: 'Doa Memohon Rahmat & Keteguhan Petunjuk',
    categoryLabel: 'Doa Al-Qur’an',
    arabic: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً ۚ إِنَّكَ أَنْتَ الْوَهَّابُ',
    latin:
      'Rabbanā lā tuzig qulūbanā ba‘da iż hadaitanā wa hab lanā mil ladunka raḥmatan innaka antal-wahhāb.',
    translation:
      'Ya Rabb kami, janganlah Engkau condongkan hati kami kepada kesesatan setelah Engkau beri petunjuk kepada kami, dan karuniakanlah rahmat dari sisi-Mu. Sesungguhnya Engkau Maha Pemberi.',
    source: 'QS. Ali ‘Imran: 8',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Dibaca dengan tenang dan penuh penghayatan',
    reflectionNote: 'Memohon agar hati selalu terjaga di atas hidayah dan diliputi kasih sayang Allah.',
    estimatedSeconds: 55,
    emotions: ['kosong', 'ingin-tenang', 'bahagia', 'bersyukur'],
    needs: ['memperkuat-iman', 'mendekatkan-diri'],
    intentions: ['diri-sendiri', 'keluarga', 'masa-depan', 'tidak-khusus'],
    priority: 11,
  },
  {
    id: 'doa-syukur-ibadah',
    title: 'Doa Syukur & Kekuatan Ibadah',
    categoryLabel: 'Doa Sunnah',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    latin: 'Allāhumma a‘innī ‘alā żikrika wa syukrika wa ḥusni ‘ibādatik.',
    translation:
      'Ya Allah, tolonglah aku untuk senantiasa mengingat-Mu, bersyukur kepada-Mu, dan memperindah ibadahku kepada-Mu.',
    source: 'HR. Abu Dawud no. 1522 & An-Nasa’i no. 1303 (Shahih)',
    recommendedCount: 1,
    practiceOrigin: 'sourced-sunnah',
    countNote: 'Wasiat khusus Rasulullah ﷺ kepada Mu’adz bin Jabal',
    reflectionNote: 'Syukur sejati bukan hanya di lisan, melainkan memohon pertolongan Allah agar hati tetap dekat dengan-Nya.',
    estimatedSeconds: 50,
    emotions: ['bahagia', 'bersyukur', 'ingin-tenang', 'butuh-semangat'],
    needs: ['bersyukur', 'mendekatkan-diri', 'memperkuat-iman'],
    intentions: ['diri-sendiri', 'tidak-khusus'],
    priority: 12,
  },
  {
    id: 'tasbih-ringan-agung',
    title: 'Tasbih yang Dicintai Allah',
    categoryLabel: 'Dzikir Ringan',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    latin: 'Subḥānallāhi wa biḥamdihī, subḥānallāhil-‘aẓīm.',
    translation: 'Maha Suci Allah dengan segala puji bagi-Nya, Maha Suci Allah Yang Maha Agung.',
    source: 'HR. Al-Bukhari no. 6406 & Muslim no. 2694',
    recommendedCount: 7,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Saran pribadi: 7 kali perlahan (tidak ada batasan wajib; boleh dibaca lebih)',
    reflectionNote: 'Dua kalimat yang ringan di lisan, berat dalam timbangan amal, dan dicintai oleh Allah Yang Maha Pengasih.',
    estimatedSeconds: 65,
    emotions: ['bahagia', 'bersyukur', 'ingin-tenang', 'lelah', 'kosong'],
    needs: ['bersyukur', 'menenangkan-pikiran', 'mendekatkan-diri'],
    intentions: ['diri-sendiri', 'tidak-khusus'],
    priority: 13,
  },
  {
    id: 'hauqalah',
    title: 'Dzikir Hauqalah (Sumber Kekuatan)',
    categoryLabel: 'Dzikir Kekuatan',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    latin: 'Lā ḥaula wa lā quwwata illā billāh.',
    translation: 'Tiada daya dan tiada upaya melainkan dengan pertolongan Allah.',
    source: 'HR. Al-Bukhari no. 4205 & Muslim no. 2704',
    recommendedCount: 7,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Saran pribadi: 7 kali dengan tenang (tidak mengikat)',
    reflectionNote: 'Salah satu perbendaharaan surga; menguatkan jiwa saat merasa letih atau kehilangan semangat.',
    estimatedSeconds: 55,
    emotions: ['lelah', 'butuh-semangat', 'sedih', 'kesepian'],
    needs: ['menghadapi-kesulitan', 'memohon-kemudahan', 'memperkuat-iman'],
    intentions: ['diri-sendiri', 'masa-depan', 'tidak-khusus'],
    priority: 14,
  },
  {
    id: 'doa-orang-tua',
    title: 'Doa untuk Kedua Orang Tua',
    categoryLabel: 'Doa Al-Qur’an',
    arabic: 'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    latin: 'Rabbigfir lī wa liwālidayya warḥamhumā kamā rabbayānī ṣagīrā.',
    translation:
      'Ya Rabb-ku, ampunilah aku dan kedua orang tuaku, serta sayangilah keduanya sebagaimana mereka telah mendidikku sewaktu kecil.',
    source: 'QS. Nuh: 28 & QS. Al-Isra: 24',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Panjatkan dengan tulus sambil mengingat kebaikan kedua orang tua',
    reflectionNote: 'Hadiah terindah yang selalu sampai bagi orang tua adalah doa yang tulus dari hati anaknya.',
    estimatedSeconds: 55,
    emotions: ['bahagia', 'bersyukur', 'sedih', 'ingin-tenang', 'kesepian'],
    needs: ['bersyukur', 'mendekatkan-diri', 'memohon-ampun'],
    intentions: ['orang-tua'],
    priority: 15,
  },
  {
    id: 'doa-keluarga',
    title: 'Doa Ketenangan & Kebaikan Keluarga',
    categoryLabel: 'Doa Al-Qur’an',
    arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    latin:
      'Rabbanā hab lanā min azwājinā wa żurriyyātinā qurrata a‘yuniw waj‘alnā lil-muttaqīna imāmā.',
    translation:
      'Ya Rabb kami, anugerahkanlah kepada kami pasangan dan keturunan kami sebagai penyejuk hati, dan jadikanlah kami teladan bagi orang-orang yang bertakwa.',
    source: 'QS. Al-Furqan: 74',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Dibaca dengan tenang sesuai kelapangan hati',
    reflectionNote: 'Memohon agar keluarga senantiasa berada dalam penjagaan, kehangatan, dan keberkahan Allah.',
    estimatedSeconds: 55,
    emotions: ['bahagia', 'bersyukur', 'cemas', 'ingin-tenang', 'lelah'],
    needs: ['meminta-perlindungan', 'bersyukur', 'memohon-kemudahan'],
    intentions: ['keluarga'],
    priority: 16,
  },
  {
    id: 'doa-untuk-seseorang',
    title: 'Doa Kebaikan & Kelapangan Hati untuk Sesama',
    categoryLabel: 'Doa Al-Qur’an',
    arabic:
      'رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِلَّذِينَ آمَنُوا رَبَّنَا إِنَّكَ رَءُوفٌ رَحِيمٌ',
    latin:
      'Rabbanagfir lanā wa li’ikhwāninallażīna sabaqūnā bil-īmāni wa lā taj‘al fī qulūbinā gillal lillażīna āmanū rabbanā innaka ra’ūfur raḥīm.',
    translation:
      'Ya Rabb kami, ampunilah kami dan saudara-saudara kami yang telah beriman lebih dahulu dari kami, dan janganlah Engkau tanamkan kedengkian dalam hati kami terhadap orang-orang yang beriman. Ya Rabb kami, sungguh Engkau Maha Penyantun lagi Maha Penyayang.',
    source: 'QS. Al-Hasyr: 10',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Sebutkan nama seseorang yang kamu doakan di dalam hatimu setelah membacanya',
    reflectionNote: 'Mendoakan kebaikan bagi seseorang secara diam-diam melembutkan hati dan mendatangkan kebaikan bagi yang mendoakan.',
    estimatedSeconds: 65,
    emotions: ['bahagia', 'sedih', 'kesepian', 'ingin-tenang', 'bersyukur'],
    needs: ['memohon-ampun', 'mendekatkan-diri', 'menenangkan-pikiran'],
    intentions: ['seseorang'],
    priority: 17,
  },
  {
    id: 'doa-sapu-jagat',
    title: 'Doa Kebaikan Dunia & Akhirat',
    categoryLabel: 'Doa Al-Qur’an',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    latin:
      'Rabbanā ātinā fid-dunyā ḥasanataw wa fil-ākhirati ḥasanataw wa qinā ‘ażāban-nār.',
    translation:
      'Ya Rabb kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka.',
    source: 'QS. Al-Baqarah: 201 & HR. Al-Bukhari no. 4522',
    recommendedCount: 1,
    practiceOrigin: 'sourced-sunnah',
    countNote: 'Doa yang paling sering dipanjatkan Nabi ﷺ',
    reflectionNote: 'Mencakup seluruh harapan baik untuk hari ini, masa depan di dunia, hingga keselamatan di akhirat.',
    estimatedSeconds: 50,
    emotions: ['bahagia', 'bersyukur', 'cemas', 'butuh-semangat', 'ingin-tenang'],
    needs: ['memohon-kemudahan', 'bersyukur', 'meminta-perlindungan'],
    intentions: ['masa-depan', 'diri-sendiri', 'keluarga', 'tidak-khusus'],
    priority: 18,
  },
  {
    id: 'doa-kebaikan-takdir',
    title: 'Doa Harapan Kebaikan (Nabi Musa)',
    categoryLabel: 'Doa Al-Qur’an',
    arabic: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
    latin: 'Rabbi innī limā anzalta ilayya min khairin faqīr.',
    translation:
      'Ya Rabb-ku, sesungguhnya aku sangat memerlukan sesuatu kebaikan yang Engkau turunkan kepadaku.',
    source: 'QS. Al-Qasas: 24',
    recommendedCount: null,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Dibaca perlahan dengan rasa harap kepada karunia Allah',
    reflectionNote: 'Ungkapan jujur seorang hamba yang membuka diri terhadap segala kebaikan yang Allah siapkan di masa depan.',
    estimatedSeconds: 45,
    emotions: ['kesepian', 'kosong', 'butuh-semangat', 'lelah', 'cemas'],
    needs: ['memohon-kemudahan', 'mendekatkan-diri'],
    intentions: ['masa-depan', 'diri-sendiri'],
    priority: 19,
  },
  {
    id: 'shalawat-penutup',
    title: 'Shalawat Penenang Jiwa',
    categoryLabel: 'Shalawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ',
    latin: 'Allāhumma ṣalli ‘alā Muḥammadiw wa ‘alā āli Muḥammad.',
    translation: 'Ya Allah, limpahkanlah rahmat kepada Nabi Muhammad dan keluarga Nabi Muhammad.',
    source: 'HR. Al-Bukhari no. 3370 & Muslim no. 406',
    recommendedCount: 3,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Saran pribadi: 3 kali sebagai penutup doa yang lembut (tidak mengikat)',
    reflectionNote: 'Menutup rangkaian dzikir dan doa dengan bershalawat membawa ketenangan serta harapan terkabulnya doa.',
    estimatedSeconds: 50,
    emotions: ['bahagia', 'bersyukur', 'sedih', 'ingin-tenang', 'lelah', 'kosong', 'kesepian'],
    needs: ['mendekatkan-diri', 'menenangkan-pikiran', 'bersyukur', 'memperkuat-iman'],
    intentions: ['diri-sendiri', 'keluarga', 'orang-tua', 'seseorang', 'masa-depan', 'tidak-khusus'],
    priority: 20,
  },
  {
    id: 'tahmid-syukur',
    title: 'Tahmid & Pujian Syukur',
    categoryLabel: 'Dzikir Syukur',
    arabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    latin: 'Al-ḥamdu lillāhi rabbil-‘ālamīn.',
    translation: 'Segala puji bagi Allah, Rabb seluruh alam.',
    source: 'QS. Al-Fatihah: 2 & HR. Muslim no. 223',
    recommendedCount: 10,
    practiceOrigin: 'personal-recommendation',
    countNote: 'Saran pribadi: 10 kali perlahan sambil mengingat nikmat hari ini (tidak mengikat)',
    reflectionNote: 'Mengingat kembali nikmat kecil maupun besar yang masih Allah titipkan hari ini.',
    estimatedSeconds: 60,
    emotions: ['bahagia', 'bersyukur', 'ingin-tenang'],
    needs: ['bersyukur', 'mendekatkan-diri'],
    intentions: ['diri-sendiri', 'keluarga', 'orang-tua', 'tidak-khusus'],
    priority: 21,
  },
];

const EMOTION_COPY: Record<EmotionId, { title: string; intro: string }> = {
  bahagia: {
    title: 'Untuk Hati yang Sedang Berbahagia',
    intro: 'Ikat kebahagiaan hari ini dengan syukur dan dzikir, agar nikmatnya semakin berkah dan menenangkan.',
  },
  sedih: {
    title: 'Untuk Hati yang Sedang Bersedih',
    intro: 'Tidak apa-apa merasa sedih. Luangkan waktu sejenak untuk mengadu kepada Allah Yang Maha Mendengar.',
  },
  cemas: {
    title: 'Untuk Hati yang Sedang Cemas',
    intro: 'Perlahan tenangkan napasmu. Serahkan segala kekhawatiran kepada Allah Yang Maha Menjaga setiap langkahmu.',
  },
  lelah: {
    title: 'Untuk Hati yang Sedang Lelah',
    intro: 'Luangkan beberapa menit untuk beristirahat sejenak, mengingat Allah, dan memulihkan kembali kekuatan batinmu.',
  },
  'ingin-tenang': {
    title: 'Untuk Hati yang Merindukan Ketenangan',
    intro: 'Hadirkan jeda sejenak dari riuhnya hari. Biarkan dzikir menuntun pikiranmu menuju keteduhan.',
  },
  gelisah: {
    title: 'Untuk Hati yang Sedang Gelisah',
    intro: 'Saat pikiran terasa penuh, dzikir menjadi tempat pulang yang lembut untuk menenangkan kembali dadamu.',
  },
  bersyukur: {
    title: 'Untuk Hati yang Penuh Syukur',
    intro: 'Rayakan nikmat hari ini dengan pujian dan doa terbaik agar Allah senantiasa menambah keberkahan-Nya.',
  },
  kesepian: {
    title: 'Untuk Hati yang Merasa Sendiri',
    intro: 'Ingatlah bahwa Allah lebih dekat dari apa pun yang kamu bayangkan. Bermunajatlah dengan tenang di sini.',
  },
  'butuh-semangat': {
    title: 'Untuk Hati yang Membutuhkan Kekuatan',
    intro: 'Perbarui kembali tekadmu dengan memohon pertolongan dan kemudahan dari Allah Yang Maha Kuasa.',
  },
  kosong: {
    title: 'Untuk Hati yang Terasa Kosong',
    intro: 'Isi kembali ruang sunyi di dalam dirimu secara perlahan dengan mengingat Allah dan memohon keteguhan hati.',
  },
};

const INTENTION_ADDON: Record<CanonicalIntention, string> = {
  'diri-sendiri': 'Rangkaian ini juga diarahkan untuk kebaikan dan ketenangan dirimu sendiri.',
  keluarga: 'Di dalamnya turut disertakan doa khusus untuk kebaikan dan kehangatan keluargamu.',
  'orang-tua': 'Di dalamnya turut disertakan doa tulus untuk kesehatan, ampunan, dan keberkahan kedua orang tuamu.',
  seseorang: 'Di dalamnya disertakan doa kebaikan yang bisa kamu niatkan bagi seseorang yang sedang kamu ingat.',
  'masa-depan': 'Di dalamnya disertakan doa penuh harap untuk masa depan dan langkah terbaik di hadapanmu.',
  'tidak-khusus': '',
};

export interface PersonalizedGuide {
  id: string;
  title: string;
  description: string;
  intentionNote: string;
  estimatedMinutes: DurationMinutes;
  practices: WorshipPractice[];
  answers: {
    emotion: EmotionId;
    need: NeedId;
    intention: IntentionId;
    duration: DurationMinutes;
  };
}

const INTENTION_PRACTICE_MAP: Partial<Record<CanonicalIntention, string>> = {
  'orang-tua': 'doa-orang-tua',
  keluarga: 'doa-keluarga',
  seseorang: 'doa-untuk-seseorang',
  'masa-depan': 'doa-sapu-jagat',
};

const DURATION_TO_COUNT: Record<DurationMinutes, number> = {
  3: 3,
  5: 4,
  10: 5,
  15: 6,
};

/**
 * Modular rule-based guide mapping table connecting contextual answers
 * to verified local Quran & Sunnah practices.
 */
export const guideMappings = {
  emotionCopy: EMOTION_COPY,
  intentionFallbackNote: INTENTION_ADDON,
  intentionPracticeMap: INTENTION_PRACTICE_MAP,
  durationToCount: DURATION_TO_COUNT,
  closingPracticeId: 'shalawat-penutup' as const,
} as const;

/**
 * Deterministic recommendation engine:
 * Considers all 4 answers (emotional state, contextual need, contextual personal intention,
 * and available duration) to curate an authentic, verified local dzikir & doa sequence.
 * Zero AI APIs, zero network calls, never dynamically generates religious text.
 */
export function generateRuangHatiGuide(rawAnswers: RuangHatiAnswers): PersonalizedGuide {
  const emotion: EmotionId =
    rawAnswers.emotion && isValidEmotion(rawAnswers.emotion) ? rawAnswers.emotion : 'ingin-tenang';

  const needConfig = getNeedConfigForEmotion(emotion);
  const needChoice = getNeedChoice(emotion, rawAnswers.need) || needConfig.choices[0];
  const need: NeedId = needChoice.id;

  const intentionConfig = getIntentionConfigForContext(emotion, need);
  const intentionChoice =
    getIntentionChoice(emotion, need, rawAnswers.intention) || intentionConfig.choices[0];
  const intention: IntentionId = intentionChoice.id;

  const duration: DurationMinutes =
    rawAnswers.duration && DURATION_TO_COUNT[rawAnswers.duration] ? rawAnswers.duration : 5;

  const targetCount = guideMappings.durationToCount[duration];
  const emotionMeta = guideMappings.emotionCopy[emotion] || guideMappings.emotionCopy['ingin-tenang'];

  const [primaryNeed, secondaryNeed] = needChoice.canonicalNeeds;
  const canonicalIntention: CanonicalIntention = intentionChoice.canonicalIntention;
  const guaranteedPracticeId =
    intentionChoice.guaranteedPracticeId || guideMappings.intentionPracticeMap[canonicalIntention];

  // Deterministic multi-factor scoring across all 4 contextual dimensions
  const scored = RUANG_HATI_PRACTICES.map((practice) => {
    let score = 0;
    if (practice.emotions.includes(emotion)) score += 5;
    if (primaryNeed && practice.needs.includes(primaryNeed)) score += 7;
    if (secondaryNeed && practice.needs.includes(secondaryNeed)) score += 4;
    if (practice.intentions.includes(canonicalIntention)) score += 4;
    if (guaranteedPracticeId && practice.id === guaranteedPracticeId) score += 10;
    return { practice, score };
  }).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.practice.priority - b.practice.priority;
  });

  const selected: WorshipPractice[] = [];
  const usedIds = new Set<string>();

  const addById = (id: string) => {
    if (usedIds.has(id)) return;
    const found = RUANG_HATI_PRACTICES.find((p) => p.id === id);
    if (found) {
      selected.push(found);
      usedIds.add(id);
    }
  };

  const isUnrelatedIntentionOnlyPractice = (practiceId: string): boolean => {
    if (practiceId === guaranteedPracticeId) return false;
    return (
      (practiceId === 'doa-orang-tua' && canonicalIntention !== 'orang-tua') ||
      (practiceId === 'doa-keluarga' && canonicalIntention !== 'keluarga') ||
      (practiceId === 'doa-untuk-seseorang' && canonicalIntention !== 'seseorang')
    );
  };

  // 1. Opening anchor tailored to emotional state & contextual need
  const openingId =
    needChoice.preferredOpening ||
    (emotion === 'bahagia' || emotion === 'bersyukur' || primaryNeed === 'bersyukur'
      ? 'tahmid-syukur'
      : primaryNeed === 'memohon-ampun'
      ? 'sayyidul-istighfar'
      : 'istighfar-pembuka');
  addById(openingId);

  // 2. Reserve tail slots for intention-matched prayer and closing shalawat (when applicable)
  const needsTailIntentionSlot = Boolean(guaranteedPracticeId && !usedIds.has(guaranteedPracticeId));
  const closingPracticeId = guideMappings.closingPracticeId;
  const needsClosingSlot = duration >= 10 && closingPracticeId !== guaranteedPracticeId;
  const reservedTailCount = (needsTailIntentionSlot ? 1 : 0) + (needsClosingSlot ? 1 : 0);
  const coreSlots = Math.max(1, targetCount - selected.length - reservedTailCount);

  // 3. Fill core practices strictly by deterministic top score
  for (const { practice } of scored) {
    if (selected.length >= 1 + coreSlots) break;
    if (usedIds.has(practice.id)) continue;
    if (practice.id === guaranteedPracticeId || practice.id === closingPracticeId) continue;
    if (isUnrelatedIntentionOnlyPractice(practice.id)) continue;
    selected.push(practice);
    usedIds.add(practice.id);
  }

  // 4. Insert contextual intention-matched practice near the end
  if (needsTailIntentionSlot && guaranteedPracticeId && selected.length < targetCount) {
    addById(guaranteedPracticeId);
  }

  // 5. Add calm shalawat closing for longer durations (10 / 15 min)
  if (needsClosingSlot && selected.length < targetCount) {
    addById(closingPracticeId);
  }

  // 6. Safe fallback guarantee if fewer than targetCount
  for (const { practice } of scored) {
    if (selected.length >= targetCount) break;
    if (usedIds.has(practice.id)) continue;
    if (isUnrelatedIntentionOnlyPractice(practice.id)) continue;
    selected.push(practice);
    usedIds.add(practice.id);
  }

  const contextualDescription = needChoice.summaryFocus
    ? `${emotionMeta.intro} Rangkaian ini difokuskan untuk ${needChoice.summaryFocus}.`
    : emotionMeta.intro;

  const contextualIntentionNote =
    intentionChoice.intentionNote || guideMappings.intentionFallbackNote[canonicalIntention];

  return {
    id: `${emotion}_${need}_${intention}_${duration}`,
    title: emotionMeta.title,
    description: contextualDescription,
    intentionNote: contextualIntentionNote,
    estimatedMinutes: duration,
    practices: selected.slice(0, targetCount),
    answers: { emotion, need, intention, duration },
  };
}

export function getAnswerLabel(
  field: keyof RuangHatiAnswers,
  value: string | number | null,
  contextAnswers?: Partial<RuangHatiAnswers>
): string {
  return getContextualAnswerLabel(field, value, contextAnswers);
}

export interface AfterPrayerStep {
  id: string;
  title: string;
  type: 'counter' | 'read';
  target: number;
  arabic: string;
  latin: string;
  translation: string;
  source?: string;
  description?: string;
}

export const afterPrayerGuide: AfterPrayerStep[] = [
  {
    id: "istighfar-3x",
    title: "Istighfar 3x",
    type: "counter",
    target: 3,
    arabic: "أَسْتَغْفِرُ اللَّهَ",
    latin: "Astaghfirullah",
    translation: "Aku memohon ampun kepada Allah.",
    source: "HR. Muslim",
    description: "Membaca istighfar sebanyak tiga kali sebagai pembuka dzikir setelah sholat."
  },
  {
    id: "doa-keselamatan",
    title: "Doa Keselamatan",
    type: "read",
    target: 1,
    arabic: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
    latin: "Allahumma antas salam wa minkas salam, tabarakta ya dzal jalali wal ikram.",
    translation: "Ya Allah, Engkaulah sumber keselamatan dan dari-Mu datang keselamatan. Maha Suci Engkau, wahai Tuhan yang memiliki keagungan dan kemuliaan.",
    source: "HR. Muslim",
    description: "Doa memohon perlindungan keselamatan lahir batin langsung setelah istighfar."
  },
  {
    id: "tahlil-pujian",
    title: "Tahlil dan Pujian",
    type: "read",
    target: 1,
    arabic: "لَا إِلٰهَ إِلَّا اللهُ وَحْدَهُ Lَا شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيْرٌ",
    latin: "La ilaha illallah wahdahu la syarikalah, lahul mulku wa lahul hamdu wa huwa 'ala kulli syai'in qadir.",
    translation: "Tiada Tuhan selain Allah Yang Maha Esa, tiada sekutu bagi-Nya. Bagi-Nya segala kerajaan dan bagi-Nya segala puji, dan Dia Maha Kuasa atas segala sesuatu.",
    source: "HR. Bukhari & Muslim",
    description: "Membaca tahlil yang menegaskan tauhid dan mengagungkan Allah."
  },
  {
    id: "tasbih-33x",
    title: "Tasbih",
    type: "counter",
    target: 33,
    arabic: "سُبْحَانَ اللهِ",
    latin: "Subhanallah",
    translation: "Maha Suci Allah.",
    source: "HR. Muslim",
    description: "Membaca kalimat tasbih sebanyak 33 kali untuk menyucikan Allah dari segala kekurangan."
  },
  {
    id: "tahmid-33x",
    title: "Tahmid",
    type: "counter",
    target: 33,
    arabic: "الْحَمْدُ لِلَّهِ",
    latin: "Alhamdulillah",
    translation: "Segala puji bagi Allah.",
    source: "HR. Muslim",
    description: "Membaca kalimat tahmid sebanyak 33 kali atas limpahan nikmat dan karunia-Nya yang tiada henti."
  },
  {
    id: "takbir-33x",
    title: "Takbir",
    type: "counter",
    target: 33,
    arabic: "اللَّهُ أَكْبَرُ",
    latin: "Allahu Akbar",
    translation: "Allah Maha Besar.",
    source: "HR. Muslim",
    description: "Membaca kalimat takbir sebanyak 33 kali untuk mengagungkan kebesaran Allah SWT."
  },
  {
    id: "ayat-kursi",
    title: "Ayat Kursi",
    type: "read",
    target: 1,
    arabic: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    latin: "Allahu la ilaha illa huwal hayyul qayyum, la ta'khudhuhu sinatun wa la nawm, lahu ma fis samawati wa ma fil ard, man dhal ladhi yashfa'u 'indahu illa bi-idhnih, ya'lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bi-shay'im min 'ilmihi illa bima sha', wasi'a kursiyyuhus samawati wal ard, wa la ya'uduhu hifzhuhuma, wa huwal 'aliyyul 'adhim.",
    translation: "Allah, tidak ada tuhan selain Dia. Yang Maha Hidup, Yang terus-menerus mengurus (makhluk-Nya), tidak mengantuk dan tidak tidur. Milik-Nya apa yang ada di langit dan apa yang ada di bumi. Tidak ada yang dapat memberi syafaat di sisi-Nya tanpa izin-Nya. Dia mengetahui apa yang di hadapan mereka dan apa yang di belakang mereka, dan mereka tidak mengetahui sesuatu pun tentang ilmu-Nya melainkan apa yang Dia kehendaki. Kursi-Nya meliputi langit dan bumi. Dan Dia tidak merasa berat memelihara keduanya, dan Dia Maha Tinggi, Maha Besar.",
    source: "QS. Al-Baqarah: 255",
    description: "Ayat paling agung dalam Al-Qur'an. Dibaca setelah sholat sebagai jalan menuju surga."
  },
  {
    id: "surah-al-ikhlas",
    title: "Surah Al-Ikhlas",
    type: "read",
    target: 1,
    arabic: "بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ\nقُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾",
    latin: "Bismillahir-rahmanir-rahim. Qul huwallahu ahad. Allahus-samad. Lam yalid wa lam yulad. Wa lam yakul lahu kufuwan ahad.",
    translation: "Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang. Katakanlah (Muhammad), 'Dialah Allah, Yang Maha Esa. Allah tempat meminta segala sesuatu. (Allah) tidak beranak dan tidak pula diperanakkan. Dan tidak ada sesuatu yang setara dengan-Nya.'",
    source: "QS. Al-Ikhlas: 1-4",
    description: "Membaca Surah Keikhlasan yang bernilai sepertiga Al-Qur'an harian."
  },
  {
    id: "surah-al-falaq",
    title: "Surah Al-Falaq",
    type: "read",
    target: 1,
    arabic: "بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ\nقُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ﴿١﴾ مِن شَرِّ مَا خَلَقَ ﴿٢﴾ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ﴿٣﴾ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ﴿٤﴾ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ﴿٥﴾",
    latin: "Bismillahir-rahmanir-rahim. Qul a'udhu bi rabbil-falaq. Min syarri ma khalaq. Wa min syarri ghasiqin idha waqab. Wa min syarri-naffatsati fil-'uqad. Wa min syarri hasidin idha hasad.",
    translation: "Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang. Katakanlah, 'Aku berlindung kepada Tuhan yang menguasai subuh (fajar), dari kejahatan (makhluk) yang Dia ciptakan, dan dari kejahatan malam apabila telah gelap gulita, dan dari kejahatan (perempuan-perempuan) penyihir yang meniup pada buhul-buhul (talinya), dan dari kejahatan orang yang dengki apabila dia dengki.'",
    source: "QS. Al-Falaq: 1-5",
    description: "Membaca Surah perlindungan dari marabahaya kegelapan fisik dan metafisik."
  },
  {
    id: "surah-an-nas",
    title: "Surah An-Nas",
    type: "read",
    target: 1,
    arabic: "بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ\nقُلْ أَعُوذُ بِرَبِّ النَّاسِ ﴿١﴾ مَلِكِ النَّاسِ ﴿٢﴾ إِلَٰهِ النَّاسِ ﴿٣﴾ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ﴿٤﴾ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ﴿٥﴾ مِنَ الْجِنَّةِ وَالنَّاسِ ﴿٦﴾",
    latin: "Bismillahir-rahmanir-rahim. Qul a'udhu bi rabbin-nas. Malikin-nas. Ilahin-nas. Min syarril-waswasil-khannas. Alladhi yuwaswisu fi sudurin-nas. Minal-jinnati wan-nas.",
    translation: "Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang. Katakanlah, 'Aku berlindung kepada Tuhannya manusia, Raja manusia, Sembahan manusia, dari kejahatan (bisikan) setan yang bersembunyi, yang membisikkan (kejahatan) ke dalam dada manusia, dari (golongan) jin dan manusia.'",
    source: "QS. An-Nas: 1-6",
    description: "Membaca Surah penutup Al-Qur'an penangkal bisikan halus kebatilan setan.",
  },
  {
    id: "doa-penutup-sholat",
    title: "Doa Penutup fardhu",
    type: "read",
    target: 1,
    arabic: "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
    latin: "Allahumma a'inni 'ala dhikrika wa shukrika wa husni 'ibadatika.",
    translation: "Ya Allah, bantulah aku untuk selalu mengingat-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.",
    source: "HR. Abu Dawud",
    description: "Doa yang dipesan khusus Rasulullah kepada Mu'adz bin Jabal agar tidak ditinggalkan sehabis sholat fardhu."
  }
];

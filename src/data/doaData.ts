export interface DoaItem {
  id: string;
  title: string;
  category: 'pagi' | 'petang' | 'sholat' | 'pilihan' | 'hajat';
  categoryLabel: string;
  arabic: string;
  latin: string;
  translation: string;
  source?: string;
  repeatTarget: number; // Target counter, e.g. 1, 3, 33 times
  hajatCategory?: string;
  tags?: string[];
  description?: string;
}

export const dzikirSetelahSholat: DoaItem[] = [
  {
    id: "sholat-1",
    title: "Istighfar & Doa Keselamatan",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "أَسْتَغْفِرُ اللهَ (ثَلاَثًا). اللَّهُمَّ أَنْتَ السَّلاَمُ وَمِنْكَ السَّلاَمُ، تَبَارَكْتَ يَا ذَا الْجَلاَلِ وَالإِكْرَامِ.",
    latin: "Astaghfirullah (3x). Allahumma antas-salam wa minkas-salam, tabarakta ya dzal-jalali wal-ikram.",
    translation: "Aku memohon ampun kepada Allah (3x). Ya Allah, Engkau adalah Pemberi keselamatan, dan dari-Mu keselamatan, Maha Suci Engkau, wahai Tuhan Pemilik Keagungan dan Kemuliaan.",
    source: "HR. Muslim",
    repeatTarget: 3
  },
  {
    id: "sholat-2",
    title: "Zikir Tauhid & Puji Syukur",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "لاَ إِلَهَ إِلاَّ اللهُ وَحْدَهُ لاَ شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيْرٌ.",
    latin: "La ilaha illallahu wahdahu la syarika lah, lahul-mulku wa lahul-hamdu wa huwa ‘ala kulli syai’in qadir.",
    translation: "Tidak ada sesembahan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya. Bagi-Nya kerajaan dan bagi-Nya segala puji. Dan Dia Maha Kuasa atas segala sesuatu.",
    source: "HR. Bukhari & Muslim",
    repeatTarget: 1
  },
  {
    id: "sholat-3",
    title: "Doa Memohon Pertolongan Ibadah",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ.",
    latin: "Allahumma a'inni 'ala dhikrika, wa shyukrika, wa husni 'ibadatik.",
    translation: "Ya Allah, bantulah aku untuk mengingat-Mu, bersyukur kepada-Mu, dan beribadah dengan baik kepada-Mu.",
    source: "HR. Abu Dawud",
    repeatTarget: 1
  },
  {
    id: "sholat-4",
    title: "Tasbih (Maha Suci Allah)",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "سُبْحَانَ اللهِ",
    latin: "Subhanallah",
    translation: "Maha Suci Allah.",
    source: "HR. Muslim",
    repeatTarget: 33
  },
  {
    id: "sholat-5",
    title: "Tahmid (Segala Puji Bagi Allah)",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "الْحَمْدُ للهِ",
    latin: "Alhamdulillah",
    translation: "Segala puji bagi Allah.",
    source: "HR. Muslim",
    repeatTarget: 33
  },
  {
    id: "sholat-6",
    title: "Takbir (Allah Maha Besar)",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "اللهُ أَكْبَرُ",
    latin: "Allahu Akbar",
    translation: "Allah Maha Besar.",
    source: "HR. Muslim",
    repeatTarget: 33
  },
  {
    id: "sholat-7",
    title: "Tahlil Sempurna",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "لاَ إِلَهَ إِلاَّ اللهُ وَحْدَهُ لاَ شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيْرٌ.",
    latin: "La ilaha illallah wahdahu la syarika lah, lahul mulku wa lahul hamdu wa huwa 'ala kulli syai-in qadiir.",
    translation: "Tidak ada sesembahan yang berhak disembah selain Allah Yang Maha Esa, tidak ada sekutu bagi-Nya. Bagi-Nya kerajaan dan bagi-Nya pujian. Dan Dia Maha Kuasa atas segala sesuatu.",
    source: "HR. Muslim (Penutup dzikir 33x)",
    repeatTarget: 1
  },
  {
    id: "sholat-8",
    title: "Doa Perlindungan dari Api Neraka",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "اللَّهُمَّ أَجِرْنِي مِنَ النَّارِ",
    latin: "Allahumma ajirni minan-naar",
    translation: "Ya Allah, lindungilah aku dari api neraka.",
    source: "HR. Ahmad & Abu Dawud",
    repeatTarget: 7
  },
  {
    id: "dzikir-dzun-nun",
    title: "Dzikir Dzun Nun",
    category: "sholat",
    categoryLabel: "Setelah Sholat",
    arabic: "لَا إِلٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    latin: "Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.",
    translation: "Tidak ada Tuhan selain Engkau. Maha Suci Engkau. Sungguh, aku termasuk orang-orang yang zalim.",
    source: "QS. Al-Anbiya: 87",
    repeatTarget: 100,
    description: "Doa Nabi Yunus untuk memohon pertolongan Allah, ampunan, dan ketenangan hati."
  }
];

export const dzikirPagi: DoaItem[] = [
  {
    id: "pagi-1",
    title: "Membaca Ayat Kursi",
    category: "pagi",
    categoryLabel: "Dzikir Pagi",
    arabic: "اللهُ لاَ إِلَهَ إِلاَّ هُوَ الْحَيُّ الْقَيُّوْمُ، لاَ تَأْخُذُهُ سِنَةٌ وَلاَ نَوْمٌ، لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الأَرْضِ، مَن ذَا الَّذِيْ يَشْفَعُ عِنْدَهُ إِلاَّ بِإِذْنِهِ، يَعْلَمُ مَا بَيْنَ أَيْدِيْهِمْ وَمَا خَلْفَهُمْ، وَلاَ يُحِيْطُوْنَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلاَّ بِمَا شَاءَ، وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالأَرْضَ، وَلاَ يَؤُودُهُ حِفْظُهُمَا، وَهُوَ الْعَلِيُّ الْعَظِيْمُ.",
    latin: "Allahu la ilaha illa huwal hayyul qayyum, la ta'khudhuhu sinatuw wala nawm, lahu ma fis-samawati wa ma fil-ard context..., man dhal-ladhi yashfa'u 'indahu illa bi-idhnih, ya'lamu ma bayna aydihim wa ma khalfahum, wala yuhituna bishay'im min 'ilmihi illa bima sha', wasi'a kursiyyuhus-samawati wal-ard, wala ya'uduhu hifdhuhuma, wa huwal 'aliyyul 'adhim.",
    translation: "Allah, tidak ada sesembahan (yang berhak disembah) melainkan Dia Yang Hidup kekal lagi terus menerus mengurus (makhluk-Nya); tidak mengantuk dan tidak tidur. Kepunyaan-Nya apa yang di langit dan di bumi. Tiada yang dapat memberi syafaat di sisi Allah tanpa izin-Nya? Allah mengetahui apa-apa yang di hadapan mereka dan di belakang mereka, dan mereka tidak mengetahui apa-apa dari ilmu Allah melainkan apa yang dikehendaki-Nya. Kursi Allah meliputi langit dan bumi. Dan Allah tidak merasa berat memelihara keduanya, dan Allah Maha Tinggi lagi Maha Besar.",
    source: "HR. An-Nasa'i, At-Tabarani",
    repeatTarget: 1
  },
  {
    id: "pagi-2",
    title: "Surah Al-Ikhlas, Al-Falaq, An-Naas",
    category: "pagi",
    categoryLabel: "Dzikir Pagi",
    arabic: "قُلْ هُوَ اللهُ أَحَدٌ... قُلْ أَعُوْذُ بِرَبِّ الْفَلَقِ... قُل *أَعُوْذُ بِرَبِّ النَّاسِ...",
    latin: "Membaca Surah Al-Ikhlas (112), Al-Falaq (113), dan An-Naas (114).",
    translation: "Membaca masing-masing surah sebanyak 3 kali di waktu pagi dan petang, akan mencukupimu dari segala sesuatu keselamatan.",
    source: "HR. Abu Dawud & At-Tirmidzi",
    repeatTarget: 3
  },
  {
    id: "pagi-3",
    title: "Sayyidul Istighfar (Rajanya Istighfar)",
    category: "pagi",
    categoryLabel: "Dzikir Pagi",
    arabic: "اللَّهُمَّ أَنْتَ رَبِّي لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوْذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوْءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوْءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوْبَ إِلاَّ أَنْتَ.",
    latin: "Allahumma anta rabbi la ilaha illa anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min syarri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li, fa-innahu la yaghfirudh-dhunuba illa anta.",
    translation: "Ya Allah, Engkau adalah Rabbku, tidak ada sesembahan yang berhak disembah kecuali Engkau. Engkaulah yang menciptakanku. Aku adalah hamba-Mu. Aku akan setia pada perjanjianku pada-Mu sekadar kemampuanku. Aku berlindung kepada-Mu dari keburukan yang kuperbuat. Aku mengakui nikmat-Mu kepadaku dan aku mengakui dosaku, maka ampunilah aku. Sesungguhnya tiada yang mengampuni dosa kecuali Engkau.",
    source: "HR. Bukhari",
    repeatTarget: 1
  },
  {
    id: "pagi-4",
    title: "Doa Memohon Perlindungan Musibah",
    category: "pagi",
    categoryLabel: "Dzikir Pagi",
    arabic: "بِسْمِ اللهِ الَّذِي لاَ يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الأَرْضِ وَلاَ فِي السَّمَاءِ وَهُوَ السَّمِيْعُ الْعَلِيْمُ.",
    latin: "Bismillahilladzi la yadurru ma'as-mihi syai'un fil-ardhi wa la fis-sama'i wa huwas-sami'ul 'alim.",
    translation: "Dengan nama Allah yang bila menyebut nama-Nya, segala sesuatu di bumi dan langit tidak akan berbahaya, Dia-lah Yang Maha Mendengar lagi Maha Mengetahui.",
    source: "HR. Abu Dawud & At-Tirmidzi",
    repeatTarget: 3
  }
];

export const dzikirPetang: DoaItem[] = [
  {
    id: "petang-1",
    title: "Membaca Ayat Kursi",
    category: "petang",
    categoryLabel: "Dzikir Petang",
    arabic: "اللهُ لاَ إِلَهَ إِلاَّ هُوَ الْحَيُّ الْقَيُّوْمُ، لاَ تَأْخُذُهُ سِنَةٌ وَلاَ نَوْمٌ، لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الأَرْضِ...",
    latin: "Allahu la ilaha illa huwal hayyul qayyum, la ta'khudhuhu sinatuw wala nawm...",
    translation: "Allah, tidak ada sesembahan (yang berhak disembah) melainkan Dia Yang Hidup kekal lagi terus menerus mengurus...",
    source: "HR. An-Nasa'i",
    repeatTarget: 1
  },
  {
    id: "petang-2",
    title: "Perlindungan Sengatan Binatang & Kejahatan",
    category: "petang",
    categoryLabel: "Dzikir Petang",
    arabic: "أَعُوْذُ بِكَلِمَاتِ اللهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.",
    latin: "A'udhu bikalimatillahit-tammati min syarri ma khalaq.",
    translation: "Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari kejahatan makhluk yang diciptakan-Nya.",
    source: "HR. Muslim",
    repeatTarget: 3
  },
  {
    id: "petang-3",
    title: "Sayyidul Istighfar Petang",
    category: "petang",
    categoryLabel: "Dzikir Petang",
    arabic: "اللَّهُمَّ أَنْتَ رَبِّي لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ...",
    latin: "Allahumma anta rabbi la ilaha illa anta, khalaqtani wa ana 'abduka...",
    translation: "Ya Allah, Engkau adalah Rabbku, tidak ada sesembahan yang berhak disembah kecuali Engkau. Engkaulah yang menciptakanku. Aku adalah hamba-Mu...",
    source: "HR. Bukhari",
    repeatTarget: 1
  },
  {
    id: "petang-4",
    title: "Doa Keselamatan & Perlindungan Jiwa",
    category: "petang",
    categoryLabel: "Dzikir Petang",
    arabic: "بِسْمِ اللهِ الَّذِي لاَ يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الأَرْضِ وَلاَ فِي السَّمَاءِ وَهُوَ السَّمِيْعُ الْعَلِيْمُ.",
    latin: "Bismillahilladzi la yadurru ma'as-mihi syai'un fil-ardhi wa la fis-sama'i wa huwas-sami'ul 'alim.",
    translation: "Dengan nama Allah yang bila menyebut nama-Nya, segala sesuatu di bumi dan langit tidak akan berbahaya, Dia-lah Yang Maha Mendengar lagi Maha Mengetahui.",
    source: "HR. At-Tirmidzi",
    repeatTarget: 3
  }
];

export const doaPilihan: DoaItem[] = [
  {
    id: "doa-memulai-aktivitas",
    title: "Doa Memulai Aktivitas",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا",
    latin: "Allahumma inni as’aluka ‘ilman nafi’an, wa rizqan thayyiban, wa ‘amalan mutaqabbalan.",
    translation: "Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik, dan amal yang diterima.",
    source: "HR. Ibnu Majah",
    repeatTarget: 1
  },
  {
    id: "doa-kelancaran-aktivitas",
    title: "Doa Kelancaran Aktivitas",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "رَبِّ يَسِّرْ وَلَا تُعَسِّرْ",
    latin: "Rabbi yassir wa la tu’assir.",
    translation: "Ya Tuhanku, mudahkanlah dan jangan Engkau persulit.",
    source: "-",
    repeatTarget: 1
  },
  {
    id: "doa-ketenangan-hati",
    title: "Doa Ketenangan Hati",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "اللَّهُمَّ إِنِّي أَعُوْذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ.",
    latin: "Allahumma inni a'udhu bika minal-hammi wal-hazani, wal-'ajzi wal-kasali, wal-bukhli wal-jubni, wa dhala'id-dayni wa ghalabatir-rijal.",
    translation: "Ya Allah, sesungguhnya aku berlindung kepada-Mu dari keluh kesah dan rasa sedih, dari kelemahan dan kemalasan, dari sifat kikir dan penakut, serta dari lilitan utang dan penindasan orang.",
    source: "HR. Bukhari",
    repeatTarget: 1
  },
  {
    id: "doa-memohon-ampunan",
    title: "Doa Memohon Ampunan & Taubat",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ.",
    latin: "Rabbana dhalamna anfusana wa in lam taghfir lana wa tarhamna lanakunanna minal-khasirin.",
    translation: "Ya Tuhan kami, kami telah menzalimi diri kami sendiri. Jika Engkau tidak mengampuni kami dan memberi rahmat kepada kami, niscaya kami termasuk orang-orang yang rugi.",
    source: "QS. Al-A'raf: 23",
    repeatTarget: 1
  },
  {
    id: "pilihan-3",
    title: "Doa Membuka Pintu Rezeki",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلاً مُتَقَبَّلاً.",
    latin: "Allahumma inni as-aluka 'ilman nafi'an, wa rizqan thayyiban, wa 'amalan mutaqabbalan.",
    translation: "Ya Allah, sungguh aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang halal dan thoyyib, serta amal yang diterima.",
    source: "HR. Ibnu Majah",
    repeatTarget: 1
  },
  {
    id: "pilihan-4",
    title: "Doa Memohon Petunjuk & Ketakwaan",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.",
    latin: "Allahumma inni as-aluka al-huda wat-tuqa wal-'afafa wal-ghina.",
    translation: "Ya Allah, aku memohon kepada-Mu petunjuk, ketakwaan, keterjagaan kehormatan diri, dan kecukupan.",
    source: "HR. Muslim",
    repeatTarget: 1
  },
  {
    id: "pilihan-5",
    title: "Doa Kebaikan Dunia & Akhirat (Doa Sapu Jagat)",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.",
    latin: "Rabbana aatina fid-dunya hasanataw wa fil-akhirati hasanataw wa qina 'adhaban-naar.",
    translation: "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.",
    source: "QS. Al-Baqarah: 201",
    repeatTarget: 1
  },
  {
    id: "pilihan-6",
    title: "Doa Untuk Kedua Orang Tua",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيْرًا.",
    latin: "Rabbighfir lii waliwaalidayya warhamhumaa kamaa rabbayaanii shaghiiraa.",
    translation: "Wahai Tuhanku, ampunilah aku dan kedua orang tuaku, dan sayangilah mereka berdua sebagaimana mereka berdua telah mendidik aku sejak kecil.",
    source: "QS. Al-Isra': 24",
    repeatTarget: 1
  },
  {
    id: "doa-sebelum-tidur",
    title: "Doa Sebelum Tidur",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "بِاسْمِكَ اللَّهُمَّ أَحْيَا وَأَمُوتُ.",
    latin: "Bismika Allahumma ahya wa amuut.",
    translation: "Dengan nama-Mu ya Allah, aku hidup dan aku mati.",
    source: "HR. Bukhari & Muslim",
    repeatTarget: 1
  },
  {
    id: "pilihan-8",
    title: "Doa Bangun Tidur",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "الْحَمْدُ للهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ.",
    latin: "Alhamdulillahil-ladhi ahyana ba'da ma amatana wa ilaihin-nusyur.",
    translation: "Segala puji bagi Allah yang telah menghidupkan kami setelah mematikan kami, dan kepada-Nya lah kami dibangkitkan.",
    source: "HR. Bukhari",
    repeatTarget: 1
  },
  {
    id: "pilihan-9",
    title: "Doa Keluar Rumah",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.",
    latin: "Bismillahi tawakkaltu 'alallah la hawla wa la quwwata illa billah.",
    translation: "Dengan nama Allah, aku berserah diri kepada Allah, tidak ada daya dan upaya melainkan dengan pertolongan Allah.",
    source: "HR. Abu Dawud & At-Tirmidzi",
    repeatTarget: 1
  },
  {
    id: "pilihan-10",
    title: "Doa Naik Kendaraan",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ.",
    latin: "Subhanal-ladhi sakh-khara lana hadha wa ma kunna lahu muqrinin, wa inna ila rabbina lamunqalibun.",
    translation: "Maha Suci Allah yang telah menundukkan semua ini bagi kami padahal kami sebelumnya tidak mampu menguasainya, dan sesungguhnya kami akan kembali kepada Tuhan kami.",
    source: "QS. Az-Zukhruf: 13-14",
    repeatTarget: 1
  },
  {
    id: "dzikir-dzun-nun",
    title: "Dzikir Dzun Nun",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "لَا إِلٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    latin: "Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.",
    translation: "Tidak ada Tuhan selain Engkau. Maha Suci Engkau. Sungguh, aku termasuk orang-orang yang zalim.",
    source: "QS. Al-Anbiya: 87",
    repeatTarget: 100,
    description: "Doa Nabi Yunus untuk memohon pertolongan Allah, ampunan, dan ketenangan hati."
  },
  {
    id: "ayat-seribu-dinar",
    title: "Ayat 1000 Dinar",
    category: "pilihan",
    categoryLabel: "Doa Pilihan",
    arabic: "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ قَدْ جَعَلَ اللَّهُ لِكُلِّ شَيْءٍ قَدْرًا",
    latin: "Wa man yattaqillāha yaj‘al lahu makhrajā. Wa yarzuqhu min ḥaitsu lā yaḥtasib. Wa man yatawakkal ‘alallāhi fa huwa ḥasbuh. Innallāha bālighu amrih. Qad ja‘alallāhu likulli syai’in qadrā.",
    translation: "Barang siapa bertakwa kepada Allah, niscaya Dia akan memberinya jalan keluar. Dan Dia memberinya rezeki dari arah yang tidak disangka-sangka. Barang siapa bertawakal kepada Allah, maka Allah akan mencukupinya. Sesungguhnya Allah melaksanakan urusan-Nya. Sungguh, Allah telah menetapkan ketentuan bagi setiap sesuatu.",
    source: "QS. At-Talaq: 2-3",
    repeatTarget: 1,
    description: "Bacaan pengingat untuk bertakwa, bertawakal, serta memohon jalan keluar dan keberkahan rezeki kepada Allah."
  }
];

export const surahPilihanList: DoaItem[] = [
  {
    id: "surah-fatihah",
    title: "Surah Al-Fatihah",
    category: "pilihan",
    categoryLabel: "Surah Pilihan",
    arabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾ الرَّحْمَٰنِ الرَّحِيمِ ﴿٣﴾ مَالِكِ يَوْمِ الدِّينِ ﴿٤﴾ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ﴿٥﴾ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ﴿٦﴾ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ﴿٧﴾",
    latin: "Bismillahir-rahmanir-rahim (1). Al-hamdu lillahi rabbil-'alamin (2). Ar-rahmanir-rahim (3). Maliki yaumid-din (4). Iyyaka na'budu wa iyyaka nasta'in (5). Ihdinas-siratal-mustaqim (6). Siratalladhina an'amta 'alaihim ghairil-maghdubi 'alaihim walad-dallin (7).",
    translation: "Dengan nama Allah Yang Maha Pengasih, Maha Penyayang (1). Segala puji bagi Allah, Tuhan seluruh alam (2). Yang Maha Pengasih, Maha Penyayang (3). Pemilik hari pembalasan (4). Hanya kepada-Mulah kami menyembah dan hanya kepada-Mulah kami memohon pertolongan (5). Tunjukkanlah kami jalan yang lurus (6). (yaitu) jalan orang-orang yang telah Engkau beri nikmat kepadanya; bukan (jalan) mereka yang dimurkai, dan bukan (pula jalan) mereka yang sesat (7).",
    repeatTarget: 1
  },
  {
    id: "surah-ayat-kursi",
    title: "Ayat Kursi",
    category: "pilihan",
    categoryLabel: "Surah Pilihan",
    arabic: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    latin: "Allahu la ilaha illa huwal-hayyul-qayyum, la ta'khudhuhu sinatuw-wa la nawm, lahu ma fis-samawati wa ma fil-ard, man dhal-ladhi yashfa'u 'indahu illa bi-idhnih, ya'lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bi-shay'im-min 'ilmihi illa bima sha', wasi'a kursiyyuhus-samawati wal-ard, wa la ya'uduhu hifzuhuma, wa huwal-'aliyyul-'adhim.",
    translation: "Allah, tidak ada tuhan selain Dia. Yang Maha Hidup, Yang terus-menerus mengurus (makhluk-Nya), tidak mengantuk dan tidak tidur. Milik-Nya apa yang ada di langit dan apa yang ada di bumi. Tidak ada yang dapat memberi syafaat di sisi-Nya tanpa izin-Nya. Dia mengetahui apa yang di hadapan mereka dan apa yang di belakang mereka, dan mereka tidak mengetahui sesuatu pun tentang ilmu-Nya melainkan apa yang Dia kehendaki. Kursi-Nya meliputi langit dan bumi. Dan Dia tidak merasa berat memelihara keduanya, dan Dia Maha Tinggi, Maha Besar.",
    repeatTarget: 1
  },
  {
    id: "surah-ikhlas",
    title: "Surah Al-Ikhlas",
    category: "pilihan",
    categoryLabel: "Surah Pilihan",
    arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾",
    latin: "Qul huwallahu ahad (1). Allahus-samad (2). Lam yalid wa lam yulad (3). Wa lam yakul-lahu kufuwan ahad (4).",
    translation: "Katakanlah (Muhammad), 'Dialah Allah, Yang Maha Esa (1). Allah tempat meminta segala sesuatu (2). (Allah) tidak beranak dan tidak pula diperanakkan (3). Dan tidak ada sesuatu yang setara dengan Dia (4).'",
    repeatTarget: 1
  },
  {
    id: "surah-falaq",
    title: "Surah Al-Falaq",
    category: "pilihan",
    categoryLabel: "Surah Pilihan",
    arabic: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ﴿١﴾ مِن شَرِّ مَا خَلَقَ ﴿٢﴾ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ﴿٣﴾ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ﴿٤﴾ وَمِن شَرِّ حASIDٍ إِذَا حَسَدَ ﴿٥﴾",
    latin: "Qul a'audhu birabbil-falaq (1). Min syarri ma khalaq (2). Wa min syarri ghasiqin idha waqab (3). Wa min syarri-naffathati fil-'uqad (4). Wa min syarri hasidin idha hasad (5).",
    translation: "Katakanlah, 'Aku berlindung kepada Tuhan yang menguasai subuh (fajar) (1), dari kejahatan (makhluk yang) Dia ciptakan (2), dan dari kejahatan malam apabila telah gelap gulita (3), dan dari kejahatan (perempuan-perempuan) penyihir yang meniup pada buhul-buhul (talinya) (4), dan dari kejahatan orang yang dengki apabila dia dengki (5).'",
    repeatTarget: 1
  },
  {
    id: "surah-nas",
    title: "Surah An-Nas",
    category: "pilihan",
    categoryLabel: "Surah Pilihan",
    arabic: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ﴿١﴾ مَلِكِ النَّاسِ ﴿٢﴾ إِلَٰهِ النَّاسِ ﴿٣﴾ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ﴿٤﴾ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ﴿٥﴾ مِنَ الْجِنَّةِ وَالنَّاسِ ﴿٦﴾",
    latin: "Qul a'audhu birabbin-nas (1). Malikin-nas (2). Ilahin-nas (3). Min syarril-waswasil-khannas (4). Alladhi yuwaswisu fi sudurin-nas (5). Minal-jinnati wan-nas (6).",
    translation: "Katakanlah, 'Aku berlindung kepada Tuhannya manusia (1), Raja manusia (2), Sembahan manusia (3), dari kejahatan (bisikan) setan yang bersembunyi (4), yang membisikkan (kejahatan) ke dalam dada manusia (5), dari (golongan) jin dan manusia (6).'",
    repeatTarget: 1
  },
  {
    id: "yasin",
    title: "Surat Yasin",
    category: "pilihan",
    categoryLabel: "Surah Pilihan",
    arabic: "يسٓ ﴿١﴾ وَٱلْقُرْءَانِ ٱلْحَكِيمِ ﴿٢﴾",
    latin: "Membaca Surah Yasin (83 Ayat)",
    translation: "Yasin. Demi Al-Qur'an yang penuh hikmah.",
    repeatTarget: 1
  },
  {
    id: "surah-waqiah",
    title: "Surah Al-Waqi'ah",
    category: "pilihan",
    categoryLabel: "Surah Pilihan",
    arabic: "إِذَا وَقَعَتِ الْوَاقِعَةُ ﴿١﴾ لَيْسَ لِوَقْعَتِهَا كَاذِبَةٌ ﴿٢﴾",
    latin: "Membaca Surah Al-Waqi'ah (96 Ayat)",
    translation: "Apabila terjadi hari kiamat (1). Terjadinya tidak dapat didustakan (2).",
    repeatTarget: 1
  }
];

export const ruangHajatData: DoaItem[] = [
  {
    id: "doa-ilmu-bermanfaat",
    title: "Doa Memohon Ilmu yang Bermanfaat",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا",
    latin: "Allahumma inni as’aluka ‘ilman nafi’an, wa rizqan thayyiban, wa ‘amalan mutaqabbalan.",
    translation: "Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik, dan amal yang diterima.",
    source: "HR. Ibnu Majah",
    repeatTarget: 1,
    hajatCategory: "Ilmu & Kecerdasan",
    description: "Doa memohon ilmu yang bermanfaat, rezeki yang baik, dan amal yang diterima.",
    tags: ["ilmu", "kecerdasan", "belajar", "rezeki", "amal"]
  },
  {
    id: "doa-rezeki-baik",
    title: "Doa Memohon Rezeki yang Baik",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ رِزْقًا طَيِّبًا",
    latin: "Allahumma inni as’aluka rizqan thayyiban.",
    translation: "Ya Allah, aku memohon kepada-Mu rezeki yang baik.",
    source: "-",
    repeatTarget: 1,
    hajatCategory: "Rezeki",
    description: "Doa agar diberi rezeki yang halal, baik, dan berkah.",
    tags: ["rezeki", "berkah", "halal", "usaha"]
  },
  {
    id: "ayat-seribu-dinar",
    title: "Ayat 1000 Dinar",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ قَدْ جَعَلَ اللَّهُ لِكُلِّ شَيْءٍ قَدْرًا",
    latin: "Wa man yattaqillāha yaj‘al lahu makhrajā. Wa yarzuqhu min ḥaitsu lā yaḥtasib. Wa man yatawakkal ‘alallāhi fa huwa ḥasbuh. Innallāha bālighu amrih. Qad ja‘alallāhu likulli syai’in qadrā.",
    translation: "Barang siapa bertakwa kepada Allah, niscaya Dia akan memberinya jalan keluar. Dan Dia memberinya rezeki dari arah yang tidak disangka-sangka. Barang siapa bertawakal kepada Allah, maka Allah akan mencukupinya. Sesungguhnya Allah melaksanakan urusan-Nya. Sungguh, Allah telah menetapkan ketentuan bagi setiap sesuatu.",
    source: "QS. At-Talaq: 2-3",
    repeatTarget: 1,
    hajatCategory: "Rezeki",
    description: "Bacaan pengingat untuk bertakwa, bertawakal, serta memohon jalan keluar dan keberkahan rezeki kepada Allah.",
    tags: ["rezeki", "tawakal", "jalan keluar", "ayat 1000 dinar", "at talaq"]
  },
  {
    id: "dzikir-dzun-nun",
    title: "Dzikir Dzun Nun",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "لَا إِلٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    latin: "Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.",
    translation: "Tidak ada Tuhan selain Engkau. Maha Suci Engkau. Sungguh, aku termasuk orang-orang yang zalim.",
    source: "QS. Al-Anbiya: 87",
    repeatTarget: 100,
    hajatCategory: "Ketenangan Hati",
    description: "Doa Nabi Yunus untuk memohon pertolongan Allah, ampunan, dan ketenangan hati.",
    tags: ["kesulitan", "dzun-nun", "pertolongan", "hajat", "ketenangan"]
  },
  {
    id: "doa-kelancaran-bicara",
    title: "Doa Kelancaran Bicara",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "رَبِّ اشْرَحْ لِي صَدْرِي  وَيَسِّرْ لِي أَمْرِي  وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي  يَفْقَهُوا قَوْلِي",
    latin: "Rabbishrah li shadri, wa yassir li amri, wahlul ‘uqdatan min lisani, yafqahu qauli.",
    translation: "Ya Tuhanku, lapangkanlah dadaku, mudahkanlah urusanku, dan lepaskanlah kekakuan dari lidahku agar mereka memahami perkataanku.",
    source: "QS. Taha: 25-28",
    repeatTarget: 1,
    hajatCategory: "Kelancaran Bicara",
    description: "Doa Nabi Musa agar dilapangkan dada dan dimudahkan berbicara.",
    tags: ["bicara", "public speaking", "gugup", "komunikasi"]
  },
  {
    id: "doa-ketenangan-hati",
    title: "Doa Ketenangan Hati",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ",
    latin: "Allahumma inni a’udzu bika minal hammi wal hazan.",
    translation: "Ya Allah, aku berlindung kepada-Mu dari rasa gelisah dan kesedihan.",
    source: "HR. Bukhari",
    repeatTarget: 1,
    hajatCategory: "Ketenangan Hati",
    description: "Doa memohon hati yang tenang dan perlindungan dari kegelisahan.",
    tags: ["tenang", "cemas", "sedih", "hati"]
  },
  {
    id: "doa-ampunan",
    title: "Doa Memohon Ampunan",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ",
    latin: "Rabbana zhalamna anfusana wa in lam taghfir lana wa tarhamna lanakunanna minal khasirin.",
    translation: "Ya Tuhan kami, kami telah menzalimi diri kami sendiri. Jika Engkau tidak mengampuni dan merahmati kami, niscaya kami termasuk orang-orang yang rugi.",
    source: "QS. Al-A’raf: 23",
    repeatTarget: 1,
    hajatCategory: "Ampunan",
    description: "Doa memohon ampunan dan rahmat Allah.",
    tags: ["ampunan", "taubat", "rahmat"]
  },
  {
    id: "doa-sebelum-tidur",
    title: "Doa Sebelum Tidur",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "بِاسْمِكَ اللَّهُمَّ أَحْيَا وَأَمُوتُ",
    latin: "Bismika Allahumma ahya wa amut.",
    translation: "Dengan nama-Mu ya Allah, aku hidup dan aku mati.",
    source: "HR. Bukhari",
    repeatTarget: 1,
    hajatCategory: "Sebelum Tidur",
    description: "Doa untuk menutup hari dengan mengingat Allah.",
    tags: ["tidur", "malam", "harian"]
  },
  {
    id: "doa-kebaikan-dunia-akhirat",
    title: "Doa Kebaikan Dunia dan Akhirat",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    latin: "Rabbana atina fid dunya hasanah, wa fil akhirati hasanah, wa qina ‘adzaban nar.",
    translation: "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka.",
    source: "QS. Al-Baqarah: 201",
    repeatTarget: 1,
    hajatCategory: "Kebaikan Dunia Akhirat",
    description: "Doa memohon kebaikan di dunia, akhirat, dan perlindungan dari api neraka.",
    tags: ["dunia", "akhirat", "perlindungan", "doa lengkap"]
  },
  {
    id: "doa-perlindungan",
    title: "Doa Memohon Perlindungan",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    latin: "A’udzu bikalimatillahit tammati min syarri ma khalaq.",
    translation: "Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari keburukan makhluk yang Dia ciptakan.",
    source: "HR. Muslim",
    repeatTarget: 1,
    hajatCategory: "Perlindungan",
    description: "Doa memohon perlindungan kepada Allah dari keburukan.",
    tags: ["perlindungan", "aman", "takut"]
  },
  {
    id: "doa-kemudahan-urusan",
    title: "Doa Memohon Kemudahan Urusan",
    category: "hajat",
    categoryLabel: "Ruang Hajat",
    arabic: "اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا",
    latin: "Allahumma la sahla illa ma ja’altahu sahla, wa anta taj’alul hazna idza syi’ta sahla.",
    translation: "Ya Allah, tidak ada kemudahan kecuali apa yang Engkau jadikan mudah. Dan Engkau dapat menjadikan yang sulit menjadi mudah jika Engkau kehendaki.",
    source: "-",
    repeatTarget: 1,
    hajatCategory: "Kemudahan Urusan",
    description: "Doa agar Allah memudahkan urusan yang sulit.",
    tags: ["mudah", "urusan", "sulit", "pertolongan"]
  }
];

const rawAllDoaData = [
  ...dzikirSetelahSholat,
  ...dzikirPagi,
  ...dzikirPetang,
  ...doaPilihan,
  ...surahPilihanList
];

// Filter out duplicates so the same IDs are represented by the hajat category items
export const allDoaData = [
  ...rawAllDoaData.filter(item => !ruangHajatData.some(hajatItem => hajatItem.id === item.id)),
  ...ruangHajatData
];

export const asmaulHusna = [
  { id: "1", name: "Ar-Rahman", arabic: "الرَّحْمَنُ", translation: "Maha Pengasih" },
  { id: "2", name: "Ar-Rahim", arabic: "الرَّحِيمُ", translation: "Maha Penyayang" },
  { id: "3", name: "Al-Malik", arabic: "الْمَلِكُ", translation: "Maha Raja" },
  { id: "4", name: "Al-Quddus", arabic: "الْقُدُّوسُ", translation: "Maha Suci" },
  { id: "5", name: "As-Salam", arabic: "السَّلَامُ", translation: "Maha Memberi Kesejahteraan" },
  { id: "6", name: "Al-Mu'min", arabic: "الْمُؤْمِنُ", translation: "Maha Memberi Keamanan" },
  { id: "7", name: "Al-Muhaimin", arabic: "الْمُهَيْمِنُ", translation: "Maha Memelihara" },
  { id: "8", name: "Al-Aziz", arabic: "الْعَزِيزُ", translation: "Maha Perkasa" },
  { id: "9", name: "Al-Jabbar", arabic: "الْجَبَّارُ", translation: "Maha Memaksa" },
  { id: "10", name: "Al-Mutakabbir", arabic: "الْمُتَكَبِّرُ", translation: "Maha Memiliki Kebesaran" },
  { id: "11", name: "Al-Khaliq", arabic: "الْخَالِقُ", translation: "Maha Pencipta" },
  { id: "12", name: "Al-Bari'", arabic: "الْبَارِئُ", translation: "Maha Melepaskan" },
  { id: "13", name: "Al-Musawwir", arabic: "الْمُصَوِّرُ", translation: "Maha Membentuk Rupa" },
  { id: "14", name: "Al-Ghaffar", arabic: "الْغَفَّارُ", translation: "Maha Pengampun" },
  { id: "15", name: "Al-Qahhar", arabic: "الْقَهَّارُ", translation: "Maha Memaksa" },
  { id: "16", name: "Al-Wahhab", arabic: "الْوَهَّابُ", translation: "Maha Pemberi Karunia" },
  { id: "17", name: "Ar-Razzaq", arabic: "الرَّزَّاقُ", translation: "Maha Pemberi Rezeki" },
  { id: "18", name: "Al-Fattah", arabic: "الْفَتَّاحُ", translation: "Maha Pembuka Rahmat" },
  { id: "19", name: "Al-Alim", arabic: "الْعَلِيمُ", translation: "Maha Mengetahui" },
  { id: "20", name: "Al-Qabidh", arabic: "الْقَابِضُ", translation: "Maha Menyempitkan" },
  { id: "21", name: "Al-Basith", arabic: "الْبَاسِطُ", translation: "Maha Melapangkan" },
  { id: "22", name: "Al-Khafidah", arabic: "الْخَافِضُ", translation: "Maha Merendahkan" },
  { id: "23", name: "Ar-Rafi'", arabic: "الرَّافِعُ", translation: "Maha Meninggikan" },
  { id: "24", name: "Al-Mu'izz", arabic: "الْمُعِزُّ", translation: "Maha Memuliakan" },
  { id: "25", name: "Al-Mudzhill", arabic: "الْمُذِلُّ", translation: "Maha Menghinakan" },
  { id: "26", name: "As-Sami'", arabic: "السَّمِيعُ", translation: "Maha Mendengar" },
  { id: "27", name: "Al-Bashir", arabic: "الْبَصِيرُ", translation: "Maha Melihat" },
  { id: "28", name: "Al-Hakam", arabic: "الْحَكَمُ", translation: "Maha Menetapkan Hukum" },
  { id: "29", name: "Al-Adl", arabic: "الْعَدْلُ", translation: "Maha Adil" },
  { id: "30", name: "Al-Lathif", arabic: "اللَّطِيفُ", translation: "Maha Lembut" },
  { id: "31", name: "Al-Khabir", arabic: "الْخَبِيرُ", translation: "Maha Mengawasi" },
  { id: "32", name: "Al-Halim", arabic: "الْحَلِيمُ", translation: "Maha Penyantun" },
  { id: "33", name: "Al-Adhim", arabic: "الْعَظِيمُ", translation: "Maha Agung" }
];

export interface SholatSunnahItem {
  id: string;
  title: string;
  time: string;
  recommendedTime: string;
  rakah: string;
  niatArab: string;
  niatLatin: string;
  niatTranslation: string;
  procedures: string[];
  notes?: string;
}

export const sholatSunnahList: SholatSunnahItem[] = [
  {
    id: "dhuha",
    title: "Sholat Dhuha",
    time: "Pagi hari setelah matahari naik (± 15 menit setelah syuruq) sampai sebelum masuk Dzuhur",
    recommendedTime: "07:30 - 10:30 WIB (Pagi menjelang siang)",
    rakah: "2 hingga 12 Rakaat (dikerjakan tiap 2 rakaat sekali salam)",
    niatArab: "أُصَلِّي سُنَّةَ الضُّحَى رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatadh-dhuhaa rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Dhuha dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat Dhuha",
      "Takbiratul ihram disertai niat di dalam hati",
      "Membaca doa Iftitah, surah Al-Fatihah, lalu membaca surah pendek (dianjurkan Asy-Syams di rakaat pertama dan Ad-Duha di rakaat kedua)",
      "Rukuk dengan tumakninah",
      "I'tidhal dengan tumakninah",
      "Sujud pertama dengan tumakninah",
      "Duduk di antara dua sujud dengan tumakninah",
      "Sujud kedua dengan tumakninah",
      "Bangkit berdiri tegak untuk melanjutkan rakaat kedua",
      "Melakukan gerakan rakaat kedua sama seperti rakaat pertama (dianjurkan membaca Al-Kafirun / Ad-Duha)",
      "Tahiyyat akhir dengan khusyuk",
      "Mengucapkan salam ke kanan dan ke kiri",
      "Berdoa memohon keberkahan dan kelapangan rezeki"
    ],
    notes: "Merupakan kunci rezeki dan bernilai seperti sedekah untuk seluruh persendian tubuh."
  },
  {
    id: "tahajud",
    title: "Sholat Tahajud",
    time: "Malam hari setelah sholat Isya dan harus terjaga/tertidur lebih dulu sebelumnya",
    recommendedTime: "01:00 - 04:00 dini hari (Sepertiga malam terakhir)",
    rakah: "Minimal 2 Rakaat (tanpa batasan maksimal, tiap 2 rakaat salam)",
    niatArab: "أُصَلِّي سُنَّةَ التَّهَجُّدِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatat-tahajjudi rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Tahajud dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat Tahajud",
      "Takbiratul ihram disertai niat",
      "Membaca doa Iftitah, Al-Fatihah, dilanjutkan membaca surah pendek al-Quran pilihan",
      "Rukuk dengan tumakninah",
      "I'tidal dengan tumakninah",
      "Sujud ganda dengan duduk di antara keduanya secara tenang",
      "Lanjut rakaat kedua dengan tertib",
      "Membaca Tahiyyat akhir di ujung rakaat kedua",
      "Salam",
      "Berdoa di tengah keheningan malam untuk memohon ampunan, kesehatan, dan petunjuk"
    ],
    notes: "Ibadah malam yang sangat diutamakan setelah sholat fardhu, mengangkat derajat hamba ke tempat terpuji."
  },
  {
    id: "witir",
    time: "Setelah sholat Isya hingga sebelum masuk fajar waktu Subuh",
    title: "Sholat Witir",
    recommendedTime: "Sebagai penutup setelah Tahajud di sepertiga malam akhir, atau sesudah sholat Isya / Tarawih",
    rakah: "1, 3, atau ganjil lainnya (dapat dikerjakan per 2 rakaat + 1 rakaat tunggal)",
    niatArab: "أُصَلِّي سُنَّةَ الْوِتْرِ رَكْعَةً لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-witri rak'atan lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Witir satu rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat Witir ganjil",
      "Takbiratul ihram",
      "Membaca Al-Fatihah dan surah pendek pilihan (dianjurkan membaca Al-A'la, Al-Kafirun, dan Al-Ikhlas jika mengerjakan 3 rakaat)",
      "Rukuk dan i'tidhal dengan tumakninah",
      "Sujud dengan tumakninah",
      "Tahiyyat akhir di rakaat penutup",
      "Membaca doa qunut (jika pada waktu pertengahan terakhir bulan Ramadhan)",
      "Melakukan salam"
    ],
    notes: "Sholat penutup malam. Rasulullah SAW bersabda: Jadikanlah akhir sholat malam kalian adalah sholat Witir."
  },
  {
    id: "rawatib-qabliyah",
    title: "Sholat Rawatib Qabliyah",
    time: "Sebelum sholat fardhu dimulai (Subuh, Dzuhur, Ashar, Maghrib, Isya)",
    recommendedTime: "Sesaat setelah adzan berkumandang sebelum iqamah",
    rakah: "2 atau 4 Rakaat tergantung sholat fardhu pendampingnya",
    niatArab: "أُصَلِّي سُنَّةَ الظُّهْرِ رَكْعَتَيْنِ قَبْلِيَّةً لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatadh-dhuhri rak'ataini qabliyyatan lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Dzuhur dua rakaat Qabliyah karena Allah Ta'ala.",
    procedures: [
      "Membaca niat khusus Qabliyah",
      "Takbiratul ihram",
      "Membaca Al-Fatihah lalu surah pendek pilihan secara perlahan (dianjurkan membaca Al-Kafirun dan Al-Ikhlas)",
      "Rukuk, I'tidal, dan Sujud ganda dengan tenang",
      "Tahiyyat akhir setelah rakaat kedua",
      "Salam",
      "Segera mempersiapkan diri mengikuti sholat fardhu berjamaah"
    ],
    notes: "Menyempurnakan kekurangan yang ada pada pelaksanaan sholat fardhu wajib."
  },
  {
    id: "rawatib-badiyah",
    title: "Sholat Rawatib Ba'diyah",
    time: "Setelah sholat fardhu selesai dilaksanakan (Dzuhur, Maghrib, Isya)",
    recommendedTime: "Setelah selesai dzikir ringan sesudah sholat fardhu selesai",
    rakah: "2 atau 4 Rakaat tergantung ketentuan syariatnya",
    niatArab: "أُصَلِّي سُنَّةَ الظُّهْرِ رَكْعَتَيْنِ بَعْدِيَّةً لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatadh-dhuhri rak'ataini ba'diyyatan lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Dzuhur dua rakaat Ba'diyah karena Allah Ta'ala.",
    procedures: [
      "Membaca niat khusus Ba'diyah",
      "Takbiratul ihram",
      "Membaca Al-Fatihah dan surah pendek pilihan",
      "Melakukan gerakan rukun sholat dengan tumakninah hingga selesai",
      "Tahiyyat akhir",
      "Mengucapkan salam dengan tertib"
    ],
    notes: "Ibadah sunnah rawatib muakkad (sangat dianjurkan) yang memiliki pahala agung di sisi Allah."
  },
  {
    id: "hajat",
    title: "Sholat Hajat",
    time: "Kapan saja di luar waktu larangan sholat, baik siang maupun malam harian",
    recommendedTime: "Selepas sepertiga malam terakhir agar lebih khusyuk bermunajat",
    rakah: "2 hingga 12 Rakaat (dikerjakan 2 rakaat sekali salam)",
    niatArab: "أُصَلِّي سُنَّةَ الْحَاجَةِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-haajati rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Hajat dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat Hajat",
      "Takbiratul ihram",
      "Membaca Al-Fatihah dilanjutkan membaca Ayat Kursi di rakaat pertama dan Al-Ikhlas di rakaat kedua (atau surah lain)",
      "Melaksanakan gerakan sholat dengan sangat khusyuk hingga salam",
      "Selesai salam, bersujud kembali dengan membaca tasbih, istighfar, shalawat, lalu menguraikan hajat / keinginan dengan santun dan ridha kepada Allah"
    ],
    notes: "Ibadah khusus bagi hamba yang tengah memiliki keperluan, cita-cita, atau kesulitan hidup tertentu."
  },
  {
    id: "taubat",
    title: "Sholat Taubat",
    time: "Kapan saja ketika tersadar dari perbuatan dosa, kecuali waktu haram sholat",
    recommendedTime: "Malam hari dalam suasana sunyi agar air mata penyesalan mengalir tulus",
    rakah: "2 Rakaat sekali salam",
    niatArab: "أُصَلِّي سُنَّةَ التَّوْبَةِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatat-taubati rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Taubat dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat Taubat",
      "Takbiratul ihram",
      "Membaca Al-Fatihah dan surah pendek pilihan dengan hati penuh penyesalan",
      "Melakukan gerakan rukun sholat dari ruku hingga sujud dengan tumakninah",
      "Tahiyyat akhir dan salam dengan tertib",
      "Dilanjutkan dengan beristighfar, mengakui segala noda, dan berjanji sepenuh hati tidak akan mengulangi kesalahan tersebut"
    ],
    notes: "Pintu kembali seorang hamba yang berlumur khilaf demi menjemput luasnya rahmat dan pengampunan Allah."
  },
  {
    id: "istikharah",
    title: "Sholat Istikharah",
    time: "Kapan saja di luar waktu haram sholat",
    recommendedTime: "Malam hari saat batin tenang untuk mengambil keputusan",
    rakah: "2 Rakaat",
    niatArab: "أُصَلِّي سُنَّةَ الْاِسْتِخَارَةِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-istikhaarati rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Istikharah dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat Istikharah",
      "Takbiratul ihram",
      "Membaca Al-Fatihah lalu surah pendek pilihan",
      "Melakukan rukun sholat sampai salam",
      "Setelah salam, membaca doa istikharah yang ma'tsur untuk memasrahkan urusan pilihan (antara dua perkara) kepada ketetapan Allah"
    ],
    notes: "Bimbingan rohani saat bingung memilih jodoh, pekerjaan, sekolah, atau pilihan hidup penting lainnya."
  },
  {
    id: "tarawih",
    title: "Sholat Tarawih",
    time: "Malam hari selepas sholat Isya secara khusus di bulan suci Ramadhan",
    recommendedTime: "Setelah Isya secara berjamaah di masjid maupun sendiri",
    rakah: "8 atau 20 Rakaat (dikerjakan bertahap tiap 2 rakaat sekali salam)",
    niatArab: "أُصَلِّي سُنَّةَ التَّرَاوِيْحِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatat-taraawiihi rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Tarawih dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat Tarawih",
      "Takbiratul ihram",
      "Membaca surah Al-Fatihah, dilanjutkan membaca surah-surah pendek juz amma secara tertib",
      "Menyelesaikan dua rakaat hingga salam",
      "Di sela-sela perpindahan sholat biasanya diselingi dengan bacaan shalawat dan taradhin sahabat",
      "Ditularkan sampai jumlah rakaat yang diinginkan terpenuhi"
    ],
    notes: "Ibadah malam penghidup bulan Ramadhan (Qiyamu Ramadhan) yang menggugurkan dosa-dosa terdahulu."
  },
  {
    id: "idul-fitri",
    title: "Sholat Idul Fitri",
    time: "Pagi hari tanggal 1 Syawal setelah matahari terbit dan meninggikan cakrawala",
    recommendedTime: "06:30 - 08:00 pagi hari Syawal",
    rakah: "2 Rakaat secara berjamaah dengan khutbah penutup",
    niatArab: "أُصَلِّي سُنَّةً لِعِيْدِ الْفِطْرِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-li'iidil fitri rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Idul Fitri dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat Idul Fitri",
      "Takbiratul ihram disertai niat di lisan/hati",
      "Membaca doa Iftitah, lalu takbir kembali sebanyak 7 kali di rakaat pertama. Setiap sela takbir disunnahkan berdzikir 'Subhanallah walhamdulillah...'",
      "Membaca surah Al-Fatihah dan surah pendek",
      "Rukuk dan sujud seperti sholat biasa",
      "Bangun ke rakaat kedua, takbir kembali sebanyak 5 kali di sela-sela berdiri",
      "Membaca Al-Fatihah, ruku, sujud, tahiyyat, lalu salam",
      "Mendengarkan khutbah Idul Fitri sampai selesai bersama jamaah"
    ],
    notes: "Dikerjakan menyambut hari kemenangan umat Islam setelah sebulan penuh berpuasa."
  },
  {
    id: "idul-adha",
    title: "Sholat Idul Adha",
    time: "Pagi hari tanggal 10 Zulhijah setelah matahari terbit",
    recommendedTime: "06:00 - 07:30 pagi agar bisa menyegerakan penyembelihan qurban",
    rakah: "2 Rakaat secara berjamaah disertai khutbah setelahnya",
    niatArab: "أُصَلِّي سُنَّةً لِعِيْدِ الْأَضْحَى رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-li'iidil adha rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Idul Adha dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat Idul Adha",
      "Takbiratul ihram",
      "Melakukan takbir sebanyak 7 kali pada rakaat pertama, membaca tasbih pujian di antaranya",
      "Membaca Al-Fatihah dilanjutkan surah pilihan al-Quran",
      "Melakukan gerakan rukuk dan sujud dengan tumakninah",
      "Bangkit berdiri rakaat kedua, melakukan 5 kali takbir sela",
      "Membaca Al-Fatihah, menyempurnakan sholat hingga salam",
      "Diharamkan pulang sebelum menyimak pesan-pesan moral takwa dari atas mimbar khutbah"
    ],
    notes: "Ibadah agung mengenang ketulusan Nabi Ibrahim dan ketaatan Nabi Ismail kepada perintah Allah."
  },
  {
    id: "kusuf",
    title: "Sholat Gerhana Matahari",
    time: "Ketika fisis gerhana matahari sedang berlangsung di langit",
    recommendedTime: "Saat mulainya gerhana hingga matahari kembali pulih sempurna",
    rakah: "2 Rakaat (spesifik dengan 4 ruku & 4 berdiri membaca surah)",
    niatArab: "أُصَلِّي سُنَّةَ لِكُسُوْفِ الشَّمْسِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-likusuufis syamsi rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah gerhana matahari dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Niat dan Takbiratul ihram",
      "Membaca Iftitah, Al-Fatihah, lalu surah al-Quran dengan tartil",
      "Rukuk yang panjang khusyuk, lalu tegak berdiri kembali (I'tidhal pertama)",
      "Membaca kembali Al-Fatihah dan surah al-Quran yang sedikit lebih pendek dari yang pertama",
      "Rukuk untuk kedua kalinya dalam rakaat yang sama, lalu bangkit berdiri I'tidhal kedua",
      "Sujud ganda panjang hamba, bangkit tegak melanjutkan rakaat kedua",
      "Rakaat kedua dilaksanakan serupa (2 kali ruku dan 2 kali baca Al-Fatihah/surah)",
      "Tahiyyat akhir, salam, disusul tawasul istighfar gerhana"
    ],
    notes: "Bukti kebesaran Allah di alam semesta yang menuntut hamba bersimpuh merendahkan diri."
  },
  {
    id: "khusuf",
    title: "Sholat Gerhana Bulan",
    time: "Saat fisis gerhana bulan mulai terlihat membias di malam hari",
    recommendedTime: "Sepanjang durasi gerhana bulan total maupun sebagian berlangsung",
    rakah: "2 Rakaat (dengan ciri khas 4 ruku & 4 kali sujud)",
    niatArab: "أُصَلِّي سُنَّةَ لِخُSُوْفِ الْقَمَرِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-likhusuofis syamsi rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah gerhana bulan dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca Niat dan Takbiratul ihram",
      "Membaca Al-Fatihah dan surah pendek pilihan",
      "Rukuk secara tumakninah, lalu bangun tegak berdiri kembali",
      "Membaca ulang Al-Fatihah dan surah pilihan lainnya di rakaat yang sama",
      "Rukuk kedua kalinya dengan tumakninah, i'tidal tegak",
      "Menyelesaikan sujud ganda rakaat pertama, menuju rakaat kedua",
      "Melakukan siklus dua kali membaca surah dan ruku pada rakaat kedua",
      "Tahiyyat akhir dan salam dengan tertib diakhiri khutbah gerhana bulan"
    ],
    notes: "Ibadah sunnah ketika wajah rembulan tertutup bayangan bumi guna memperbanyak takbir dan doa."
  },
  {
    id: "tahiyatul-masjid",
    title: "Sholat Tahiyatul Masjid",
    time: "Begitu melangkah masuk ke dalam masjid sebelum duduk di lantai/shaf",
    recommendedTime: "Segera dikerjakan ketika baru berpapasan di dalam ruangan masjid",
    rakah: "2 Rakaat sekali salam",
    niatArab: "أُصَلِّي سُنَّةَ تَحِيَّةِ الْمَسْجِدِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnata tahiyyatil masjidi rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Tahiyatul Masjid dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat Tahiyatul Masjid",
      "Takbiratul ihram",
      "Membaca Al-Fatihah dan surah al-Quran pilihan",
      "Melakukan ruku, i'tidal, sujud dengan tumakninah seperti sholat biasa",
      "Melanjutkan rakaat kedua hingga selesai tahiyyat",
      "Melakukan salam sebelum duduk menanti iqamah"
    ],
    notes: "Bentuk takzim dan pemuliaan seorang hamba terhadap tempat suci rumah Allah."
  },
  {
    id: "wudhu",
    title: "Sholat Sunnah Wudhu",
    time: "Sesaat setelah menyelesaikan basuhan air wudhu (sesudah membaca doa wudhu)",
    recommendedTime: "Langsung dikerjakan sebelum anggota wudhu kering atau terlampau lama terjeda",
    rakah: "2 Rakaat sekali salam",
    niatArab: "أُصَلِّي سُنَّةَ الْوُضُوْءِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatal-wudhuu-i rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Wudhu dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat sholat sunnah Wudhu",
      "Takbiratul ihram",
      "Membaca Al-Fatihah dan surah pendek",
      "Mengikuti rukun sholat dari ruku hingga sujud ganda dengan tertib",
      "Rakaat kedua dikerjakan seirama selanjutnya",
      "Melakukan tahiyyat akhir dan salam santun"
    ],
    notes: "Amalan mulia penghapus sela ketidaksempurnaan lahiriah wudhu dambaan para salafusshalih."
  },
  {
    id: "tasbih",
    title: "Sholat Tasbih",
    time: "Senggang waktu siang (4 rakaat 1 salam) atau malam hari (4 rakaat dibagi 2 kali salam)",
    recommendedTime: "Hari libur luang guna merenung beribadah membaca tasbih agung",
    rakah: "4 Rakaat secara terstruktur",
    niatArab: "أُصَلِّي سُنَّةَ التَّسْبِيْحِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى",
    niatLatin: "Usholli sunnatat-tasbiihi rak'ataini lillaahi ta'aalaa",
    niatTranslation: "Aku niat sholat sunnah Tasbih dua rakaat karena Allah Ta'ala.",
    procedures: [
      "Membaca niat dan Takbiratul ihram",
      "Membaca Iftitah, Al-Fatihah, surah pendek. Sebelum ruku, berdiri tegak membaca kalimat tasbih 15 kali",
      "Dalam posisi ruku membaca tasbih ruku dan susulan tasbih khusus 10 kali",
      "I'tidal disusul membaca kalimat tasbih khusus 10 kali",
      "Sujud pertama disusul membaca kalimat tasbih khusus 10 kali",
      "Duduk di antara dua sujud disusul membaca kalimat tasbih khusus 10 kali",
      "Sujud kedua disusul membaca kalimat tasbih khusus 10 kali",
      "Sebeluk naik berdiri, duduk istirahat sejenak membaca tasbih khusus 10 kali (total 75 tasbih per rakaat)",
      "Melanjutkan tata cara ini di seluruh rakaat hingga total 300 tasbih",
      "Salam"
    ],
    notes: "Ibadah istimewa melantunkan dzikir pemuliaan Sang Pencipta dalam setiap rukun gerakan sholah."
  }
];

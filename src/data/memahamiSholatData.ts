export interface SholatBacaanItem {
  name: string;
  arabic: string;
  latin: string;
  translation: string;
  explanation: string;
}

export interface MemahamiSholatSection {
  id: string;
  title: string;
  subtitle: string;
  icon: string; // Tailwind icon or custom description
  intro: string;
  bulletPoints?: { title: string; desc: string; badge?: 'Wajib' | 'Sunnah' | 'Penting' }[];
  bacaanTitle?: string;
  bacaanList?: SholatBacaanItem[];
  closing?: string;
}

export const memahamiSholatData: MemahamiSholatSection[] = [
  {
    id: "tata-cara-wudhu",
    title: "Tata Cara Berwudhu Lengkap",
    subtitle: "Urutan wudhu yang benar beserta hukum Wajib & Sunnah, niat, doa setelah wudhu, dan pembatalnya.",
    icon: "droplets",
    intro: "Wudhu adalah syarat sah sholat sekaligus cara membersihkan diri secara lahir dan batin sebelum menghadap Allah SWT. Pastikan air yang digunakan suci dan menyucikan, lalu ikuti urutan berikut dengan tenang dan tertib.",
    bulletPoints: [
      {
        title: "Membaca Basmalah",
        badge: "Sunnah",
        desc: "Awali wudhu dengan membaca Bismillahirrahmanirrahim agar setiap langkah ibadah bernilai keberkahan."
      },
      {
        title: "Mencuci Kedua Telapak Tangan (3x)",
        badge: "Sunnah",
        desc: "Basuh kedua telapak tangan hingga pergelangan sebanyak 3 kali sambil menyela-nyela jari-jemari, dimulai dari tangan kanan lalu tangan kiri."
      },
      {
        title: "Berkumur & Membersihkan Hidung (3x)",
        badge: "Sunnah",
        desc: "Berkumur untuk membersihkan mulut, lalu hirup air sedikit ke rongga hidung (istinsyaq) dan keluarkan kembali (istintsar) sebanyak 3 kali."
      },
      {
        title: "Niat Wudhu & Membasuh Seluruh Wajah (3x)",
        badge: "Wajib",
        desc: "Hadirkan niat wudhu di dalam hati saat air pertama kali menyentuh wajah, lalu basuh wajah secara merata dari batas tumbuhnya rambut di dahi hingga bawah dagu, dan dari telinga kanan ke telinga kiri (1x wajib, 3x sunnah)."
      },
      {
        title: "Membasuh Kedua Tangan Hingga Siku (3x)",
        badge: "Wajib",
        desc: "Basuh tangan kanan mulai dari ujung jari hingga melewati siku sambil menyela jari-jemari agar air merata, kemudian ulangi hal yang sama pada tangan kiri."
      },
      {
        title: "Mengusap Sebagian atau Seluruh Kepala (1x)",
        badge: "Wajib",
        desc: "Basahi kedua telapak tangan dengan air baru, lalu usapkan dari depan kepala (batas rambut) ke belakang hingga tengkuk, kemudian usap kembali ke depan."
      },
      {
        title: "Mengusap Kedua Telinga (1x)",
        badge: "Sunnah",
        desc: "Gunakan jari telunjuk untuk mengusap bagian dalam lekukan daun telinga dan ibu jari untuk mengusap bagian luar belakang telinga secara bersamaan."
      },
      {
        title: "Membasuh Kedua Kaki Hingga Mata Kaki (3x)",
        badge: "Wajib",
        desc: "Basuh kaki kanan mulai dari ujung jari hingga melewati mata kaki sambil menyela sela-sela jari kaki menggunakan jari kelingking, lalu lanjutkan dengan kaki kiri."
      },
      {
        title: "Tertib & Berurutan",
        badge: "Wajib",
        desc: "Kerjakan seluruh rukun wudhu secara berurutan dari awal hingga akhir tanpa melompati bagian wajib dan tanpa jeda terlalu lama."
      },
      {
        title: "Membaca Doa Setelah Wudhu",
        badge: "Sunnah",
        desc: "Selesai berwudhu, disunnahkan menghadap kiblat sambil membaca syahadat dan doa setelah wudhu."
      },
      {
        title: "Hal-Hal yang Membatalkan Wudhu",
        badge: "Penting",
        desc: "Wudhu batal apabila keluar sesuatu dari qubul/dubur (seperti buang angin, buang air kecil/besar), tidur nyenyak dalam posisi tidak duduk mantap, hilang akal (pingsan/mabuk), menyentuh kemaluan langsung dengan telapak tangan tanpa penghalang, atau bersentuhan kulit lawan jenis non-mahram menurut mazhab Syafi'i."
      }
    ],
    bacaanTitle: "Niat & Doa Berwudhu",
    bacaanList: [
      {
        name: "Membaca Basmalah Sebelum Wudhu",
        arabic: "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ",
        latin: "Bismillahirrahmanirrahim.",
        translation: "Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang.",
        explanation: "Mengawali wudhu dengan menyebut nama Allah agar setiap tetes air membawa keberkahan dan membersihkan jiwa sebelum sholat."
      },
      {
        name: "Niat Wudhu",
        arabic: "نَوَيْتُ الْوُضُوْءَ لِرَفْعِ الْحَدَثِ الْأَصْغَرِ فَرْضًا لِلّٰهِ تَعَالَى",
        latin: "Nawaitul wudhuu'a liraf'il hadatsil ashghari fardhan lillahi ta'aala.",
        translation: "Aku niat berwudhu untuk menghilangkan hadats kecil fardhu karena Allah Ta'ala.",
        explanation: "Tempat niat yang utama adalah di dalam hati ketika air pertama kali menyentuh wajah. Melafalkannya membantu hati lebih fokus."
      },
      {
        name: "Doa Setelah Wudhu",
        arabic: "أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ. اللّٰهُمَّ اجْعَلْنِيْ مِنَ التَّوَّابِيْنَ وَاجْعَلْنِيْ مِنَ الْمُتَطَهِّرِيْنَ",
        latin: "Asyhadu alla ilaha illallah wahdahu la syarika lah, wa asyhadu anna Muhammadan 'abduhu wa rasuluh. Allahummaj'alni minat-tawwabina waj'alni minal-mutathahhirin.",
        translation: "Aku bersaksi tiada Tuhan selain Allah Yang Maha Esa dan tiada sekutu bagi-Nya, dan aku bersaksi bahwa Nabi Muhammad adalah hamba dan utusan-Nya. Ya Allah, jadikanlah aku termasuk orang-orang yang bertaubat dan jadikanlah aku termasuk orang-orang yang menyucikan diri.",
        explanation: "Rasulullah SAW mengabarkan bahwa siapa yang menyempurnakan wudhu lalu membaca doa ini, dibukakan baginya delapan pintu surga (HR. Muslim & Tirmidzi)."
      }
    ],
    closing: "Ketika air wudhu mengalir membasuh wajah, tangan, dan kaki, rasakan ketenangannya. Rasulullah SAW menyampaikan bahwa bersama tetesan air wudhu yang jatuh, berguguran pula dosa-dosa kecil yang pernah kita lakukan."
  },
  {
    id: "makna-sholat",
    title: "Kenapa Sholat Itu Penting?",
    subtitle: "Memahami sholat sebagai kebutuhan hati, bukan hanya kewajiban.",
    icon: "shield",
    intro: "Sholat adalah tiang agama dan inti dari seluruh ibadah kita. Seringkali kita terjebak menganggap sholat sebagai rutinitas fisik belaka, padahal ia adalah tempat istirahat terdalam bagi jiwa yang lelah dinodai hiruk-pikuk kehidupan dunia.",
    bulletPoints: [
      {
        title: "Hubungan Langsung Tanpa Perantara",
        desc: "Sholat adalah waktu privat di mana kita terhubung langsung dengan Allah, Sang Rahman, Sang Rahim. Tanpa ada perantara, kita bebas mengadu, bersujud, dan menaruh segala beban hidup kita."
      },
      {
        title: "Bukan Sekadar Rutinitas, Tapi Tempat Pulang",
        desc: "Saat beraktivitas, hati kita kerap kali terpecah dan tersesat. Sholat lima kali dalam sehari hadir bagaikan muara tempat hati kembali berlabuh, meluruskan arah, dan beristirahat sejenak dari keletihan dunia."
      },
      {
        title: "Perkara Pertama yang Dihisab",
        desc: "Amalan pertama seorang hamba yang akan dihisab pada hari kiamat kelak adalah sholatnya. Jika sholatnya baik, maka sungguh ia telah beruntung dan selamat. Jika sholatnya rusak, ia akan merugi."
      },
      {
        title: "Obat dari Segala Gelisah dan Hati yang Kosong",
        desc: "Manusia sering merasa hampa, cemas, dan hampa arah. Dengan mengingat Allah dalam sholat yang khusyuk, ketenangan yang sejati akan dialirkan ke dalam sel-sel hati kita."
      }
    ],
    closing: "Maka, pandanglah sholat bukan lagi sebagai beban yang harus segera digugurkan kewajibannya, melainkan sebagai hadiah istimewa, waktu pertemuan yang paling kita tunggu-tunggu bersama Allah SWT."
  },
  {
    id: "arti-bacaan",
    title: "Arti Bacaan Sholat",
    subtitle: "Pahami bacaan dari takbir sampai salam.",
    icon: "book-open",
    intro: "Bagaimana hati kita bisa tersentuh jika lidah kita melafalkan kata-kata yang tidak kita mengerti artinya? Memahami arti dari doa-doa yang kita bacakan di dalam sholat adalah salah satu jembatan terbesar menuju kekhushukan.",
    bacaanList: [
      {
        name: "Takbiratul Ihram",
        arabic: "اللّٰهُ أَكْبَرُ",
        latin: "Allahu Akbar",
        translation: "Allah Maha Besar.",
        explanation: "Kita memulai sholat dengan mengakui bahwa Allah lebih besar dari semua urusan, kekhawatiran, pekerjaan, dan ambisi dunia yang sedang kita pikirkan."
      },
      {
        name: "Doa Iftitah",
        arabic: "اللّٰهُ أَكْبَرُ كَبِيرًا، وَالْحَمْدُ لِلّٰهِ كَثِيرًا، وَسُبْحَانَ اللّٰهِ بُكْرَةً وَأَصِيلًا. إِنِّى وَجَّهْتُ وَجْهِيَ لِلَّذِي فَطَرَ السَّمَاوَاتِ وَالْأَرْضَ حَنِيفًا مُسْلِمًا وَمَا أَنَا مِنَ الْمُشْرِكِينَ. إِنَّ صَلَاتِي وَنُسُكِي وَمَحْيَايَ وَمَمَاتِي لِلّٰهِ رَبِّ الْعَالَمِينَ. لَا شَرِيكَ لَهُ وَبِذٰلِكَ أُمِرْتُ وَأَنَا مِنَ الْمُسْلِمِينَ",
        latin: "Allahu akbaru kabira, walhamdu lillahi katsira, wa subhanallahi bukraw wa ashila. Inni wajjahtu wajhiya lilladzii fatharas samawati wal ardha hanifam muslimaw wa ma ana minal musyrikin. Inna sholatii wa nusukii wa mahyaya wa mamatii lillahi rabbil 'alamiin. La syariika lahu wa bidzalika umirtu wa ana minal muslimiin.",
        translation: "Allah Maha Besar dengan sebesar-besarnya, segala puji bagi Allah sebanyak-banyaknya, dan Maha Suci Allah di waktu pagi dan petang. Sesungguhnya aku hadapkan wajahku kepada Zat yang menciptakan langit dan bumi dengan keadaan lurus dan berserah diri, dan aku bukanlah dari golongan orang-orang musyrik. Sesungguhnya sholatku, ibadahku, hidupku, dan matiku hanya untuk Allah, Tuhan semesta alam. Tidak ada sekutu bagi-Nya dan dengan demikianlah aku diperintahkan dan aku termasuk golongan orang muslim.",
        explanation: "Sebuah ikrar kepasrahan total seutuhnya. Kita menyerahkan seluruh jatah hidup dan mati kita secara tulus hanya untuk Allah."
      },
      {
        name: "Surah Al-Fatihah (Ayat Inti)",
        arabic: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ . اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ",
        latin: "Iyyaka na'budu wa iyyaka nasta'iin. Ihdinas-shirothol mustaqiim.",
        translation: "Hanya kepada-Mu lah kami menyembah, dan hanya kepada-Mu lah kami memohon pertolongan. Tunjukkanlah kami jalan yang lurus.",
        explanation: "Dialog agung antara Sang Pencipta dan hamba-Nya. Allah menjawab secara langsung setiap kalimat Al-Fatihah yang kita baca dengan penuh kesadaran."
      },
      {
        name: "Rukuk",
        arabic: "سُبْحَانَ رَبِّيَ الْعَظِيمِ وَبِحَمْدِهِ",
        latin: "Subhana rabbiyal 'adhimi wa bihamdih.",
        translation: "Maha Suci Tuhanku Yang Maha Agung dan dengan segala puji bagi-Nya.",
        explanation: "Saat posisi punggung sejajar, kita menundukkan kesombongan intelektual dan ego kita di hadapan keagungan Allah."
      },
      {
        name: "I'tidal",
        arabic: "رَبَّنَا لَكَ الْحَمْدُ مِلْءَ السَّمَاوَاتِ وَمِلْءَ الْأَرْضِ وَمِلْءَ مَا شِئْتَ مِنْ شَيْءٍ بَعْدُ",
        latin: "Rabbana lakal hamdu mil'us samawati wa mil'ul ardhi wa mil'u ma syi'ta min syai'in ba'du.",
        translation: "Ya Tuhan kami, segala puji bagi-Mu, sepenuh langit dan sepenuh bumi, serta sepenuh apa saja yang Engkau kehendaki setelah itu.",
        explanation: "Berdiri tegak kembali setelah rukuk, kita bersyukur atas rahmat Allah yang meluap memenuhi semesta alam."
      },
      {
        name: "Sujud",
        arabic: "سُبْحَانَ رَبِّيَ الْأَعْلَى وَبِحَمْدِهِ",
        latin: "Subhana rabbiyal a'la wa bihamdih.",
        translation: "Maha Suci Tuhanku Yang Maha Tinggi dan dengan segala puji bagi-Nya.",
        explanation: "Posisi di mana bagian tubuh terhormat kita (dahi dan wajah) diletakkan sejajar tanah. Inilah momen terdekat kita dengan Allah, tempat mustajab melangitkan doa."
      },
      {
        name: "Duduk di Antara Dua Sujud",
        arabic: "رَبِّ اغْفِرْ لِي وَارْحَمْنِي وَاجْبُرْنِي وَارْفَعْنِي وَارْزُقْنِي وَاهْدِنِي وَعَافِنِي وَاعْفُ عَنِّي",
        latin: "Rabbighfirlii warhamnii wajburnii warfa'nii warzuqnii wahdinii wa 'aafinii wa'fu 'annii.",
        translation: "Ya Tuhanku, ampunilah aku, rahmatilah aku, cukupkanlah kekuranganku, tinggikanlah derajatku, berilah aku rezeki, berilah aku petunjuk, sehatkanlah aku, dan maafkanlah aku.",
        explanation: "Doa yang luar biasa lengkap. Semua kebutuhan dunia dan akhirat (ampunan, kesehatan, rezeki, hidayah) terkumpul dalam duduk yang singkat ini."
      },
      {
        name: "Tasyahud Akhir",
        arabic: "التَّحِيَّاتُ الْمُبَارَكَاتُ الصَّلَوَاتُ الطَّيِّبَاتُ لِلّٰهِ. السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ. السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللّٰهِ الصَّالِحِينَ",
        latin: "At-tahiyyatul mubarakaatus-sholawaatut-thayyibaatu lillah. Assalamu 'alaika ayyuhan-nabiyyu wa rahmatullahi wa barakaatuh. Assalamu 'alaina wa 'ala 'ibadillahis-sholihiin.",
        translation: "Segala penghormatan yang penuh berkah, segenap sholawat dan kebaikan adalah milik Allah. Semoga keselamatan, rahmat Allah, dan berkah-Nya tetap tercurahkan kepadamu, wahai Nabi. Semoga keselamatan juga tercurahkan kepada kami dan para hamba Allah yang shalih.",
        explanation: "Mengulang salam penghormatan agung saat malam Mi'raj dan mendoakan keselamatan bagi seluruh hamba yang shalih di muka bumi."
      },
      {
        name: "Salam",
        arabic: "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ",
        latin: "Assalamu 'alaikum wa rahmatullah.",
        translation: "Semoga keselamatan dan rahmat Allah tercurah kepadamu.",
        explanation: "Diakhiri dengan menoleh ke kanan dan kiri, membawa pesan bahwa setelah selesai berdialog dengan Allah, kita harus kembali menyebarkan kedamaian dan kasih sayang kepada sesama makhluk hidup."
      }
    ],
    closing: "Setiap kata dalam sholat adalah intisari dari doa terbaik. Hayatilah perlahan-lahan kalimat demi kalimat tersebut agar meresap ke sanubari Anda."
  },
  {
    id: "makna-gerakan",
    title: "Makna Gerakan Sholat",
    subtitle: "Setiap gerakan punya pesan untuk hati.",
    icon: "activity",
    intro: "Sholat bukan sekadar senam fisik ritmis. Setiap gerakan, mulai dari menghadap kiblat, ruku, sujud, hingga salam memiliki bahasa tubuh rohaniah yang sarat akan makna mendalam.",
    bulletPoints: [
      {
        title: "Berdiri Tegak Menghadap Kiblat",
        desc: "Menyimbolkan kesiapan penuh jiwa dan raga untuk menghadap Sang Pencipta Jagat Raya. Kita rapikan jasmani kita, kita kumpulkan fokus pikiran, dan kita tinggalkan urusan dunia di belakang punggung."
      },
      {
        title: "Rukuk (Membungkuk)",
        desc: "Rukuk adalah visualisasi dari sikap tunduk jasmani. Dengan membungkukkan badan, kita menyatakan bahwa ego dan keangkuhan kita luluh di hadapan kebesaran Allah SWT."
      },
      {
        title: "Sujud (Menempelkan Dahi)",
        desc: "Inilah puncak penghambaan diri. Kepala yang biasa kita gunakan untuk berpikir dan kita banggakan kini sejajar dengan kaki di atas tanah. Di titik terendah fisik inilah rohani kita melesat ke posisi tertinggi di sisi Allah."
      },
      {
        title: "Duduk yang Tenang",
        desc: "Mencerminkan keteduhan batin sekembalinya kita dari sujud yang dekat dengan Allah. Duduk tegak dengan sopan, memohon ampunan, kesehatan, kasih sayang, dan petunjuk dalam hidup."
      },
      {
        title: "Salam (Menoleh Kanan & Kiri)",
        desc: "Sholat ditutup dengan menebarkan salam kedamaian. Ini adalah simbol bahwa seorang mukmin harus menjadi sumber kesejukan, keamanan, dan manfaat bagi lingkungan sosial di sekelilingnya."
      }
    ],
    closing: "Melakukan gerakan sholat dengan tumakninah (tenang dan jeda sejenak) membantu tubuh dan hati sinkron dalam kedamaian spiritual."
  },
  {
    id: "cara-khusyuk",
    title: "5 Cara Supaya Sholat Lebih Dihayati",
    subtitle: "Pelan-pelan belajar hadir dalam sholat.",
    icon: "sparkles",
    intro: "Khusyuk bukanlah hal ajaib yang datang tiba-tiba. Khusyuk adalah rezeki rohaniah yang harus diusahakan, dilatih, dan dijaga dengan sungguh-sungguh. Berikut adalah 5 cara praktis untuk melatih kehadiran hati:",
    bulletPoints: [
      {
        title: "1. Berdoa Sebelum Takbiratul Ihram",
        desc: "Sebelum mengadahkan tangan untuk takbir, bacalah doa pendek di dalam hati: 'Ya Allah, izinkan aku menikmati sholat ini, karena khusyuk itu adalah rezeki-Mu, dan ia perlu diminta secara tulus.'"
      },
      {
        title: "2. Bayangkan Ini Adalah Sholat Terakhirmu",
        desc: "Ingatlah bahwa maut bisa menjemput kita kapan saja tanpa aba-aba. Tanamkan rasa di dalam dada: 'Mungkin sujud hari ini adalah sujud terakhir yang bisa kulakukan di atas muka bumi ini sebelum menghadap-Mu.'"
      },
      {
        title: "3. Sesekali Tukar Bacaan Surah Pendek",
        desc: "Jika kita terus menerus membaca surah pendek yang sama secara otomatis tanpa berpikir, pikiran kita akan mudah melayang ke mana-mana. Cobalah sesekali membaca ayat atau surah lain yang kita pahami tafsir atau maknanya agar hati ikut berbicara."
      },
      {
        title: "4. Perlambat Setiap Transisi Gerakan",
        desc: "Hindari sholat kilat bagai burung mematuk makanan. Berikan jeda tenang (tumakninah) minimal selama satu bacaan tasbih di setiap ruku, i'tidal, sujud, dan duduk. Rasakan sendi-sendi Anda rileks menikmati ketaatan."
      },
      {
        title: "5. Sadari Bahwa Allah Masih Memilihmu",
        desc: "Dari sekian miliar manusia sibuk di luar sana yang lalai dan mengabaikan panggilan-Nya, Allah SWT masih melunakkan hatimu dan memilihmu untuk bersimpuh di sajadah hari ini. Ini adalah bukti rasa cinta Allah yang luar biasa padamu."
      }
    ],
    closing: "Belajar khusyuk adalah proses seumur hidup. Jangan pernah berputus asa jika pikiran Anda melayang, tuntun kembali fokus Anda dengan halus kepada kalimat yang Anda lafalkan."
  },
  {
    id: "renungan-sholat",
    title: "Jangan Sia-siakan Sholat",
    subtitle: "Pengingat singkat agar hati kembali sadar.",
    icon: "heart",
    intro: "Terkadang kita terburu-buru ingin sholat kita cepat selesai hanya untuk mengejar urusan duniawi yang sebenarnya berada sepenuhnya di tangan Allah SWT yang sedang kita hadapi.",
    closing: "Sholat itu bukan sekadar kewajiban yang menggugurkan dosa, melainkan cara Allah menyelamatkan jiwa kita dari rasa hampa, gelisah, dan hilang arah. Kalau sholat masih terasa sebagai beban yang berat, pelan-pelan marilah belajar memahami maknanya kembali. Kita tidak perlu langsung menuntut diri khusyuk 100% sempurna dengan seketika, mulailah dengan hadir seutuhnya, sadar, dan menyadari bahwa saat ini, detik ini, Anda sedang ditatap dan diajak bicara oleh Tuhan pencipta semesta alam."
  }
];

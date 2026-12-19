export interface ChangelogEntry {
  version: string; // Format: 'MAJOR.MINOR' (e.g. '2.2', '2.1', '2.0', '1.0')
  date: string; // e.g. '21 Agustus 2026'
  title?: string;
  category: 'Pembaruan' | 'Perbaikan' | 'Fitur Baru' | 'Rilis Utama';
  changes: string[];
}

export interface AppVersionState {
  current: string;
  initial: string;
  history: ChangelogEntry[];
}

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '3.76',
    date: '19 Desember 2026',
    title: 'Desain Baru Catatan Pribadi & Akses Cepat di Header Beranda',
    category: 'Pembaruan',
    changes: [
      'Menambahkan tombol ikon Catatan Pribadi di sebelah kiri ikon Profil pada pojok kanan atas Beranda agar lebih mudah dijangkau',
      'Mendesain ulang halaman editor Catatan Pribadi menjadi lembaran jurnal kaca buram yang tenang dengan status simpan otomatis, indikator tanggal & jumlah kata, serta bar aksi melayang di bawah untuk Sematkan/Favorit, Salin, dan Hapus',
      'Menambahkan tombol kembali melingkar serta merapikan header pada halaman daftar Catatan Pribadi agar serasi di semua tema (Biru & Pink, Terang & Gelap)'
    ]
  },
  {
    version: '3.75',
    date: '19 Desember 2026',
    title: 'Mode Gelap Lebih Tenang Tanpa Outline Berlapis',
    category: 'Pembaruan',
    changes: [
      'Menghaluskan seluruh garis tepi kaca pada mode Gelap (Biru & Pink) dari aksen terang menjadi kilau putih tipis yang tenang agar tidak terlihat seperti rangka garis bertumpuk',
      'Menghapus garis tepi pada komponen lapisan dalam (tombol kecil, pill filter tidak aktif, dan bingkai baki 5 waktu sholat) sehingga pemisahan tampilan mengandalkan perbedaan warna permukaan yang lembut',
      'Melembutkan garis pembatas dan bayangan dalam pada mode Gelap agar nyaman dilihat di malam hari'
    ]
  },
  {
    version: '3.74',
    date: '19 Desember 2026',
    title: 'Ikon Tasbih Baru, Tunda Pengingat, Fade Tab Lebih Halus & Garis Pembatas Lurus',
    category: 'Pembaruan',
    changes: [
      'Menyembunyikan pop-up pengingat saat berada di halaman Tasbih serta menunda pengingat pada sesi aktif ketika pengguna memilih "Ingatkan Saya Nanti"',
      'Mengganti ikon masjid pada tombol tengah navigasi bawah menjadi ikon tasbih yang serasi dengan layar pembuka',
      'Memperpanjang gradasi fade di bawah bar tab Dzikir serta menambah jarak atas kartu agar kartu tidak bertabrakan dengan tab saat digulir',
      'Mengubah garis pemisah waktu sholat (Subuh, Dzuhur, Ashar, Maghrib, Isya) menjadi garis tipis lurus tanpa lengkungan sudut'
    ]
  },
  {
    version: '3.73',
    date: '19 Desember 2026',
    title: 'Perbaikan Tombol Selesai Dibaca yang Menumpuk di Atas Pop-up',
    category: 'Perbaikan',
    changes: [
      'Menurunkan urutan lapisan tombol melayang "Selesai Dibaca" agar selalu berada di belakang pop-up pengingat maupun dialog konfirmasi',
      'Menaikkan urutan lapisan pop-up pengingat (Dua Ayat Terakhir Al-Baqarah & Dzikir Harian) serta seluruh dialog konfirmasi agar tombol aksi tidak pernah tertutup atau bertumpuk'
    ]
  },
  {
    version: '3.72',
    date: '19 Desember 2026',
    title: 'Perbaikan Kotak Teks Splash iOS, Pop-up Lebih Bersih & Riak Tunggal',
    category: 'Perbaikan',
    changes: [
      'Menghilangkan kotak gelap di belakang teks layar pembuka (Splash) pada Safari/iOS dengan mengganti filter blur berat menjadi gradasi radial halus serta menghapus content-visibility yang memicu artefak komposit',
      'Membersihkan outline berlapis pada pop-up pengingat (Dua Ayat Terakhir Al-Baqarah & Dzikir Harian) sehingga hanya memakai lapisan permukaan tonal lembut tanpa garis tepi bertumpuk',
      'Menyederhanakan gelombang riak pada Tasbih menjadi satu gelombang tunggal per ketukan tanpa gema ganda'
    ]
  },
  {
    version: '3.71',
    date: '19 Desember 2026',
    title: 'Riak Air Layar Penuh & Latar Tasbih Lebih Bersih',
    category: 'Pembaruan',
    changes: [
      'Menghapus latar siluet masjid di halaman Tasbih agar tampilan lebih bersih, tenang, dan lapang',
      'Memperluas animasi gelombang riak air dan gema cahayanya sehingga memancar mulus dari lingkaran tengah hingga memenuhi seluruh layar',
      'Menempatkan teks dzikir dan tombol navigasi tetap tajam di atas lapisan riak layar penuh'
    ]
  },
  {
    version: '3.70',
    date: '19 Desember 2026',
    title: 'Tasbih Riak Air & Cahaya Lebih Halus (Tanpa Toples)',
    category: 'Pembaruan',
    changes: [
      'Menghapus tema 3 Toples dan tombol pemilih mode sehingga halaman Tasbih kini fokus sepenuhnya pada tampilan Riak Air & Cahaya yang tenang dan ringan',
      'Menghaluskan gerak cincin progres dan titik cahaya penunjuk dengan satu pegas animasi tersinkronisasi agar meluncur mulus mengikuti keliling lingkaran tanpa loncatan',
      'Menghapus filter blur berat pada garis SVG dan menjaga lingkaran kaca tengah tetap terpasang tanpa berkedip saat diketuk cepat'
    ]
  },
  {
    version: '3.69',
    date: '19 Desember 2026',
    title: 'Mode Tasbih Baru: Riak Air & Cahaya (Zen Ripple)',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan tampilan Tasbih Digital model Riak Air & Cahaya yang tenang dan minimalis: setiap ketukan memancarkan gelombang riak kaca halus, mengisi cincin progres bercahaya dengan titik penunjuk lembut, dan menampilkan angka besar di dalam lingkaran kaca buram',
      'Menambahkan pemilih mode ringan (Riak | Toples) di atas halaman Tasbih sehingga pengguna tetap bisa berpindah ke tampilan 3 Toples kapan saja dengan hitungan dzikir yang tersinkronisasi penuh',
      'Seluruh efek riak dan cincin otomatis menyesuaikan tema Biru maupun Pink pada mode Terang maupun Gelap'
    ]
  },
  {
    version: '3.68',
    date: '19 Desember 2026',
    title: 'Navigasi Bawah 3 Tab & Pemindahan Ikon Profil ke Beranda',
    category: 'Pembaruan',
    changes: [
      'Menghapus menu Jadwal yang isinya serupa dengan kartu jadwal sholat di Beranda',
      'Memindahkan akses Profil ke ikon bundar kaca di pojok kanan atas Beranda lengkap dengan tombol kembali yang halus di halaman Profil',
      'Menyederhanakan navigasi bawah melayang menjadi 3 menu berurutan: Beranda, Tasbih (tombol tengah), dan Dzikir',
      'Menyelaraskan pintasan di Profil menjadi Arah Kiblat serta memastikan tombol kembali dari Kompas Kiblat mengarah ke Beranda'
    ]
  },
  {
    version: '3.67',
    date: '19 Desember 2026',
    title: 'Menghapus Ilustrasi Mihrab di Kartu Jadwal Sholat',
    category: 'Pembaruan',
    changes: [
      'Menghapus ilustrasi lengkung mihrab pada kartu utama halaman Jadwal Sholat dan merapikan proporsi teks waktu sholat berikutnya beserta kutipan di sampingnya'
    ]
  },
  {
    version: '3.66',
    date: '19 Desember 2026',
    title: 'Penyelarasan Desain Kartu Jadwal Sholat dengan Beranda',
    category: 'Pembaruan',
    changes: [
      'Menyamakan bagian atas kartu utama di halaman Jadwal Sholat dengan gaya kartu di Beranda: siluet kubah lembut, ikon masjid, pemilih lokasi GPS, tanggal, kapsul jam aktif, garis pembatas dengan pill "Sholat Berikutnya" di tengah, serta ilustrasi lengkung mihrab dan kutipan singkat',
      'Menjaga grafik lengkung perjalanan waktu sholat serta hitung mundur detik langsung di dalam kartu yang serasi di seluruh tema Biru & Pink (Terang/Gelap)',
      'Menghapus tombol lokasi ganda di judul atas halaman Jadwal Sholat agar tampilan lebih bersih dan lega'
    ]
  },
  {
    version: '3.65',
    date: '19 Desember 2026',
    title: 'Penyeragaman & Peningkatan Hierarki Warna Teks Global',
    category: 'Pembaruan',
    changes: [
      'Menyeragamkan seluruh warna teks aksen (--text-accent dan .text-primary-blue) menjadi satu nada Biru atau Pink yang konsisten di seluruh layar, kartu, grafik Jadwal Sholat, Kompas Kiblat, dan komponen lainnya',
      'Merapikan kontras hierarki teks utama, sekunder, dan redup pada ke-4 kombinasi tema (Terang/Gelap × Biru/Pink) agar bersih, tenang, dan tidak bercampur nada biru/pink muda-tua yang saling bertabrakan',
      'Menyelaraskan pemetaan kelas teks lama (slate-400, slate-500, slate-600, slate-700, slate-800) agar seragam mengikuti token tema aktif di mode Terang maupun Gelap'
    ]
  },
  {
    version: '3.64',
    date: '19 Desember 2026',
    title: 'Redesign Badge Jam & Kapsul Sisa Waktu di Jadwal Sholat',
    category: 'Pembaruan',
    changes: [
      'Mengganti kotak jam sholat berikutnya dengan pill kaca lembut berwarna tema lengkap dengan ikon jam minimalis',
      'Merancang ulang baris Sisa Waktu menjadi kapsul gradasi kaca bercahaya sesuai tema aktif (Biru & Pink, Terang & Gelap) dengan indikator titik hidup dan tipografi angka putih yang jelas'
    ]
  },
  {
    version: '3.63',
    date: '19 Desember 2026',
    title: 'Header Halaman Detail Menyatu Halus Tanpa Garis Pembatas',
    category: 'Perbaikan',
    changes: [
      'Menghapus garis bayangan tipis dan tepi buram tajam pada bagian bawah header halaman detail (Detail Doa, Surat Yasin, Al-Waqi’ah, Kiblat, dan lainnya)',
      'Menggantinya dengan transisi pudar bertahap (feather blur) agar header menyatu mulus dengan latar di seluruh tema Terang/Gelap Biru maupun Pink'
    ]
  },
  {
    version: '3.62',
    date: '19 Desember 2026',
    title: 'Perbaikan Hitung Mundur NaN & Tata Letak Kartu Jadwal Sholat',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki bug hitung mundur Sisa Waktu yang tampil "Na :Na :Na" pada halaman Jadwal Sholat akibat ketidaksesuaian properti komponen countdown',
      'Menambahkan pengaman nilai waktu pada PrayerCountdown agar tidak pernah menampilkan NaN',
      'Menata ulang bagian atas kartu Sholat Berikutnya di Jadwal Sholat agar jam sholat dan kotak Sisa Waktu tidak saling bertumpuk di layar HP'
    ]
  },
  {
    version: '3.61',
    date: '19 Desember 2026',
    title: 'Perbaikan Tombol Layar Nyala (Dual-Engine Wake Lock)',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki tombol Layar Nyala yang sebelumnya gagal aktif tanpa respon pada iframe, iOS Safari, atau mode hemat daya dengan menambahkan mekanisme cadangan video senyap otomatis ketika Screen Wake Lock bawaan dibatasi browser',
      'Memperjelas tampilan aktif tombol Layar Nyala sesuai tema Biru/Pink serta menambahkan pesan status singkat bila perangkat tetap membatasi fitur',
      'Menyempurnakan sinkronisasi status saat layar kembali dibuka atau dilepas oleh sistem'
    ]
  },
  {
    version: '3.60',
    date: '19 Desember 2026',
    title: 'Kompas Kiblat, Konsistensi Dzikir, Layar Nyala & Polesan Navigasi Halus',
    category: 'Fitur Baru',
    changes: [
      'Menghapus garis bawah pada ikon aktif di navigasi bawah melayang serta menambahkan efek kabut pudar halus di belakang navigasi agar teks kartu yang lewat tetap bersih',
      'Menambahkan efek pudar tepi kanan pada tab dan filter kategori di halaman Dzikir serta memperjelas kontras ikon & placeholder pencarian',
      'Menambahkan banner pembaruan otomatis PWA ("Versi baru tersedia — Muat ulang") agar pembaruan tidak memutus bacaan secara tiba-tiba',
      'Menambahkan fitur Kompas Arah Kiblat presisi berbasis koordinat GPS lengkap dengan perhitungan jarak ke Makkah dan dukungan sensor kompas langsung (termasuk izin iOS)',
      'Menambahkan kartu Konsistensi Dzikir Hari Ini (Pagi, Petang, Malam & hitungan beruntun) di Beranda',
      'Menambahkan kontrol ukuran huruf Arab & tombol Layar Nyala (Screen Wake Lock) di halaman Detail Doa, Surah Yasin, dan Surah Al-Waqi’ah'
    ]
  },
  {
    version: '3.59',
    date: '19 Desember 2026',
    title: 'Penyempurnaan Transisi Halus Header & Area Status Bar (Bebas Garis Tajam)',
    category: 'Perbaikan',
    changes: [
      'Menghilangkan garis potong tegas di bawah status bar iOS dengan menyamakan warna latar teratas tema, menambahkan efek pudar lembut (feather mask) pada langit atmosfer Beranda dan Jadwal, serta menata ulang jarak aman atas',
      'Mengganti garis batas kaku di bawah tombol kategori pada halaman Dzikir dengan header kaca buram progresif yang memudar halus sehingga daftar doa mengalir mulus tanpa sekat tajam',
      'Menghaluskan garis bawah pada header halaman detail agar selaras di seluruh tema Terang/Gelap (Biru & Pink)'
    ]
  },
  {
    version: '3.58',
    date: '19 Desember 2026',
    title: 'Desain Baru Ikon Aplikasi PWA Premium (Tema Biru & Pink)',
    category: 'Pembaruan',
    changes: [
      'Merancang ulang seluruh ikon aplikasi PWA dengan visual glassmorphism islami: lengkung mihrab kaca bercahaya, siluet masjid simetris, bulan sabit, dan bintang pada gradasi Biru Elektrik serta Rose Pink',
      'Menyediakan paket lengkap ikon PNG resolusi tinggi (192x192, 512x512, maskable Android area aman tanpa terpotong, dan apple-touch-icon 180x180 untuk iOS Safari) serta ikon SVG vektor untuk favicon browser',
      'Menyinkronkan seluruh manifest PWA (default, Biru, Pink) dan pergantian ikon otomatis saat pengguna mengganti tema'
    ]
  },
  {
    version: '3.57',
    date: '19 Desember 2026',
    title: 'Penyelarasan Warna Animasi Langit Sore dengan Tema Biru & Pink',
    category: 'Perbaikan',
    changes: [
      'Menghapus seluruh nuansa warna oranye/persik pada daun berjatuhan dan pendaran cahaya langit sore',
      'Menyelaraskan warna daun berjatuhan serta halo latar langit utama dan kubah mihrab agar murni mengikuti tema aktif (Biru es di tema Biru, dan Pink lembut di tema Pink) pada mode Terang maupun Gelap'
    ]
  },
  {
    version: '3.56',
    date: '19 Desember 2026',
    title: 'Animasi Langit Dinamis Sesuai Waktu (Pagi, Siang, Sore & Malam)',
    category: 'Pembaruan',
    changes: [
      'Mengganti ikon bulan statis pada langit utama dan kubah mihrab dengan animasi halus yang otomatis berubah mengikuti waktu hari',
      'Pagi hari menampilkan burung terbang lembut melintasi langit cerah dengan pendaran hangat pagi',
      'Siang hari menampilkan awan transparan melayang perlahan dan halus di atas siluet masjid',
      'Sore hari menampilkan daun berjatuhan lembut dengan ayunan angin senja serta cahaya matahari terbenam yang serasi dengan tema Biru dan Pink',
      'Malam hari menampilkan bintang-bintang yang berkelap-kelip tenang dengan animasi GPU yang ringan dan tetap menghormati pengaturan kurangi gerakan'
    ]
  },
  {
    version: '3.55',
    date: '19 Desember 2026',
    title: 'Audit & Perbaikan Menyeluruh Semua Menu Menjadi Halus & Seragam',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki layar Dzikir Setelah Sholat secara menyeluruh: menghapus bingkai tajam bertumpuk, memperbaiki cincin hitung yang terpotong oleh bilah bawah, menyelaraskan cahaya tema Pink/Biru, mengganti label kaku dengan teks yang ramah, serta meningkatkan kontras tombol Sebelumnya/Lanjut',
      'Merancang ulang halaman Amalan Malam dengan kartu akordeon kaca yang seragam di seluruh 4 tema (Terang/Gelap × Biru/Pink) serta kontrol segmen jumlah rakaat Witir',
      'Memperbaiki aksara Arab yang terselip di transliterasi Latin QS. Al-Baqarah ayat 286 pada pengingat malam, menerjemahkan teks bantuan bahasa Inggris pada Doa Pribadi, dan membetulkan typo di beberapa menu',
      'Menyeragamkan tampilan, ikon, pencarian kaca, dan modal pada Detail Doa, Doa Favorit, Ruang Hajat, Surah Yasin, Surah Al-Waqi’ah, Doa Pribadi, Catatan Pribadi, Onboarding, Panduan Layar Utama, Riwayat Pembaruan, serta Pesan Developer'
    ]
  },
  {
    version: '3.54',
    date: '19 Desember 2026',
    title: 'Penyempurnaan Ikon Presisi & Ilustrasi Masjid Halus di Semua Tema',
    category: 'Pembaruan',
    changes: [
      'Merancang ulang ilustrasi langit masjid dan kubah mihrab dengan kurva ogee halus, bulan sabit mask presisi, pendaran jendela hangat lembut, dan kabut cakrawala yang menyatu tanpa tepi tajam',
      'Memperbaiki warna menara kiri yang sempat tampil biru pada tema Pink serta menambahkan ID SVG unik agar bebas bentrok antar halaman',
      'Menyeragamkan seluruh ikon navigasi, Beranda, Ruang Hajat, Pengguna Aktif, dan 5 waktu sholat agar lebih tajam, proporsional, dan jelas maknanya (termasuk mengganti ikon bulan pada Pengguna Aktif dan ikon dokumen pada tab Jadwal)',
      'Merapikan tata letak header widget Jadwal Sholat dengan label Indonesia agar nama kota tampil utuh tanpa terpotong'
    ]
  },
  {
    version: '3.53',
    date: '14 November 2026',
    title: 'Penyempurnaan Grafik Linimasa Sholat Solar Arc Full-Width',
    category: 'Pembaruan',
    changes: [
      'Memperluas grafik kurva waktu sholat menjadi lebar penuh kartu agar seluruh label waktu (Subuh, Dzuhur, Ashar, Maghrib, Isya) tampil tajam, lega, dan bebas sesak di layar ponsel',
      'Menggunakan kurva Bezier kubik C1-kontinu yang mulus dengan garis bantu vertikal putus-putus, gradien aurora biru elektrik berlapis, dan indikator progres yang menempel presisi di sepanjang lintasan kurva',
      'Menghilangkan penanda cahaya ganda pada malam hari setelah Isya sehingga sorotan hanya terfokus pada waktu sholat berikutnya'
    ]
  },
  {
    version: '3.52',
    date: '14 November 2026',
    title: 'Penyesuaian Posisi & Proporsi Teks Arab pada Tasbih Digital',
    category: 'Perbaikan',
    changes: [
      'Menurunkan posisi blok bacaan dzikir Arab dengan jarak atas yang lebih lega agar tidak menempel pada baris header indikator progres',
      'Menyesuaikan ukuran huruf Arab dan Latin agar lebih seimbang secara visual dengan area untaian manik dan tiga toples kaca'
    ]
  },
  {
    version: '3.51',
    date: '14 November 2026',
    title: 'Presisi Penempatan Grid Manik 3D & Animasi Jalur Terarah',
    category: 'Pembaruan',
    changes: [
      'Menghilangkan penempatan acak/gravitasi bebas dan menggantinya dengan sistem koordinat grid deterministik 33 titik yang rapi, simetris, dan bebas tumpang tindih di setiap toples',
      'Menambahkan lintasan kurva Bezier terarah yang berbeda untuk masing-masing toples (kiri untuk Subhanallah, tengah untuk Alhamdulillah, kanan untuk Allahu Akbar)',
      'Menampilkan garis panduan putus-putus sementara yang hanya muncul mengikuti arah gerak manik selama animasi berlangsung dan menghilang sempurna setelah manik mendarat',
      'Menyelaraskan sisa manik pada untaian atas secara akurat dengan hitungan aktif, toples tujuan, dan mencegah duplikasi penempatan saat ketukan cepat'
    ]
  },
  {
    version: '3.50',
    date: '14 November 2026',
    title: 'Penyempurnaan Tasbih Interaktif Layar Penuh & Pembesaran 3 Toples Kaca',
    category: 'Pembaruan',
    changes: [
      'Menghapus tombol counter di bagian bawah dan mengubah seluruh area utama Tasbih menjadi permukaan sentuh layar penuh (tap di mana saja untuk bertasbih)',
      'Memperbesar dimensi ketiga toples kaca transparan dan butiran manik 3D secara signifikan agar mendominasi layar secara proporsional seperti referensi',
      'Menempatkan label dan progres Subhanallah, Alhamdulillah, dan Allahu Akbar secara horizontal sejajar tepat di bawah masing-masing toples',
      'Menampilkan kontrol Mulai Lagi secara ringkas hanya saat seluruh 99 dzikir selesai dengan tetap menjaga seluruh manik tersimpan rapi di dalam ketiga toples'
    ]
  },
  {
    version: '3.49',
    date: '14 November 2026',
    title: 'Pengalaman Tasbih Interaktif 3D dengan Untaian Manik & 3 Toples Kaca',
    category: 'Pembaruan',
    changes: [
      'Redesign total fitur Tasbih Digital menjadi pengalaman visual 3D interaktif dengan untaian manik tasbih bulat berkilau mutiara dan tiga toples kaca transparan (Subhanallah 33x, Alhamdulillah 33x, Allahu Akbar 33x)',
      'Animasi fisik pergerakan manik yang terlepas dari untaian, meluncur masuk ke mulut toples aktif, jatuh secara natural, dan tersusun rapat dari bawah ke atas secara real-time',
      'Adaptasi warna penuh mengikuti tema Blue (#3484F7 / #65B5FF) dan Pink (#F14379 / #FF91B5) Ruang Dzikir pada Light Mode maupun Dark Mode dengan variasi gradasi khas di tiap tahapan dzikir',
      'Transisi tahapan otomatis Subhanallah → Alhamdulillah → Allahu Akbar beserta penyimpanan progres sesi otomatis dan tombol Mulai Rangkaian Baru saat semua 99 dzikir selesai'
    ]
  },
  {
    version: '3.48',
    date: '6 November 2026',
    title: 'Optimasi Cache-Control Vercel & PWA Instant Auto-Refresh',
    category: 'Perbaikan',
    changes: [
      'Menambahkan header Cache-Control (no-cache, no-store, must-revalidate) pada vercel.json untuk sw.js, index.html, dan version.json agar deploy Vercel langsung terbaca tanpa tertahan cache CDN',
      'Mengaktifkan auto-reload otomatis pada browser/PWA begitu Service Worker baru terdeteksi dan terinstal (controllerchange & SKIP_WAITING)',
      'Pemeriksaan pembaruan otomatis saat aplikasi dibuka kembali (visibilitychange) agar pengguna selalu mendapatkan versi kode terbaru'
    ]
  },
  {
    version: '3.47',
    date: '6 November 2026',
    title: 'Animasi Timeline Jadwal Sholat Real-Time & Pembersihan Navigasi Manual',
    category: 'Pembaruan',
    changes: [
      'Menghapus tombol panah navigasi manual dan ikon tetesan air agar widget sholat sepenuhnya otomatis menampilkan sholat berikutnya',
      'Animasi kurva sholat real-time: Garis biru elektrik dan bayangan gradien bergerak dinamis menyusuri lintasan kurva SVG sesuai detik waktu nyata',
      'Penanda waktu sholat berikutnya dilengkapi pendaran halus (gentle opacity pulse) dan titik sorot cahaya yang bergerak menyusuri kurva',
      'Transisi otomatis yang mulus antar waktu sholat (Subuh, Dzuhur, Ashar, Maghrib, Isya) dan pergantian menuju Subuh hari berikutnya'
    ]
  },
  {
    version: '3.46',
    date: '6 November 2026',
    title: 'Penyelarasan Visual Widget Sholat Dark Navy & Kurva Timeline Prominen',
    category: 'Pembaruan',
    changes: [
      'Penyelarasan palet warna Dark Navy (#111B2D, #263B5A, #3484F7, #8C9BB5, #F5F7FF) sehingga widget menyatu secara natural dan elegan dengan kartu dashboard Ruang Dzikir',
      'Memperluas visualisasi kurva timeline sholat SVG agar lebih prominen, proporsional, dan sangat mudah dibaca di layar ponsel tanpa kesan padat',
      'Menyempurnakan kontrol navigasi antar sholat fardhu dengan tombol ringkas dan ambient glow halus hanya pada penanda sholat aktif',
      'Penyelarasan padding horizontal (px-6) agar presisi sejajar dengan kartu-kartu Beranda lainnya'
    ]
  },
  {
    version: '3.45',
    date: '6 November 2026',
    title: 'Redesign Modern Widget Jadwal Sholat Minimalis & Penghapusan Telegram Bot',
    category: 'Pembaruan',
    changes: [
      'Redesign total widget jadwal sholat di Beranda dengan desain horizontal kompak berlatar gelap (#000000) terinspirasi dashboard modern',
      'Visualisasi kurva timeline dinamis dengan kurva busur SVG presisi, gradien biru (#168BFF), penanda titik aktif putih yang menonjol, dan navigasi 5 waktu sholat',
      'Informasi sholat berikutnya dengan hitung mundur waktu nyata (real-time countdown), indikator progress bar horizontal, tanggal & jam dinamis, serta navigasi tombol panah kiri-kanan',
      'Penghapusan menyeluruh fitur, rute API, dan modul Telegram Bot untuk menjaga performa aplikasi tetap ringan dan bersih'
    ]
  },
  {
    version: '3.44',
    date: '27 Oktober 2026',
    title: 'Aktivasi Penuh Bot Telegram Langsung & Integrasi Token Resmi',
    category: 'Fitur Baru',
    changes: [
      'Menghubungkan token resmi @RuangDzikir_Bot secara langsung di aplikasi tanpa perlu deploy atau konfigurasi manual di Vercel',
      'Penyempurnaan pengiriman pesan uji instan via mode HTML ke akun Telegram kamu (@Aldiilham / ID: 1318636263)',
      'Sinkronisasi 5 jadwal sholat dan pengingat dzikir harian otomatis langsung aktif tanpa kerja dua kali'
    ]
  },
  {
    version: '3.43',
    date: '27 Oktober 2026',
    title: 'Penyederhanaan Setup Bot Telegram & Perbaikan Truncation Judul',
    category: 'Perbaikan',
    changes: [
      'Menghilangkan keharusan konfigurasi manual di Vercel: Pengguna cukup mengirimkan bot token ke chat tanpa perlu buka Vercel atau kerja dua kali',
      'Memperbaiki pemotongan teks "Telegram Terhubu..." pada kartu koneksi mobile sehingga selalu tampil utuh dan proporsional',
      'Penyelarasan pesan error dan modal panduan token bot yang lebih ringkas dan solutif'
    ]
  },
  {
    version: '3.42',
    date: '27 Oktober 2026',
    title: 'Redesign Menyeluruh Pengaturan Telegram Bot (Mobile-Native & Ramping)',
    category: 'Pembaruan',
    changes: [
      'Redesign header Telegram Bot dari nol: Header seamless rata kiri dengan chevron minimalis dan deskripsi proporsional tanpa kartu/lingkaran kaku',
      'Area koneksi Telegram lebih ringkas & elegan dengan tata letak ikon, status, dan tombol aksi yang seimbang tanpa tabrakan teks',
      'Accordion Waktu Sholat modern: Menghilangkan teks bertumpuk, tombol chevron ringkas "5 Waktu", dan tata letak jadwal subuh-isya yang rapi',
      'Penyelarasan seluruh 8 kategori pengingat ibadah dengan visual konsisten, switch mudah disentuh, dan scroll alami yang bebas hambatan'
    ]
  },
  {
    version: '3.41',
    date: '27 Oktober 2026',
    title: 'Perbaikan Validasi Autosave Catatan Pribadi (Bebas Judul/Isi Mandiri)',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki validasi penyimpanan catatan agar pengguna dapat menyimpan catatan meski hanya berupa judul saja atau isi saja tanpa memicu error',
      'Mengatasi error "Isi catatan wajib diisi" pada autosave ketika pengguna baru mulai mengetik judul',
      'Peningkatan ketahanan pencarian catatan pribadi terhadap konten kosong'
    ]
  },
  {
    version: '3.40',
    date: '27 Oktober 2026',
    title: 'Redesign Total Editor Catatan Pribadi (Seamless Apple Notes Canvas)',
    category: 'Pembaruan',
    changes: [
      'Menghilangkan total latar kotak & border pada input judul dan isi catatan (kanvas seamless menyatu dengan latar tema aktif)',
      'Header minimalis 56-64px dengan navigasi chevron kiri bertuliskan "Pribadi"',
      'Tombol Favorit dan Salin menggunakan frameless ghost button yang bersih dan elegan',
      'Tombol "Selesai" sebagai satu-satunya aksi primer berdesain rounded pill',
      'Tipografi judul 30-32px semibold dengan placeholder "Judul" dan baris tanggal/status sekunder 12-13px tanpa garis pembatas kaku',
      'Textarea auto-resizing 17-18px dengan line-height 1.65 yang mengisi ruang dan responsif terhadap sentuhan di seluruh kanvas'
    ]
  },
  {
    version: '3.39',
    date: '26 Oktober 2026',
    title: 'Redesain Menyeluruh Editor Catatan Pribadi & Komposisi Ergonomis Telegram Bot',
    category: 'Pembaruan',
    changes: [
      'Redesain Halaman Pribadi (Editor Catatan): Menghilangkan border input kaku, teks menyatu mulus dengan latar belakang tema aktif, dan textarea auto-expand tanpa double-scroll yang mengganggu',
      'Toolbar Atas Presisi: Tombol kembali di kiri, tombol Favorit & Salin dengan target sentuh konsisten (36x36px), status penyimpanan halus di tengah, dan tombol "Selesai" berbentuk pill di kanan',
      'Proteksi Keyboard Virtual: Penambahan padding bawah aman 140px + env(safe-area-inset-bottom) agar teks yang sedang diketik di smartphone tidak tertutup keyboard',
      'Header Telegram Bot Ramping: Header satu baris proporsional dengan tombol kembali, judul & subjudul rapi, serta indikator penyimpanan otomatis yang tidak membungkus teks',
      'Hero Card Telegram Seimbang: Kartu status koneksi kompak dengan ikon gradien Telegram, badge Aktif/Nonaktif rapi, tombol Uji Pesan, dan tombol putuskan koneksi yang ergonomis',
      'Accordion Waktu Sholat Bebas Wrap: Memisahkan baris jadwal lokasi dengan tombol accordion "5 Waktu Sholat" / "Tutup Pilihan" yang bersih dan tidak pernah terpotong atau wrap sempit di mobile',
      'Kartu Kategori & Target Sentuh 44px: Komposisi kartu pengingat seragam dengan teks rata kiri, sakelar iOS rata kanan, dan touch hitbox minimal 44x44px',
      'Scroll Vertikal Alami: Memastikan seluruh halaman dapat di-scroll lancar hingga kategori terbawah tanpa scroll lock atau pemotongan konten',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.39',
      'Sinkronisasi Versi Single Source of Truth ke v3.39'
    ]
  },
  {
    version: '3.38',
    date: '26 Oktober 2026',
    title: 'Redesain Editor Catatan Apple Notes & Panduan Interaktif Setup Vercel Telegram Bot',
    category: 'Pembaruan',
    changes: [
      'Redesain Halaman Pribadi (Editor Catatan): Tampilan menulis bersih, lapang, dan seamless ala Apple Notes. Menghilangkan bingkai kotak masukan judul dan textarea sehingga menyatu sempurna dengan latar belakang aplikasi baik pada Light Mode maupun Night Mode',
      'Toolbar Atas Minimalis & Presisi: Mengoptimalkan proporsi tombol navigasi dengan tombol kembali di kiri, tombol Favorit dan Salin berukuran ikon konsisten (36x36px), serta tombol "Selesai" berbentuk pill aksen utama di sebelah kanan',
      'Tipografi & Metadata Harmonis: Hierarki judul tebal yang elegan, strip metadata status penyimpanan, jumlah kata, dan karakter yang informatif tanpa mengganggu fokus menulis',
      'Area Menulis Lapang & Responsif: Textarea fleksibel dengan tinggi penuh yang nyaman untuk menulis kutipan, ayat, maupun renungan panjang di perangkat mobile',
      'Peningkatan UI/UX Telegram Bot: Kartu status koneksi yang seimbang, jadwal sholat 5 waktu yang rapi dengan sakelar berukuran sentuh nyaman (min 44px), serta scroll alami tanpa hambatan',
      'Panduan Interaktif Setup Bot di Vercel: Menyediakan modal panduan langkah demi langkah 1 menit untuk konfigurasi TELEGRAM_BOT_TOKEN dan VITE_TELEGRAM_BOT_TOKEN di dashboard Vercel',
      'Penyempurnaan Uji Pesan: Memberikan umpan balik yang jelas, ramah, dan solutif bahwa ID Telegram pengguna telah tersimpan aman di sistem',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.38',
      'Sinkronisasi Versi Single Source of Truth ke v3.38'
    ]
  },
  {
    version: '3.37',
    date: '26 Oktober 2026',
    title: 'Redesain UI/UX Telegram Bot & Penanganan Kompatibilitas Vercel',
    category: 'Pembaruan',
    changes: [
      'Redesain UI/UX Telegram Bot Menyeluruh: Tampilan serasi, modern, dan menenangkan khas Ruang Dzikir di Dark Mode maupun Light Mode dengan kartu glassmorphism, gradien resmi Telegram, dan tipografi rapi',
      'Penyempurnaan Header & Indikator Status: Header bersih dengan tombol kembali rounded-2xl dan badge status penyimpanan otomatis yang ramping dalam satu baris',
      'Hero Card Status Koneksi Terpadu: Kartu koneksi bot interaktif dengan lencana verifikasi, username Telegram pengguna, tombol uji notifikasi, dan tombol putuskan yang elegan',
      'Pilihan Jadwal Sholat Fleksibel: Menampilkan ringkasan waktu sholat Jakarta dinamis serta grid 5 waktu sholat yang ringkas dan nyaman diatur tanpa tampilan berantakan',
      'Penyelesaian Bug Vercel Deployment ("The string did not match the expected pattern"): Menambahkan validasi Content-Type sebelum parsing JSON dan mengintegrasikan sinkronisasi Firestore otomatis di sisi klien sehingga penautan username Telegram (misal @Aldiilham) langsung berhasil dan tersimpan permanen di Vercel maupun server mandiri',
      'Modal Penautan Dua Metode: Pilihan 1-Klik Cepat (Deep Link Bot) dan Input Manual Username/Chat ID dengan umpan balik pesan sukses yang ramah',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.37',
      'Sinkronisasi Versi Single Source of Truth ke v3.37'
    ]
  },
  {
    version: '3.36',
    date: '26 Oktober 2026',
    title: 'Penyelarasan Username Bot Telegram & Konfigurasi Token Environment',
    category: 'Pembaruan',
    changes: [
      'Penyelarasan Username Bot Telegram: Memperbarui default username bot menjadi @RuangDzikir_Bot di seluruh backend dan tautan pairing deep link',
      'Pemuatan Otomatis Dotenv Server: Menambahkan import dotenv/config pada server.ts untuk memastikan TELEGRAM_BOT_TOKEN dari environment dimuat dengan benar',
      'Pesan Panduan Token Informatif: Memperjelas pesan error dan panduan konfigurasi token dari @BotFather',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.36',
      'Sinkronisasi Versi Single Source of Truth ke v3.36'
    ]
  },
  {
    version: '3.35',
    date: '26 Oktober 2026',
    title: 'Perbaikan Scrolling Halaman Pengaturan Telegram Bot',
    category: 'Perbaikan',
    changes: [
      'Perbaikan Bug Scrolling Telegram Bot: Menghapus pembatasan overflow-hidden pada parent container sehingga seluruh daftar kartu pengaturan Telegram Bot dapat digulir secara vertikal dengan lancar',
      'Optimasi Navigasi & Header Lengket (Sticky Header): Header atas yang memuat tombol kembali dan status auto-save kini menempel nyaman di bagian atas saat halaman digulir',
      'Responsivitas Viewport & Safe Area: Memperbarui padding bawah dengan kalkulasi safe-area-inset-bottom agar seluruh kartu termasuk bagian paling bawah (Tips & Bantuan) dapat dijangkau sempurna di layar ponsel pendek maupun tinggi',
      'Dukungan Multi-Input Alami: Gestur sentuh Android/iOS, mouse wheel desktop, serta trackpad bekerja responsif tanpa kendala nested scroll',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.35',
      'Sinkronisasi Versi Single Source of Truth ke v3.35'
    ]
  },
  {
    version: '3.34',
    date: '22 Oktober 2026',
    title: 'Pembaruan Fitur Pribadi & Pengalaman Editor Catatan Mandiri',
    category: 'Fitur Baru',
    changes: [
      'Pembaruan Identitas & Penamaan: Mengubah seluruh label antarmuka menjadi "Pribadi" dengan deskripsi "Catatan dan kutipan untuk dirimu sendiri"',
      'Desain Kartu Minimalis Seragam: Menghilangkan kartu warna-warni dan menerapkan gaya kartu tenang, elegan, dan konsisten sesuai identitas visual Ruang Dzikir',
      'Editor Catatan Mandiri Full-Page (Tanpa Popup/Modal): Membuka dan membuat catatan langsung di halaman penuh mandiri bergaya Apple Notes tanpa overlay atau dialog',
      'Penulisan Bebas Distraksi: Area teks luas yang memanfaatkan layar secara maksimal, ramah keyboard perangkat bergerak tanpa tombol aksi melayang yang mengganggu',
      'Sistem Autosave Cerdas: Menyimpan catatan secara otomatis saat jeda mengetik serta saat menekan tombol kembali atau selesai',
      'Navigasi Kembali Aman: Integrasi history browser dan Android back button yang mulus tanpa kehilangan data yang sedang ditulis',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.34',
      'Sinkronisasi Versi Single Source of Truth ke v3.34'
    ]
  },
  {
    version: '3.33',
    date: '06 Oktober 2026',
    title: 'Fitur Baru Telegram Bot: Pengingat Ibadah Otomatis & Kategori Sakelar Terpadu',
    category: 'Fitur Baru',
    changes: [
      'Menu Khusus Telegram Bot di Profil: Menambahkan pintu masuk menu Telegram Bot di halaman profil dengan indikator status koneksi (Terhubung / Belum terhubung)',
      'Halaman Pengaturan Telegram Bot Terdedikasi: Halaman pengaturan baru yang rapi, tenang, dan bersih untuk mengatur kategori pengingat ibadah otomatis',
      'Kategori Pengingat Sholat Fleksibel: Sakelar master pengingat sholat lengkap dengan pengaturan individual per waktu sholat fardhu (Subuh, Dzuhur, Ashar, Maghrib, Isya) berbasis jadwal lokasi dinamis pengguna',
      'Kategori Dzikir & Amalan Harian Lengkap: Sakelar independen untuk Dzikir Pagi (setelah Subuh atau custom), Dzikir Petang, Dzikir Malam, Sebelum Tidur, Ayat & Doa Harian, Pengingat Hari Jumat, dan Puasa Sunnah',
      'Penautan Akun Aman (Deep Link & Token): Mendukung pembukaan bot langsung via deep link Telegram serta opsi penautan instan Chat ID / Username tanpa membagikan token rahasia',
      'Uji Pengiriman Notifikasi Real: Tombol pengujian pesan langsung ke Telegram pengguna untuk memastikan bot terhubung dan bekerja dengan baik',
      'Background Scheduler Server-Authoritative: Penjadwal latar belakang di server yang berjalan terus meskipun aplikasi ditutup, dengan proteksi anti-duplikasi pengiriman',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.33',
      'Sinkronisasi Versi Single Source of Truth ke v3.33'
    ]
  },
  {
    version: '3.32',
    date: '06 Oktober 2026',
    title: 'Fitur Baru Ruang Pribadi & Penghapusan Menyeluruh Fitur Feed',
    category: 'Fitur Baru',
    changes: [
      'Fitur Baru Ruang Pribadi: Hadir sebagai ruang pribadi untuk menyimpan kutipan, quote TikTok, renungan, pengingat diri, dan catatan harian tanpa interaksi sosial publik',
      'Desain Terinspirasi Apple Notes: Antarmuka bersih, tenang, dan elegan dengan grid 2 kolom responsif pada ponsel dan adaptif di layar yang lebih besar',
      'Pilihan Warna Pastel Lembut: 4 palet warna catatan yang menenangkan mata (Kuning Krem, Hijau Sage, Biru Lavender, dan Pink Muda)',
      'Manajemen Catatan Komprehensif: Mendukung pembuatan catatan cepat (judul opsional, isi wajib tervalidasi), mode baca teks panjang dengan preserving format newline & Unicode, serta mode edit instan',
      'Sistem Soft Delete & Tong Sampah: Fitur penghapusan aman dengan tab Sampah, perlindungan konfirmasi modal, opsi pulihkan catatan, dan opsi pengosongan tong sampah permanen',
      'Pencarian Real-Time & Tab Favorit: Pencarian instan berdasarkan judul dan isi catatan serta penandaan favorit (bintang) yang terorganisir',
      'Sinkronisasi Cloud & Offline-First: Penyimpanan ganda lokal yang cepat dan tersinkronisasi aman ke Firestore',
      'Penghapusan Menyeluruh Fitur Feed: Menghapus total seluruh halaman feed lama, komponen sosial, feedService, generator poster, serta rules database terkait',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.32 untuk memuat versi terbaru',
      'Sinkronisasi Versi Single Source of Truth ke v3.32'
    ]
  },
  {
    version: '3.31',
    date: '06 Oktober 2026',
    title: 'Perbaikan Layar Profil Blank: Deklarasi State Status Pesan & Pembersihan Handler SW',
    category: 'Perbaikan',
    changes: [
      'Perbaikan Layar Blank pada Tab Profil: Menambahkan deklarasi state statusMessage dan setStatusMessage yang sebelumnya tidak terdefinisi pada ProfilView sehingga tidak lagi memicu ReferenceError saat membuka halaman profil',
      'Pembersihan Total Handler Notifikasi Service Worker: Menghapus listener push, scheduled notification, dan notificationclick dari public/sw.js sesuai instruksi cleanup menyeluruh',
      'Pembaruan PWA Cache: Memperbarui nama cache Service Worker ke ruang-dzikir-cache-v3.31 untuk membersihkan cache usang di sisi browser klien',
      'Sinkronisasi Versi Single Source of Truth ke v3.31'
    ]
  },
  {
    version: '3.30',
    date: '06 Oktober 2026',
    title: 'Revisi Fitur Feed: Text-Based Timeline Sederhana (Threads/X Style)',
    category: 'Pembaruan',
    changes: [
      'Konsep Feed Berbasis Teks: Mengubah Feed menjadi timeline sederhana dan tenang terinspirasi dari Threads/X, menghapus format card poster gambar besar 1080×1350',
      'Struktur Postingan Minimalis: Format rapi terdiri dari Nama Akun (Ruang Dzikir), Timestamp relatif (contoh: 2 jam lalu, Kemarin), Isi Kutipan Islami yang nyaman dibaca, serta tombol Like di bagian bawah',
      'Interaksi Single-Action Like: Mendukung Like & Batal Suka langsung melalui ikon hati dengan angka counter like, animasi bounce halus saat tap, dan feedback haptic/audio lembut',
      'Pemisah Timeline Halus: Pemisahan antar postingan menggunakan divider tipis tanpa shadow card tebal, menciptakan pengalaman membaca linimasa yang ringan dan fokus',
      'Pembersihan Elemen Kompleks: Menghilangkan tombol bagikan poster JPG, bookmark/save, komentar modal, dan galeri card untuk kenyamanan membaca',
      'Pemuatan Berkelanjutan Berperforma Tinggi: Tetap didukung IntersectionObserver progresif untuk scrolling cepat dan hemat memori pada seluruh pustaka kutipan',
      'Sinkronisasi Versi Single Source of Truth ke v3.30 dengan pembaruan cache Service Worker PWA v3.30'
    ]
  },
  {
    version: '3.29',
    date: '26 Agustus 2026',
    title: 'Redesign Total Latar Belakang Header: Soft Atmospheric Sky & Diffuse Bloom',
    category: 'Pembaruan',
    changes: [
      'Pembersihan Total Lapisan Awan SVG Gelap: Menghapus seluruh SVG cloud bertumpuk dan grafis gelap sebelumnya agar tampilan kembali bersih, cerah, dan tenang tanpa kesan redup',
      'Desain Murni Soft Atmospheric Sky: Menggunakan gradien halus berbasis CSS murni yang memancarkan nuansa langit lapang dan sejuk di belakang header',
      'Soft Theme Bloom Difus di Kanan Atas: Menghadirkan pendaran cahaya lembut yang memudar natural tanpa outline, tanpa icon, dan tanpa garis tajam',
      'Atmospheric Haze Alami & Sangat Halus: Lapisan kabut lembut yang selalu lebih terang atau menyatu dengan latar belakang terang utama, menjaga hierarki teks sapaan dan doa tetap tajam serta mudah dibaca',
      'Performa Maksimal & Nol Reflow: Eliminasi animasi SVG berat dan filter berulang, memastikan stabilitas 60 FPS pada semua perangkat iOS dan Android',
      'Sinkronisasi Versi Single Source of Truth ke v3.29 dengan pembaruan cache Service Worker PWA v3.29'
    ]
  },
  {
    version: '3.28',
    date: '25 Agustus 2026',
    title: 'Virtualisasi Feed Berperforma Tinggi & Penyempurnaan Area Langit Atmosferik',
    category: 'Pembaruan',
    changes: [
      'Virtualisasi Feed Berbasis IntersectionObserver: Implementasi progressive pagination dan observer sentinel cerdas yang memuat kumpulan kutipan riwayat secara bertahap saat digulir, mencegah DOM bloat dan lag main thread pada 100+ koleksi kutipan',
      'Optimasi GPU Hardware-Accelerated: Penerapan CSS content-visibility: auto dan contain: layout style paint pada setiap kartu Feed untuk memastikan scrolling 60 FPS stabil di segala perangkat mobile',
      'Redesign Total Area Langit Beranda: Penghapusan total icon matahari/cuaca literal, digantikan oleh Soft Light Bloom difus dan Realistic Atmospheric Cloud Layer penuh (100vw) multi-layer yang menyatu natural di latar belakang',
      'Efek Cahaya Tematik Dinamis: Pencahayaan lembut sudut kanan atas dengan transisi bernapas halus (14s) yang mengikuti skema tema aktif (Blue, Pink, dan Dark mode)',
      'Paginasi Otomatis Tab Tersimpan: Pengelolaan render kartu tersimpan dengan batasan dinamis dan lazy-rendering bertahap',
      'Sinkronisasi Versi Single Source of Truth ke v3.28 dengan pembaruan cache Service Worker PWA v3.28'
    ]
  },
  {
    version: '3.27',
    date: '25 Agustus 2026',
    title: 'Redesign Visual Area Langit: Soft Light Bloom & Realistic Atmospheric Clouds',
    category: 'Pembaruan',
    changes: [
      'Penghapusan Total Icon Cuaca Matahari Literal: Menghilangkan icon sun/weather literal di pojok kanan atas untuk menghindari kesan aplikasi cuaca',
      'Efek Soft Light Bloom Dinamis: Menghadirkan pencahayaan alami difus di pojok kanan atas yang bergradasi lembut dan bernafas perlahan mengikuti token tema aktif (Blue, Pink, Dark mode)',
      'Lapisan Awan Realistis Penuh (Full Width 100vw): Mengimplementasikan siluet awan atmosfer horizontal multi-layer dengan opasitas 10-20% yang membentang dari ujung kiri ke kanan layar',
      'Edge Blending Gradual: Gradien masker lembut pada tepi kiri dan kanan untuk memastikan awan menyatu mulus tanpa garis potongan tajam',
      'Ultra-Slow Atmospheric Drift: Pergerakan awan horizontal yang sangat lambat (68s) dengan akselerasi GPU murni, zero layout reflow, dan pointer-events none agar tidak membebani performa',
      'Dukungan Penuh Prefers-Reduced-Motion: Penonaktifan animasi otomatis bagi pengguna dengan preferensi gerakan minimal',
      'Sinkronisasi versi Single Source of Truth ke v3.27 dengan pembaruan cache Service Worker PWA v3.27'
    ]
  },
  {
    version: '3.26',
    date: '25 Agustus 2026',
    title: 'Animasi Countdown Sholat: Odometer Number Ticker & Light Motion Blur',
    category: 'Pembaruan',
    changes: [
      'Odometer Rolling Number Ticker: Mengubah animasi countdown timer sholat menjadi mekanisme rolling vertical slide per-digit individual (angka lama bergeser ke atas dan angka baru masuk dari bawah)',
      'Subtle Motion Blur GPU-Accelerated: Menambahkan efek motion blur sangat ringan (0.75px) secara selektif hanya selama digit aktif bertransisi (300ms) dengan easing responsif cubic-bezier',
      'Isolasi Digit & Kolon Statis: Tanda titik dua (:) tetap diam statis, dan hanya digit yang mengalami perubahan nilai yang melakukan animasi rolling secara independen',
      'Komponen Terisolasi & Efisiensi 60 FPS: Mengenkapsulasi PrayerCountdown ke dalam modul memoized murni dengan properti CSS contain: layout paint untuk mencegah layout reflow dan re-render berlebih pada halaman Beranda',
      'Dukungan Prefers-Reduced-Motion & Sinkronisasi Background: Transisi otomatis menjadi fade lembut saat prefers-reduced-motion aktif, serta kalkulasi waktu presisi matematis saat tab kembali dari background',
      'Sinkronisasi versi Single Source of Truth ke v3.26 dengan pembaruan cache Service Worker PWA v3.26'
    ]
  },
  {
    version: '3.25',
    date: '25 Agustus 2026',
    title: 'Animasi Halus Double Tap Like: Heart Terbang & Bounce Action Bar',
    category: 'Pembaruan',
    changes: [
      'Penyempurnaan Sequence Animasi Double Tap Like: Heart besar di tengah poster bergerak/terbang dengan kurva transform dan scale menurun menuju posisi aktual tombol Like kecil di action bar',
      'Efek Bounce Tombol Like: Tombol Like kecil pada action bar melakukan animasi bounce elastis (scale 1 → 1.25 → 0.92 → 1.08 → 1) seketika heart terbang menyatu ke tombol',
      'Perhitungan Trajektori DOM Dinamis: Perpindahan dihitung secara relatif antara posisi DOM poster dan tombol Like, responsif di segala ukuran layar, orientasi, dan kondisi scroll',
      'Proteksi Idempotensi Like: Jika postingan sudah dalam status Liked, double tap tidak akan memicu Like ulang, animasi terbang, maupun efek suara',
      'Dukungan Prefers-Reduced-Motion: Transisi disederhanakan menjadi burst fade in-place yang nyaman bagi pengguna dengan preferensi aksesibilitas gerakan minimal',
      'Performa 60 FPS GPU-Accelerated: Menggunakan transform dan opacity hardware-accelerated tanpa layout reflow, serta pembersihan DOM instan setelah animasi selesai',
      'Sinkronisasi versi Single Source of Truth ke v3.25 dengan pembaruan cache Service Worker PWA v3.25'
    ]
  },
  {
    version: '3.24',
    date: '25 Agustus 2026',
    title: 'Audit Total Performance & Harmonisasi Color System Tema Aplikasi',
    category: 'Pembaruan',
    changes: [
      'Peningkatan Performance Drastis: In-memory LRU caching pada generator canvas poster Feed sehingga scrolling dan rendering riwayat tidak lagi membebani CPU/main thread',
      'Optimasi Heartbeat Presence: Frekuensi heartbeat diperlebar ke 2.5 menit dengan event throttling yang cerdas, mencegah Firestore write berlebihan',
      'Isolasi Re-render Beranda: Indikator pengguna aktif dienkapsulasi dalam komponen memoized terisolasi `ActiveUsersBadge` sehingga update pengguna tidak memicu re-render seluruh halaman Beranda',
      'Harmonisasi UI Color System: Seluruh kartu post, header, tombol tab, form komentar, dan ikon di tab Feed kini selaras secara visual dengan tema aktif aplikasi (Blue Light, Pink Light, Dark Mode, dan Auto)',
      'Optimasi Re-render Komponen Feed: Memoization penuh pada `FeedPost` dan transisi UI yang ringan untuk menjamin interaksi 60 FPS pada perangkat seluler',
      'Sinkronisasi versi Single Source of Truth ke v3.24 dengan pembaruan cache Service Worker PWA v3.24'
    ]
  },
  {
    version: '3.23',
    date: '25 Agustus 2026',
    title: 'Interaksi Double Tap to Like pada Feed & Pengaturan Efek Suara',
    category: 'Pembaruan',
    changes: [
      'Fitur Double Tap to Like pada poster Feed: Ketuk dua kali pada area poster kutipan untuk memberikan Like secara instan',
      'Animasi Heart Overlay halus: Ikon hati besar muncul di tengah poster dengan efek scaling dan fade-out (scale 0.5 → 1.15 → 1 → opacity 0) tanpa mengganggu posisi atau layout poster',
      'Efek Suara Pop/Bubble lokal: Synthesizer Web Audio API lembut (100–130ms, volume 22%) dan haptic feedback ringan saat double tap like',
      'Pengaturan Efek Suara di Profil: Opsi toggle ON / OFF sederhana untuk mengaktifkan atau mematikan efek suara interaksi aplikasi (default ON)',
      'Konsistensi teks indikator pengguna aktif realtime di Beranda menjadi "X Pengguna Aktif"',
      'Sinkronisasi versi Single Source of Truth ke v3.23 dengan pembaruan cache Service Worker PWA v3.23'
    ]
  },
  {
    version: '3.22',
    date: '25 Agustus 2026',
    title: 'Penyesuaian Posisi Vertikal Floating Bottom Navigation Bar',
    category: 'Perbaikan',
    changes: [
      'Menurunkan posisi vertikal floating bottom navigation bar ke `bottom: calc(env(safe-area-inset-bottom, 0px) + 6px)`',
      'Mengurangi jarak berlebih di bagian bawah layar iPhone/Android sehingga bar tetap mengapung (floating) secara elegan dan alami dengan ruang bernapas yang proporsional di atas safe area/home indicator',
      'Menjaga seluruh dimensi, border-radius, icon, label, dan efek blur glass navigation tanpa mengubah layout internal',
      'Sinkronisasi versi Single Source of Truth ke v3.22 dengan pembaruan cache Service Worker PWA v3.22'
    ]
  },
  {
    version: '3.21',
    date: '25 Agustus 2026',
    title: 'Penyempurnaan Arsitektur Feed: Single Reusable FeedPost & Auto User Identity',
    category: 'Pembaruan',
    changes: [
      'Penyatuan arsitektur UI Feed: Semua post (Kata Hari Ini, Riwayat Hari Lalu, dan Tersimpan) menggunakan komponen terpadu FeedPost yang sama dan konsisten',
      'Penghapusan seluruh desain katalog/arsip/database pada Riwayat Hari Lalu: Tidak ada lagi thumbnail #1/#2/#3, icon kalender besar, share card terpisah, atau tombol "Buka 100 Kutipan"',
      'Riwayat Hari Lalu mengalir langsung secara vertikal di bawah postingan hari ini sebagai continuous social stream dengan scroll mulus',
      'Pembersihan header Feed: Menghapus seluruh efek icon SVG blink-blink/sparkle yang berkedip pada judul "Kata Hari Ini", menghasilkan tampilan yang tenang dan elegan',
      'Sistem komentar otomatis menggunakan displayName profil akun yang sudah tersimpan (tanpa meminta ketik nama manual, tanpa mode anonim/tamu acak, Zero-PII)',
      'Penghapusan dot hijau pada indikator jumlah pengguna aktif realtime di Beranda',
      'Sinkronisasi versi Single Source of Truth ke v3.21 dengan pembaruan cache Service Worker PWA v3.21'
    ]
  },
  {
    version: '3.20',
    date: '25 Agustus 2026',
    title: 'Redesain Feed Tab Ala Social Media Modern & Sistem Komentar Reflektif',
    category: 'Fitur Baru',
    changes: [
      'Penyederhanaan tab navigasi atas Feed menjadi 2 pilihan bersih: "Kata Hari Ini | Tersimpan" (Riwayat Hari Lalu dipindahkan ke section bawah)',
      'Transformasi post harian menjadi kartu social feed modern: Header Avatar Ruang Dzikir + Timestamp relatif, Poster Quote 1080×1350 px, Action Bar (Like, Comment, Share, Save), Like Count, Caption refleksi ringkas dengan opsi "Lihat selengkapnya", dan pratinjau komentar',
      'Fitur Komentar Reflektif Komunitas: User dapat melihat, menambahkan, dan menghapus komentar miliknya dengan display name aman tanpa membocorkan email/PII (Admin dapat memoderasi komentar)',
      'Section Riwayat Hari Lalu di bagian bawah feed dengan kartu thumbnail compact dan tombol "Buka Seluruh Riwayat 100 Kutipan"',
      'Tab Tersimpan yang ringkas dan mudah dijelajahi dengan empty state islami yang menenangkan',
      'Mempertahankan generator poster JPG 1080×1350 px, 5 template visual biru & pink, serta pesan share reflektif WhatsApp',
      'Sinkronisasi versi Single Source of Truth ke v3.20 dengan pembaruan cache Service Worker PWA v3.20'
    ]
  },
  {
    version: '3.19',
    date: '25 Agustus 2026',
    title: '5 Template Poster Berwarna Pink & Biru Elegan + Pesan Reflektif WhatsApp',
    category: 'Pembaruan',
    changes: [
      'Pembaruan sistem 5 template visual poster JPG (1080×1350 px): Midnight Blue, Rose Night (Pink Glow), Soft Rose (Dusty Pink Editorial), Blue Glow, dan Blush Calm (Warm Cream & Rose)',
      'Penambahan variasi palet warna pink yang lembut, teduh, islami, dan modern tanpa kesan mencolok atau neon',
      'Integrasi pesan WhatsApp dinamis & reflektif yang kontekstual dan relevan dengan makna quote harian tanpa emoji berlebihan atau hashtag',
      'Penyertaan call-to-action (CTA) ramah dan tautan resmi Ruang Dzikir saat membagikan poster',
      'Dukungan input teks refleksi / pesan share khusus (Share Message) pada panel Admin Edit Quote dan library 100 quote',
      'Penyediaan opsi salin teks pesan WhatsApp dan unduh instan ke galeri untuk kemudahan berbagi',
      'Sinkronisasi versi Single Source of Truth ke v3.19 dengan pembaruan cache Service Worker PWA v3.19'
    ]
  },
  {
    version: '3.18',
    date: '25 Agustus 2026',
    title: 'Penyempurnaan Posisi Floating Bottom Navigation Bar (Safe-Area Spacing)',
    category: 'Perbaikan',
    changes: [
      'Penyempurnaan posisi vertikal floating bottom navigation bar agar benar-benar melayang (floating) di atas konten dengan jarak visual proporsional (Safe Area + 18px)',
      'Optimasi kompatibilitas safe-area untuk iPhone dengan Home Indicator & Dynamic Island serta Android dengan Navigation Gestures/Buttons',
      'Memastikan floating bar tidak menempel ke edge bawah layar sekaligus tetap ergonomis dan mudah dijangkau ibu jari',
      'Penyesuaian padding bawah pada seluruh kontainer tampilan utama agar konten tidak tertutup navigation bar saat di-scroll',
      'Mempertahankan seluruh desain visual: frosted glass blur, rounded pill shape, border tipis, bayangan halus, animasi hide/show saat scroll, dan struktur menu',
      'Sinkronisasi versi Single Source of Truth ke v3.18 dengan pembaruan cache Service Worker PWA v3.18'
    ]
  },
  {
    version: '3.17',
    date: '25 Agustus 2026',
    title: 'Indikator Realtime Jumlah Pengguna Aktif di Beranda',
    category: 'Fitur Baru',
    changes: [
      'Penambahan indikator status jumlah pengguna aktif realtime pada Beranda Ruang Dzikir tepat di bawah sapaan harian',
      'Integrasi heartbeat presence berbasis Firebase/Firestore yang hemat data dan update otomatis tanpa perlu refresh halaman',
      'Format visual minimalis dan elegan: dot status beranimasi pulse halus dengan teks sekunder informatif ("● X pengguna aktif")',
      'Privasi dan keamanan data tingkat tinggi (Zero-PII): hanya menampilkan angka agregat murni tanpa mengekspos identitas, nama, atau profil',
      'Penanganan state koneksi yang aman tanpa menampilkan angka 0 menyesatkan saat data sedang dimuat',
      'Sinkronisasi versi Single Source of Truth ke v3.17 dengan pembaruan cache Service Worker PWA v3.17'
    ]
  },
  {
    version: '3.16',
    date: '25 Agustus 2026',
    title: 'Pembaruan Menyeluruh Feed: 100 Daily Quotes & 5 Template Poster JPG',
    category: 'Rilis Utama',
    changes: [
      'Penerapan sistem 1 Hari = 1 Postingan Utama dengan rotasi tanggal deterministik yang konsisten tanpa berubah saat refresh atau login',
      'Integrasi 100 library daily quote original tanpa AI generatif',
      'Sistem 5 template poster resolusi 1080×1350 px berkualitas tinggi (>=90% JPG): Minimal, Starlight, Frame, Glow, dan Calm',
      'Rotasi template otomatis berurutan setiap hari dengan opsi pemilihan template kustom di pratinjau',
      'Modal pratinjau poster instan dengan tombol Bagikan (Native Share Sheet) dan Simpan Gambar ke galeri',
      'Algoritma auto-scaling tipografi adaptif mencegah teks kutipan terpotong pada semua 100 quote',
      'Panel Admin terproteksi PIN untuk penjelajahan 100 library quote, kustomisasi tanggal, dan pengeditan konten',
      'Sinkronisasi versi Single Source of Truth ke v3.16 dengan pembaruan cache Service Worker PWA v3.16'
    ]
  },
  {
    version: '3.15',
    date: '24 Agustus 2026',
    title: 'Animasi SVG Kembang Api Elegan Maulid Nabi',
    category: 'Pembaruan',
    changes: [
      'Menghapus sepenuhnya icon segitiga/geometris lama pada banner Maulid Nabi',
      'Mengganti dengan komponen reusable AnimatedFirework berbasis pure inline SVG & CSS keyframes halus dan minimalis',
      'Menerapkan efek burst cahaya radial bertahap (3 burst berlapis) dengan warna tema aplikasi (Primary Blue / Biru Muda)',
      'Dukungan penuh preferensi aksesibilitas prefers-reduced-motion (tampilan statis elegan bebas flicker)',
      'Optimalisasi tampilan kontras tinggi dan estetis pada Light Mode maupun Dark Mode',
      'Sinkronisasi versi Single Source of Truth ke v3.15 dengan pembaruan cache Service Worker PWA v3.15'
    ]
  },
  {
    version: '3.14',
    date: '24 Agustus 2026',
    title: 'Navigasi Feed Daily & Admin Content Management',
    category: 'Fitur Baru',
    changes: [
      'Perubahan navigasi bottom bar: mengganti tab Favorit menjadi tab Feed Daily dengan poster visual kata-kata islami yang adem dan bernaslah',
      'Penyediaan 3 konten daily harian terstruktur dengan tanggal, tag waktu (Pagi/Siang/Malam), dan tema tanpa emoji berlebihan',
      'Fitur Interaksi Lengkap: Like, Simpan ke koleksi pribadi, dan Berbagi Poster visual berkualitas tinggi (1080x1350) format JPG',
      'Panel Khusus Admin (PIN Proteksi) untuk menambah, mengedit, dan menghapus konten Feed secara mandiri (tanpa auto-AI)',
      'Akses Doa Favorit tetap dipertahankan dan terintegrasi melalui menu Profil & Beranda',
      'Penyesuaian posisi floating bottom navigation bar lebih mepet dan presisi ke tepi bawah layar HP',
      'Sinkronisasi versi Single Source of Truth ke v3.14 dengan pembaruan cache Service Worker PWA v3.14'
    ]
  },
  {
    version: '3.13',
    date: '24 Agustus 2026',
    title: 'Penyesuaian Posisi Floating Bottom Navigation Bar',
    category: 'Perbaikan',
    changes: [
      'Menyesuaikan offset posisi floating bottom navigation bar agar lebih dekat/mepet ke tepi bawah layar HP tanpa mengurangi estetika floating pill',
      'Optimalisasi kalkulasi safe-area-inset-bottom untuk perangkat iPhone/iOS sehingga jarak ruang kosong di bawah bar navigasi proporsional dan nyaman disentuh',
      'Penyempurnaan padding vertikal dan kurva sudut kapsul navigasi agar tetap presisi di layar besar maupun kecil',
      'Sinkronisasi versi Single Source of Truth ke v3.13 dengan pembaruan cache Service Worker PWA v3.13'
    ]
  },
  {
    version: '3.12',
    date: '23 Agustus 2026',
    title: 'Perbaikan Total Teks Putih & Shape Gelap di Light Mode',
    category: 'Perbaikan',
    changes: [
      'Perbaikan root cause varian dark mode Tailwind CSS v4 dengan mendeklarasikan @variant dark (&:where(.dark, .dark *)) agar tidak terpicu oleh sistem media query OS',
      'Penyelarasan kontras teks judul, terjemahan, dan lafaz doa di Light Mode agar selalu berkontras tinggi (#1E293B / #334155)',
      'Penetapan surface light mode yang bersih untuk pop-up pengingat harian, kartu riwayat pembaruan, dan list dzikir',
      'Pemberian aturan kontras global eksplisit untuk Light Mode dan Dark Mode',
      'Sinkronisasi versi Single Source of Truth ke v3.12 dengan pembaruan cache Service Worker PWA v3.12'
    ]
  },
  {
    version: '3.11',
    date: '23 Agustus 2026',
    title: 'Audit Total & Refactor Sistem Dark Mode & Light Mode',
    category: 'Pembaruan',
    changes: [
      'Audit menyeluruh pada seluruh komponen UI: Dzikir, Doa Detail, Surat Waqiah, Ruang Hajat, Favorit, Belajar Hijaiyah, Amalan Malam, dan Riwayat Pembaruan',
      'Penyelarasan kontras warna teks dan kartu adaptif (dark:text-slate-100, dark:text-slate-300, dark:text-slate-400) pada seluruh mode',
      'Optimalisasi tampilan glass-card dan border-border-glass agar konsisten di Light Mode maupun Dark Mode tanpa elemen terisolasi',
      'Penyempurnaan tema pada komponen Belajar Ngaji, kuis interaktif, matching pairs, dan panduan sholat dalam Dark Mode',
      'Sinkronisasi versi Single Source of Truth ke 3.11 dengan pembaruan cache Service Worker PWA v3.11'
    ]
  },
  {
    version: '3.10',
    date: '23 Agustus 2026',
    title: 'Sistem Auto-Versioning Permanen & Optimasi Neon Glow iOS',
    category: 'Pembaruan',
    changes: [
      'Implementasi sistem auto-versioning permanen (Single Source of Truth) terintegrasi otomatis dengan build dan PWA cache busting',
      'Penyempurnaan efek neon glow line pada tasbih digital untuk iOS Safari & WebKit dengan multi-layer Gaussian blur GPU accelerated',
      'Penghapusan garis putih (white line) pada progress ring tasbih digital agar warna tema solid menyala murni',
      'Pembaruan cache Service Worker ke v3.10 dengan mekanisme pembersihan cache lama otomatis saat versi baru terdeteksi',
      'Peningkatan keandalan Server-Side Web Push background notification saat aplikasi PWA dalam kondisi tertutup'
    ]
  },
  {
    version: '3.9',
    date: '23 Agustus 2026',
    title: 'Pembaruan Sistem Web Push Background Scheduler & Tasbih Neon Glow Line',
    category: 'Pembaruan',
    changes: [
      'Pembaruan arsitektur sistem notifikasi ke Web Push Notification & Service Worker dengan background server scheduler',
      'Pengingat ibadah dan jadwal dzikir tetap dikirim oleh server saat aplikasi PWA ditutup, di-minimize, atau layar terkunci',
      'Penjadwalan cerdas berbasis zona waktu lokal (Asia/Jakarta) untuk Tahajud, Dzikir Pagi (06:00), Dzikir Petang (17:00), dan Waktu Sholat',
      'Penambahan fitur Test Delay Notifikasi Server untuk pengujian penerimaan push notification saat aplikasi ditutup',
      'Penambahan efek neon glow shadow line yang kontras dan halus pada busur lingkaran progress tasbih digital',
      'Penyelarasan master versioning satu sumber data (Single Source of Truth) dan pembersihan cache Service Worker'
    ]
  },
  {
    version: '3.8',
    date: '22 Agustus 2026',
    title: 'Perbaikan Posisi Floating Bar & Pembersihan Total Dynamic Ambient Animation',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki layout header detail doa agar tidak terpotong dan tombol aksi tampil presisi',
      'Memindahkan tombol Salin & Bagikan ke dalam card konten doa dengan badge yang jelas dan mudah ditekan',
      'Menjadikan tombol Favorit di header kanan tampil proporsional, simetris, dan tidak bertabrakan dengan judul',
      'Memperbaiki posisi Floating Navigation Bar agar tetap floating dan mendekati bottom viewport secara presisi',
      'Penyelarasan floating bar dengan viewport-fixed positioning dan safe-area insets yang proporsional tanpa padding ganda',
      'Pembersihan total (removal) fitur Dynamic Ambient Animation untuk aplikasi yang lebih ringan, statis, bersih, dan hemat daya baterai',
      'Menghapus opsi toggle Animasi Dinamis dari Pengaturan Profil dan seluruh keyframes/komponen terkait'
    ]
  },
  {
    version: '3.7',
    date: '22 Agustus 2026',
    title: 'Pembaruan Dynamic Ambient Animation — Ruang Dzikir',
    category: 'Fitur Baru',
    changes: [
      'Added morning bird animation (Animasi burung terbang subtle pada periode Pagi 05:00 – 10:59)',
      'Added daytime sun and cloud animation (Matahari glowing lembut & awan bergerak perlahan pada periode Siang 11:00 – 14:59)',
      'Added afternoon falling leaf animation (Daun tertiup angin organik pada periode Sore 15:00 – 17:59)',
      'Added nighttime star animation (Bintang berkelip tenang dan hening pada periode Malam 18:00 – 04:59)',
      'Added automatic time-period detection (Deteksi otomatis berbasis waktu lokal perangkat dengan penjadwalan presisi tanpa polling per detik)',
      'Added smooth transitions between time periods (Transisi flat linear antar periode waktu)',
      'Added reduced-motion support (Dukungan prefers-reduced-motion untuk kenyamanan aksesibilitas)',
      'Added animation enable/disable setting (Opsi switch toggle Animasi Dinamis di Pengaturan Profil)',
      'Optimized animation performance for Android and iOS PWA (GPU-friendly CSS transform & opacity)',
      'Kept Dynamic Animation independent from Theme Mode (Sistem animasi waktu terpisah penuh dari Light Time / Dark Time / Auto)'
    ]
  },
  {
    version: '3.6',
    date: '22 Agustus 2026',
    title: 'Pembaruan Total Theme System — Light Time / Dark Time / Auto',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan pilihan mode Light Time (Aplikasi selalu menggunakan mode Terang)',
      'Menambahkan pilihan mode Dark Time (Aplikasi selalu menggunakan mode Gelap)',
      'Menambahkan pilihan mode Auto (Mengikuti tema sistem perangkat secara realtime via prefers-color-scheme tanpa bergantung jam/waktu)',
      'Sinkronisasi warna tema (Biru & Pink) dengan varian Light Time dan Dark Time yang konsisten dan kontras tinggi',
      'Penyatuan global design tokens dan pencegahan flash/FOUC saat aplikasi pertama kali dibuka',
      'Peningkatan performa solid surface pada Android PWA dan transisi tema yang halus (200ms linear)'
    ]
  },
  {
    version: '3.5',
    date: '21 Agustus 2026',
    title: 'Standardisasi & Penyatuan Sistem Warna Biru (Color System)',
    category: 'Perbaikan',
    changes: [
      'Menyatukan seluruh variasi warna biru di seluruh aplikasi ke SATU token warna biru muda utama yang konsisten (--primary-blue: #5BA8FF)',
      'Menghapus penggunaan biru tua, navy, variasi gradien biru acak, dan variasi warna di luar design system',
      'Mengubah seluruh tombol aksi, badge, icon, slider, dan progress bar menjadi warna solid bersih yang adem dan rapi',
      'Mempertahankan performa UI solid, dark theme, dan optimasi Android tanpa blur/frosted glass'
    ]
  },
  {
    version: '3.4',
    date: '21 Agustus 2026',
    title: 'Pembaruan Fitur Pesan Developer: Auto-fill Profil & Hapus Pesan Milik Sendiri',
    category: 'Fitur Baru',
    changes: [
      'Nama pengirim otomatis mengambil dari profil pengguna yang tersimpan di aplikasi tanpa perlu mengetik ulang',
      'Pilihan identitas fleksibel: Nama Profil (default) atau Anonim dengan privasi penuh tanpa identitas internal',
      'Fitur hapus pesan milik sendiri dengan menu opsi titik tiga (⋮) dan dialog konfirmasi sebelum menghapus',
      'Validasi keamanan kepemilikan pesan (ownership) berbasis token unik pada sisi server dan database',
      'Penerapan soft-delete dengan pembaruan instan pada feed publik dan sinkronisasi realtime'
    ]
  },
  {
    version: '3.3',
    date: '21 Agustus 2026',
    title: 'Penyesuaian Ketebalan Outline & Shadow Tipis Counter Tasbih',
    category: 'Perbaikan',
    changes: [
      'Menyesuaikan ketebalan outline circular progress ring menjadi lebih ramping dan elegan (8px)',
      'Menambahkan bayangan tipis halus (subtle soft shadow) pada lingkaran tengah tombol counter untuk kedalaman visual yang rapi',
      'Mempertahankan responsivitas sentuhan tactile, animasi flat linear, dan tata letak 2 kolom bacaan dzikir'
    ]
  },
  {
    version: '3.2',
    date: '21 Agustus 2026',
    title: 'Penyempurnaan Visual Tombol Counter Tasbih (Exact Match)',
    category: 'Perbaikan',
    changes: [
      'Penyempurnaan visual tombol counter Tasbih 100% presisi sesuai referensi desain asli',
      'Menggunakan circular track tebal dengan warna soft sky-blue (#EAF2FE) dan progress stroke biru cerah (#2D72E2) 16px dengan rounded caps',
      'Tombol sentuh tactile putih bundar dengan angka counter besar tebal dan label status TAP - SH. tracking lebar',
      'Mempertahankan layout 2 kolom bacaan dzikir dan posisi tombol Muat Ulang di area atas'
    ]
  },
  {
    version: '3.1',
    date: '21 Agustus 2026',
    title: 'Restorasi Desain Tombol & Counter Tasbih Digital',
    category: 'Perbaikan',
    changes: [
      'Mengembalikan bentuk, ukuran, font, glow shadow, dan interaksi tombol counter lingkaran Tasbih ke desain original',
      'Mempertahankan layout 2 kolom bacaan dzikir (Latin + Terjemahan di Kiri, Bacaan Arab di Kanan)',
      'Mempertahankan posisi tombol "Muat Ulang" di bagian atas yang mudah dijangkau tanpa scroll',
      'Mempertahankan seluruh logika counter, getaran haptic, audio, dan performa tinggi tanpa blur berat pada Android'
    ]
  },
  {
    version: '3.0',
    date: '21 Agustus 2026',
    title: 'Optimalisasi UI/UX Tasbih Digital & Layout 2 Kolom',
    category: 'Pembaruan',
    changes: [
      'Relokasi tombol "Muat Ulang" ke area atas/tengah yang mudah dijangkau tanpa memerlukan scrolling',
      'Desain ulang card bacaan dzikir menjadi struktur 2 kolom yang ringkas dan padat (compact)',
      'Penempatan teks Arab di kolom kanan dengan arah RTL, perataan teks kanan, dan ukuran font yang nyaman serta bebas clipping',
      'Penempatan teks Latin dan terjemahan bahasa Indonesia di kolom kiri dengan hierarki tipografi yang jelas',
      'Pengurangan vertical scroll secara drastis sehingga seluruh elemen tasbih tampil pas dalam satu layar portrait',
      'Tombol quick-reset tambahan pada header tasbih untuk kenyamanan pengguna',
      'Seluruh logika counter, urutan rangkaian 33x, pilihan limit, getaran, audio feedback, dan mode tema tetap terjaga sempurna'
    ]
  },
  {
    version: '2.9',
    date: '21 Agustus 2026',
    title: 'Fitur Beri Pesan pada Developer & Realtime Feed',
    category: 'Fitur Baru',
    changes: [
      'Penambahan halaman penuh "Beri Pesan pada Developer" yang dapat diakses langsung melalui menu Profil',
      'Opsi identitas pengirim fleksibel: Anonim (default) atau Nama tanpa mengekspos data pribadi/email/kontak',
      'Kolom pesan interaktif dengan batasan 1000 karakter, indikator penghitung karakter real-time, dan sanitasi teks aman',
      'Umpan pesan publik real-time (SSE Realtime Stream) yang otomatis memperbarui daftar pesan tanpa reload',
      'Sistem perlindungan anti-spam berbasis rate limit 30 detik antar pengiriman pesan',
      'Panel moderasi pesan developer (status: published, hidden, deleted) untuk menjaga kenyamanan komunitas',
      'Optimalisasi visual flat linear tanpa efek blur berat, responsif dan ringan di semua platform Android dan iOS'
    ]
  },
  {
    version: '2.8',
    date: '21 Agustus 2026',
    title: 'Pemisahan Kontrol Pengingat Harian & Optimalisasi Android UI',
    category: 'Pembaruan',
    changes: [
      'Pemisahan independen kontrol "Matikan Pop Up Pengingat Malam" (Al-Baqarah 21.00) dan "Matikan Pop Up Doa Rezeki" (Inna Fatahna) di Pengaturan Profil tanpa master toggle',
      'Penyempurnaan tombol "Selesai" pada popup Doa Rezeki: langsung menyimpan status selesai harian dan menutup popup seketika tanpa perulangan/loop',
      'Penggantian seluruh efek backdrop blur/frosted glass dengan warna solid yang presisi dan ringan pada perangkat Android PWA',
      'Deteksi otomatis platform Android PWA, Chrome, dan browser tanpa memengaruhi estetika iOS dan desktop',
      'Penonaktifan background blur blobs pada Android untuk menghemat siklus GPU dan daya baterai',
      'Optimalisasi rendering animasi flat linear (150ms–250ms) dengan transform GPU hardware-accelerated'
    ]
  },
  {
    version: '2.7',
    date: '21 Agustus 2026',
    title: 'Revisi Sistem Daily Popup & Kontrol Pengingat Global',
    category: 'Pembaruan',
    changes: [
      'Menghapus auto-close pada popup Inna Fatahna: popup tetap terbuka di layar saat mencapai 9 / 9 dengan status "Target hari ini selesai"',
      'Tombol "Baca Sekarang" dinonaktifkan secara aman saat target 9 / 9 tercapai dan mencegah counter melebihi target',
      'Popup hanya dapat ditutup melalui interaksi tombol close [X] atau tombol Tutup oleh pengguna',
      'Penambahan toggle global "Popup Pengingat Harian" pada menu Profil dengan penyimpanan persisten (default: ON)',
      'Sinkronisasi kontrol popup global untuk Inna Fatahna dan pengingat malam Al-Baqarah pukul 21.00 tanpa memengaruhi Amalan Malam',
      'Penyempurnaan transisi animasi flat linear yang mulus dan bebas lag'
    ]
  },
  {
    version: '2.6',
    date: '21 Agustus 2026',
    title: 'Optimalisasi PWA Android Native-Like Experience',
    category: 'Pembaruan',
    changes: [
      'Konfigurasi Web App Manifest standalone penuh dengan tema dinamis (Biru & Pink) dan icon maskable adaptif',
      'Penyelarasan status bar sistem Android dengan meta theme-color dan safe-area insets (env safe-area-inset)',
      'Integrasi Android Back Button & Swipe Navigation Gesture pada seluruh halaman dan detail doa via window.history',
      'Optimalisasi dynamic viewport 100dvh dan proteksi overscroll bounce agar terasa seperti aplikasi native APK',
      'Peningkatan Service Worker untuk registrasi otomatis, offline fallback, dan Stale-While-Revalidate caching tanpa memengaruhi storage data'
    ]
  },
  {
    version: '2.5',
    date: '21 Agustus 2026',
    title: 'Perbaikan Root-Cause WebSocket & Vite HMR Dev Server',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki konfigurasi WebSocket Vite dengan menghapus hardcoded protocol ws yang memicu kegagalan SSL/WSS pada HTTPS preview',
      'Menghapus error suppressor unhandledrejection palsu pada entry point React',
      'Mengaktifkan negosiasi dinamis HMR WebSocket yang kompatibel penuh dengan Google AI Studio reverse proxy',
      'Menjaga konsistensi dev server dan static asset production build tanpa error'
    ]
  },
  {
    version: '2.4',
    date: '21 Agustus 2026',
    title: 'Penyempurnaan Amalan Malam: Expandable Accordion & Smooth Scrolling',
    category: 'Pembaruan',
    changes: [
      'Memperbaiki sistem vertical scroll native pada halaman Amalan Malam hingga bagian terbawah',
      'Menerapkan sistem expandable accordion untuk setiap panduan sholat sunnah dan amalan',
      'Menampilkan teks niat sholat (Arab & Latin) lengkap beserta jumlah rakaat untuk Taubat, Tahajud, Hajat, Witir (1/3 rakaat), Qobliyah Subuh, dan Sholat Subuh',
      'Menampilkan teks Arab, Latin, dan Terjemahan Ayat 1000 Dinar (QS. At-Talaq: 2–3)',
      'Menyediakan tombol navigasi langsung ke bacaan Surah Al-Waqi\'ah',
      'Pemisahan tegas antara interaksi toggle accordion dan status checklist harian',
      'Transisi animasi flat linear yang halus dan optimal untuk mobile PWA'
    ]
  },
  {
    version: '2.3',
    date: '21 Agustus 2026',
    title: 'Perbaikan Stabilitas Server & WebSocket Vite',
    category: 'Perbaikan',
    changes: [
      'Perbaikan penanganan WebSocket dan HMR pada Vite middleware Express',
      'Mengintegrasikan HTTP server binding untuk upgrade connection Vite dev server',
      'Mencegah unhandled promise rejection pada dev-server websocket disconnect',
      'Memastikan fallback graceful saat HMR dimatikan pada environment sandbox'
    ]
  },
  {
    version: '2.2',
    date: '21 Agustus 2026',
    title: 'Fitur Baru: Amalan Malam & Pengingat Al-Baqarah',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan fitur Amalan Malam (rutinitas ibadah malam hingga Subuh)',
      'Menyediakan checklist ibadah: Sholat Taubat, Tahajud, Hajat, Witir (1/3 rakaat), Qobliyah Subuh, Sholat Subuh, Ayat 1000 Dinar, dan Surah Al-Waqi\'ah',
      'Menambahkan pelacakan progress harian yang otomatis mereset sesuai tanggal lokal',
      'Integrasi reminder Dua Ayat Terakhir Al-Baqarah (QS. 2:285–286) pukul 21.00',
      'Menerapkan Master Version Control System persisten pada aplikasi'
    ]
  },
  {
    version: '2.1',
    date: '21 Agustus 2026',
    title: 'Optimalisasi Flat Linear & Performa',
    category: 'Pembaruan',
    changes: [
      'Memperhalus animasi perpindahan halaman secara flat linear',
      'Memperbaiki beberapa bug antarmuka dan interaksi',
      'Mengoptimalkan performa rendering countdown jadwal sholat',
      'Penyempurnaan konsistensi icon dan visual sistem'
    ]
  },
  {
    version: '2.0',
    date: '20 Agustus 2026',
    title: 'Rilis Sistem Baru Ruang Dzikir',
    category: 'Rilis Utama',
    changes: [
      'Rilis sistem baru Ruang Dzikir',
      'Pembaruan desain antarmuka modern dan tenang',
      'Sistem navigasi baru dengan floating navigation'
    ]
  },
  {
    version: '1.3',
    date: '19 Agustus 2026',
    title: 'Penyempurnaan Profil & Kustomisasi Doa',
    category: 'Pembaruan',
    changes: [
      'Penambahan fitur Doa Kustom dan pencatatan doa pribadi',
      'Penyempurnaan pengaturan tema warna dan ukuran font',
      'Optimalisasi mode baca Al-Qur\'an dan terjemahan'
    ]
  },
  {
    version: '1.2',
    date: '18 Agustus 2026',
    title: 'Peningkatan Sistem Pengingat & Notifikasi',
    category: 'Pembaruan',
    changes: [
      'Implementasi Daily Dzikir Reminder berkala',
      'Sinkronisasi notifikasi lokal berbasis jadwal sholat',
      'Perbaikan audio feedback dan haptic counter'
    ]
  },
  {
    version: '1.1',
    date: '17 Agustus 2026',
    title: 'Penyesuaian Tampilan & Koleksi Doa',
    category: 'Pembaruan',
    changes: [
      'Penambahan koleksi doa Ruang Hajat dan Surah Yasin & Waqiah',
      'Perbaikan tipografi teks Arab dengan tanda waqaf presisi',
      'Penyempurnaan mode offline dan responsivitas mobile'
    ]
  },
  {
    version: '1.0',
    date: '15 Agustus 2026',
    title: 'Initial Release Ruang Dzikir',
    category: 'Rilis Utama',
    changes: [
      'Rilis awal aplikasi Ruang Dzikir',
      'Panduan Dzikir Pagi dan Petang dengan audio dan counter interaktif',
      'Tasbih digital dan jadwal sholat otomatis'
    ]
  }
];

// Versi aktif aplikasi diambil otomatis dari entri changelog paling atas (Single Source of Truth)
export const CURRENT_VERSION_ENTRY = APP_CHANGELOG[0];
export const APP_VERSION = CURRENT_VERSION_ENTRY?.version || '3.9';

export const APP_VERSION_DATA: AppVersionState = {
  current: APP_VERSION,
  initial: '1.0',
  history: APP_CHANGELOG
};

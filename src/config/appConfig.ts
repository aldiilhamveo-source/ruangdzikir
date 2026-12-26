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
    version: '3.173',
    date: '26 Desember 2026',
    title: 'Animasi Bounce Scale-Up & Scale-Down Berurutan pada Titik Napas Breathe',
    category: 'Pembaruan',
    changes: [
      'Menambahkan efek bounce scale-up minimalis secara berurutan (1 per 1 dari kiri ke kanan) saat titik indikator fase napas muncul di setiap pergantian fase Breathe',
      'Menambahkan efek bounce scale-down minimalis secara berurutan (1 per 1 dari kanan ke kiri) saat titik menghilang menjelang akhir fase agar sinkron penuh dengan transisi judul 0,5 detik',
      'Menambahkan pantulan skala mikro yang halus ketika setiap titik aktif menyala atau meredup di dalam fase, lengkap dengan dukungan reduced-motion'
    ]
  },
  {
    version: '3.172',
    date: '26 Desember 2026',
    title: 'Fitur Baru Qadha Shalat dengan Kalkulator Estimasi, Niat Cepat & Panduan',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan fitur Qadha Shalat berpendekatan menenangkan dengan penyimpanan 100% offline di localStorage (`ruang_dzikir_qadha_v1`) serta reset otomatis hitungan harian tanpa menghapus riwayat pelunasan dan hari istiqamah',
      'Menghadirkan layar pengaturan awal & kalkulator target 2 mode: Mode Estimasi Waktu (Tahun, Bulan, toggle opsional potongan haid/nifas, dan cadangan kehati-hatian 0%/+5%/+10% dengan pratinjau real-time) serta Mode Manual per waktu shalat',
      'Menyusun Dashboard Qadha berisi indikator Paket Hari Ini (S-D-A-M-I), progres total shalat dilunasi, 5 kartu shalat dengan tombol -/+1 berinteraksi lembut, pesan apresiasi saat 1 paket harian selesai, dan kutipan pengingat hati',
      'Menambahkan Bottom Sheet Niat Cepat (Arab, Latin, arti) untuk setiap shalat dan Bottom Sheet Panduan Qadha ringkas beserta pintasan kartu Qadha Shalat di halaman Beranda'
    ]
  },
  {
    version: '3.171',
    date: '22 Desember 2026',
    title: 'Indikator Titik Napas Minimalis & Detikan Lembut Fase Tahan pada Menu Breathe',
    category: 'Pembaruan',
    changes: [
      'Mengganti angka hitungan detik pada menu Breathe dengan deretan titik (dots) horizontal minimalis yang menyesuaikan durasi tiap fase napas (4 titik Tarik napas, 2 titik Tahan, 6 titik Hembuskan) dengan transisi warna, glow lembut, dan skala halus 0.35s ease',
      'Menyusun pola animasi organik per fase: titik menyala bertahap kiri-ke-kanan tiap 1 detik saat Tarik napas dan Hembuskan, serta meredup bertahap kanan-ke-kiri saat Tahan sebagai jeda tenang',
      'Menambahkan transisi fade-out teks judul fase secara lembut pada 0,5 detik terakhir sebelum pergantian fase diikuti fade-in halus untuk fase berikutnya',
      'Menambahkan sintesis suara detikan kayu/tetes air sangat lembut berbasis Web Audio API (sine glide 320 Hz -> 180 Hz, envelope 5 ms attack & 60 ms decay, volume 0.06 dengan Dark Reverb) khusus pada fase Tahan yang sinkron dengan setiap titik yang meredup'
    ]
  },
  {
    version: '3.170',
    date: '22 Desember 2026',
    title: 'Optimasi Performa Android 60fps, Audio Anti-Kresek, & Stabilitas Kartu Dzikir',
    category: 'Perbaikan',
    changes: [
      'Mengoptimalkan Web Audio API dengan `latencyHint: "playback"`, pre-caching PCM noise sekali pakai, pengurangan oscillator aktif di Android, serta mengganti 3 ConvolverNode berat dengan ruang gema stereo feedback delay ringan agar audio ambient & Breathe bebas kresek dan tidak terputus',
      'Menghapus CSS `filter: blur()` berat pada elemen dekoratif dan menggantinya dengan `radial-gradient` halus murni serta meringankan `backdrop-filter` navbar/modal di Android agar mulus 60fps tanpa mengubah tampilan visual',
      'Menstabilkan halaman Ruang Hati dengan pemisahan stacking context (`isolation: isolate`), pergerakan thumb slider berbasis GPU `translate3d`, dan teks judul/deskripsi mood dengan `min-height` tetap tanpa pemotongan kata saat digeser',
      'Memperbaiki transisi perpindahan kartu dzikir & doa (1/3 -> 2/3 -> 3/3 serta Panduan Setelah Sholat) dengan container width-locked (`overflow-x-hidden`, `w-full shrink-0`) dan transisi `opacity` + `translateY(6px)` 180ms agar bebas blank dan tidak tergeser keluar layar'
    ]
  },
  {
    version: '3.169',
    date: '22 Desember 2026',
    title: 'Lapisan Suara Alam 3 Fase Organik (Nature Soundscape) pada Menu Breathe',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan jalur volume khusus `natureBusGain` dengan kirim Dark Reverb pada VelvetAudioEngine yang seimbang 20%–30% lebih lembut dari hembusan napas dan menyatu harmonis dengan musik ambient',
      'Fase 1 (0%–35%): Sintesis suara hujan tenang dari campuran Pink/Brown Noise melalui filter highpass ~200 Hz dan lowpass ~1100 Hz dengan fade-in halus 1,5 detik lalu fade-out perlahan di 28%–38%',
      'Fase 2 (35%–70%): Kicauan burung kejauhan dari oscillator sine lembut (2200–3400 Hz) ber-pitch glide singkat 80–150 ms melalui Dark Reverb dengan pola acak jarang tiap 3,5–6 detik yang berhenti terjadwal pada 68%',
      'Fase 3 (70%–100%): Suara jangkrik malam tenang dari oscillator sine (4000–4400 Hz) bermodulasi AM ritmis 3–4 denyut halus berjeda 1,5–2,5 detik yang fade-in mulai 68%–75% hingga sesi Breathe selesai, lengkap dengan pembersihan penuh (Hard Teardown & ctx.close()) anti-glitch iOS PWA'
    ]
  },
  {
    version: '3.168',
    date: '22 Desember 2026',
    title: 'Perbaikan Celah Subpixel 1–2px Tepi Bawah Layar Breathe di iOS PWA',
    category: 'Perbaikan',
    changes: [
      'Menambahkan overscan background kanvas Breathe (`position: fixed; inset: -2px; width/height: calc(100% + 4px)`) dengan `overflow: hidden` serta pembulatan ke atas ukuran piksel Retina agar tidak muncul garis noise 1–2px di tepi bawah iPhone',
      'Menyelaraskan `background-color` pada `html` dan `body` secara langsung dengan warna tepi bawah gradien langit Breathe & "Sudah siap?" (sambil menjaga meta `theme-color` tetap mengikuti warna tepi atas) sehingga tidak ada warna putih atau konten belakang yang bocor dari tepi bawah'
    ]
  },
  {
    version: '3.167',
    date: '22 Desember 2026',
    title: 'Warna Langit Breathe Tetap Mengikuti Palet Mood Aktif (Bebas Abu-Abu)',
    category: 'Pembaruan',
    changes: [
      'Menyelaraskan seluruh 3 fase latar langit Breathe (hujan rintik-rintik, burung & awan, hingga awan & bintang) agar tetap sepenuhnya mengikuti warna palet mood yang dipilih pengguna tanpa berubah menjadi abu-abu',
      'Menjaga transisi atmosfer organik melalui pergeseran kecerahan, kehangatan senja tipis, dan kedalaman warna yang harmonis dengan rona mood aktif beserta rintik hujan, awan, dan siluet burung senada'
    ]
  },
  {
    version: '3.166',
    date: '22 Desember 2026',
    title: 'Latar Langit Dinamis 3 Fase Organik pada Menu Breathe',
    category: 'Pembaruan',
    changes: [
      'Menghadirkan 1 kanvas HTML5 kontinu dengan interpolasi warna langit dan awan secara real-time di setiap frame mengikuti progres sesi napas tanpa cross-fade kasar antar fase',
      'Fase 1 (0%–35%): Langit mendung biru abu-abu lembut dengan rintik hujan halus sedikit miring yang berhenti muncul sekitar 31% lalu turun alami hingga keluar batas bawah layar',
      'Fase 2 (35%–70%): Transisi langit cerah pasca-hujan menuju senja pastel lembut dengan awan lembut yang meluncur masuk dan kawanan burung minimalis berparallax yang berhenti muncul sekitar 61% lalu terbang keluar layar secara alami',
      'Fase 3 (70%–100%): Awan dari Fase 2 terus bergerak pelan sambil berubah warna ke nuansa malam tenang sementara bintang-bintang glowing menyala dan berkelip bergantian satu per satu, lengkap dengan sinkronisasi warna status bar PWA dan dukungan Adaptive Performance Engine'
    ]
  },
  {
    version: '3.165',
    date: '22 Desember 2026',
    title: 'Adaptive Performance Engine (4-Tier Otomatis & Pemantauan FPS Real-Time)',
    category: 'Pembaruan',
    changes: [
      'Menambahkan Adaptive Performance Engine lokal di browser yang mendeteksi kemampuan perangkat (memori, inti CPU, WebGL/WebGL2, GPU renderer, DPR, prefers-reduced-motion, Save Data) serta performa frame real-time tanpa mengirim data ke server',
      'Menerapkan 4 tingkat performa otomatis (HIGH, MEDIUM, LOW, MINIMAL) dengan progressive enhancement saat startup dan penyesuaian dinamis berbasis hysteresis untuk mencegah perubahan yang berkedip',
      'Menyesuaikan efek blur/glassmorphism, lapisan aurora Ruang Hati, transisi morph bentuk, awan & bintang Breathe, riak Tasbih, panduan dzikir setelah sholat, serta transisi modal secara kondisional sesuai kemampuan perangkat tanpa menghapus animasi secara global',
      'Menghormati preferensi aksesibilitas prefers-reduced-motion secara real-time serta menyediakan panel diagnostik performa khusus mode pengembangan (DEV)'
    ]
  },
  {
    version: '3.164',
    date: '22 Desember 2026',
    title: 'Gradasi Transparan Halus Pangkal Tangan Karakter Breathe',
    category: 'Pembaruan',
    changes: [
      'Menambahkan mask gradasi transparan lembut di pangkal kedua tangan karakter Breathe (tahap pembuka dan sesi atur napas aktif) sehingga transisi lengan yang menempel pada tubuh awan menyatu secara halus tanpa potongan garis tajam'
    ]
  },
  {
    version: '3.163',
    date: '22 Desember 2026',
    title: 'Karakter Awan Breathe dengan Tangan, Efek Hembusan Halus & Lambaian Sapaan',
    category: 'Pembaruan',
    changes: [
      'Mengubah karakter Breathe (tahap pembuka dan sesi atur napas aktif) menjadi karakter awan lembut 5-lobe bercahaya dengan mata kapsul vertikal khas serta tambahan mulut ekspresif',
      'Menambahkan sepasang tangan bergaya ilustrasi garis putih yang ikut bergerak seirama napas (terangkat lembut saat tarik napas dan rileks saat menghembuskan)',
      'Menambahkan efek hembusan napas halus berupa garis tiupan dan kabut udara transparan yang mengalir lembut dari mulut bulat "o" saat fase hembuskan napas',
      'Menambahkan animasi tangan kanan melambai ("dada-dada menyapa") lengkap dengan aksen gerak, pipi merona, senyum hangat, dan kedipan mata alami saat sesi napas selesai'
    ]
  },
  {
    version: '3.162',
    date: '21 Desember 2026',
    title: 'Modal Sambutan Satu Kali Fitur Baru Ruang Hati',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan modal sambutan satu kali bergaya glassmorphism yang memperkenalkan fitur baru Ruang Hati dengan ringkasan singkat dan tombol "Coba Ruang Hati"',
      'Menyimpan status modal di localStorage sehingga hanya tampil satu kali setelah pengguna mencoba atau menutupnya',
      'Menahan sementara modal pengingat harian dan malam saat modal sambutan tampil agar tidak muncul bertumpuk'
    ]
  },
  {
    version: '3.161',
    date: '21 Desember 2026',
    title: 'Mode Standar PWA + Sinkronisasi Warna Status Bar Dinamis per Menu & Mood',
    category: 'Pembaruan',
    changes: [
      'Mengembalikan konfigurasi PWA index.html ke mode standar bebas bug ruang kosong bawah: menghapus viewport-fit=cover, mengembalikan apple-mobile-web-app-status-bar-style ke default, dan menjaga meta #theme-color-meta tunggal',
      'Menghapus hack position: fixed; inset: 0; pada html dan #root di index.css serta mengembalikan layout scroll dokumen normal (min-height: 100dvh) dengan tombol bawah dan navbar yang proporsional',
      'Menambahkan utilitas statusBarColor.ts untuk memperbarui meta theme-color, documentElement.style.backgroundColor, dan body.style.backgroundColor secara otomatis setiap berpindah menu maupun saat menggeser mood di Ruang Hati sesuai warna latar teratas yang sedang aktif'
    ]
  },
  {
    version: '3.160',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Tombol Bawah Frosted Glass & Ruang Scroll Lebih Lega',
    category: 'Pembaruan',
    changes: [
      'Menambahkan lapisan kabut frosted glass halus (blur 18px dengan mask gradasi lembut) di belakang tombol bawah "Mulai panduan" serta tombol navigasi "Sebelumnya" / "Selanjutnya" pada Ruang Hati agar teks yang digulir tidak lagi bertabrakan secara kasar',
      'Meningkatkan efek frosted glass (blur 24px, saturasi 170%, dan opasitas seimbang tanpa garis tepi putih mencolok) pada tombol "Sebelumnya", "Selanjutnya", "Selesai", dan "Mulai panduan" agar tetap jelas terbaca di mode Terang maupun Gelap',
      'Menambah jarak scroll bawah menjadi calc(140px + env(safe-area-inset-bottom, 0px)) agar penghitung bacaan dan sumber rujukan dapat digulir tuntas ke atas tombol'
    ]
  },
  {
    version: '3.159',
    date: '21 Desember 2026',
    title: 'Perbaikan Full Screen Edge-to-Edge iOS PWA (Tanpa Strip Kosong Bawah)',
    category: 'Perbaikan',
    changes: [
      'Menghapus seluruh penguncian 100vh, 100dvh, dan -webkit-fill-available pada html, body, #root (termasuk min-h-[100dvh] dan max-w-md di index.html), lalu mengunci kanvas dengan html { position: fixed; inset: 0; overflow: hidden } dan #root { position: fixed; inset: 0; overflow-y: auto; -webkit-overflow-scrolling: touch } agar Splash Screen, Ruang Hati, Detail Dzikir, dan Beranda benar-benar tembus 100% sampai tepi bawah fisik layar',
      'Memperbarui listener scroll dan reset posisi scroll pergantian tab di App.tsx ke elemen #root sehingga animasi morphing floating bottom navbar tetap berjalan halus',
      'Menempelkan tombol bawah "SELESAI DIBACA" (menghapus duplikasi pb-safe), "Mulai panduan", navigasi panduan, serta footer Splash ke bottom: max(16px, env(safe-area-inset-bottom, 0px)) tanpa ruang kosong berlebih',
      'Meningkatkan padding-bottom area scroll konten (Ruang Hati, Beranda, Dzikir, Profil, Ruang Pribadi) menjadi minimal calc(120px + env(safe-area-inset-bottom, 0px)) agar kartu terbawah tidak pernah tertimpa tombol melayang'
    ]
  },
  {
    version: '3.158',
    date: '21 Desember 2026',
    title: 'Audio Ducking Menu Breathe & Hard Teardown/Rebuild AudioContext iOS PWA',
    category: 'Perbaikan',
    changes: [
      'Memisahkan jalur bus volume menjadi musicBusGain (Pad, Sub-bass, Melodi Felt Piano, Shimmer Chimes) dan breathBusGain (suara napas dengan convolver reverb terpisah agar ekor reverb napas tetap jernih)',
      'Menerapkan audio ducking halus saat masuk menu Breathe: volume musicBusGain turun lembut selama 1.2 detik ke 0.40 (40%) sehingga suara napas terdengar jelas di volume penuh (1.0), lalu otomatis naik kembali ke 1.0 selama 1.2 detik saat sesi Breathe selesai atau keluar',
      'Merombak total proteksi lifecycle visibilitychange, pagehide, dan blur dengan metode Hard Teardown & Rebuild: memotong gain ke 0.0001 seketika, menghentikan seluruh scheduler, memutus semua oscillator/buffer source, lalu memanggil ctx.close() dan mereset AudioContext ke null',
      'Menghadirkan rebuild otomatis AudioContext baru setelah jeda 150ms saat kembali ke aplikasi (fade-in halus 1.2 detik dengan tema aktif tetap terjaga) serta fallback one-time touchstart/click jika iOS memblokir autoplay'
    ]
  },
  {
    version: '3.157',
    date: '21 Desember 2026',
    title: 'Perbaikan Tinggi Layar Penuh & Posisi Floating Bottom Navbar di iOS PWA',
    category: 'Perbaikan',
    changes: [
      'Menghapus penguncian tinggi kaku 100dvh / h-[100dvh] / height: 100% pada html, body, #root, wrapper utama, Ruang Hati, Onboarding, dan PwaInstallGate, lalu menggantinya dengan min-height: 100vh dan -webkit-fill-available agar tampilan menembus penuh sampai ujung bawah layar iPhone (area home indicator)',
      'Mengubah alur scroll halaman utama menjadi native document scroll sehingga konten benar-benar mengalir di belakang floating bottom navbar tanpa terpotong di atas ruang kosong',
      'Memperbaiki posisi floating bottom navbar menggunakan fixed left-0 right-0 mx-auto dengan jarak bawah max(16px, env(safe-area-inset-bottom, 0px)) (compact: max(12px, env(safe-area-inset-bottom, 0px))) serta meringankan lapisan bottom-nav-fade-scrim agar area bawah tetap rapi dan proporsional',
      'Menyelaraskan padding-bottom pada container konten yang dapat di-scroll (Beranda, Dzikir, Profil, Ruang Pribadi) menjadi calc(96px + env(safe-area-inset-bottom, 0px))'
    ]
  },
  {
    version: '3.156',
    date: '21 Desember 2026',
    title: 'Musik Ruang Hati Berirama (Progresi Akor & Soft Felt Piano) + Proteksi iOS PWA',
    category: 'Pembaruan',
    changes: [
      'Menambahkan progresi 4 akor halus otomatis setiap 6.5 detik pada seluruh 4 tema ambience default (Fajar Tenang, Malam Teduh, Angin Senja, Embun Pagi) dengan transisi frekuensi yang sangat lembut agar musik terasa hidup dan mengalir',
      'Menambahkan synthesizer melodi Soft Felt Piano / Warm Harp (sine dominan + triangle lembut, Low-Pass 1200 Hz, attack 0.08s, decay 1.5s, release 2.5s, dikirim ke Dark Reverb) dengan pola melodi santai ~60 BPM berjeda ruang mengikuti akor aktif',
      'Menyeimbangkan volume pad hangat dan sub-bass sedikit lebih pelan agar melodi terdengar manis, jelas, dan menyatu sebagai alas relaksasi',
      'Memperbaiki bug suara "tetttt" keras saat keluar aplikasi (swipe home / pindah app / kunci layar di iOS PWA) melalui proteksi visibilitychange & pagehide: memotong masterGain secepat ~30ms (cancelScheduledValues + setTargetAtTime), menghentikan scheduler sementara, dan suspend AudioContext setelah 50ms',
      'Menyempurnakan pemulihan audio otomatis saat kembali ke aplikasi (fade-in halus 1 detik jika masih di Ruang Hati/Breathe, bukan di menu Doa dan tidak mute) serta pembersihan node stop & disconnect bersih saat komponen utama unmount'
    ]
  },
  {
    version: '3.155',
    date: '21 Desember 2026',
    title: 'Konfigurasi PWA Full Screen iOS (Dynamic Island & Safe Area)',
    category: 'Pembaruan',
    changes: [
      'Mengubah meta apple-mobile-web-app-status-bar-style menjadi black-translucent serta menyesuaikan warna default theme-color ke #07122B agar tampilan Home Screen iPhone benar-benar menembus penuh ke belakang status bar dan Dynamic Island',
      'Menyelaraskan background_color dan theme_color pada manifest.json, manifest-blue.json (#DCEBFF), dan manifest-pink.json (#FCE4EF) dengan warna latar utama aplikasi',
      'Menambahkan latar belakang penuh pada elemen html dan body (min-height 100dvh, margin/padding 0) serta memastikan padding atas aman minimal max(16px, env(safe-area-inset-top)) pada header Ruang Hati dan Tasbih agar tombol tidak tertimpa jam atau Dynamic Island'
    ]
  },
  {
    version: '3.154',
    date: '21 Desember 2026',
    title: 'Perombakan Total Mesin Audio Velvet Meditation Ambient (4 Tema Rotasi & Anti-Glitch)',
    category: 'Rilis Utama',
    changes: [
      'Membangun ulang VelvetAudioEngine 100% Web Audio API dengan rantai master empuk & jelas: Low-Shelf +4.5dB (130Hz), Low-Pass lembut (2800Hz), DynamicsCompressor (-14dB, ratio 3), dan Master Gain 0.72',
      'Menghadirkan Dark Velvety Reverb stereo 4.5 detik (low-pass ~900Hz di dalam IR + low-pass 1000Hz setelah Convolver), pad 5 suara (sine dominan + triangle detune acak -6..+6 cents) lewat dual low-pass (450-650Hz, Q 0.7) dengan LFO 0.08Hz (±120Hz), sub-bass sine hangat (~0.18), dan shimmer chime pentatonik acak tiap 6-11 detik',
      'Menghadirkan 4 tema ambience default yang berotasi otomatis setiap masuk sesi baru di localStorage (Fajar Tenang, Malam Teduh, Angin Senja, Embun Pagi) tanpa berubah saat geser slider mood maupun saat masuk ke menu Breathe',
      'Menambahkan audio intro ~2.0 detik (3 dentingan pentatonik lembut berjarak 180ms + shimmer pink noise) yang menyatu mulus dengan fade-in musik utama selama 1.8 detik',
      'Menyempurnakan lapisan suara hembusan napas khusus menu Breathe (dual-formant Q ~1.2 + low-pass 1800Hz) dengan fade-out dan pemutusan node otomatis dalam 0.5 detik saat selesai/keluar Breathe',
      'Menjamin siklus hidup bebas glitch & bebas bunyi "tettt": fade-out 1.1 detik saat masuk Doa atau keluar Ruang Hati dilanjutkan stop() + disconnect() seluruh node, pengosongan array referensi, dan ctx.suspend() di 1.2 detik, serta fade halus 0.3 detik untuk tombol Mute/Unmute'
    ]
  },
  {
    version: '3.153',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Hapus Ikon Panah pada Tombol Mulai Panduan',
    category: 'Pembaruan',
    changes: [
      'Menghapus ikon tanda panah pada tombol "Mulai panduan" / "Lanjutkan panduan" agar tampilan lebih bersih dan serasi dengan tombol lainnya'
    ]
  },
  {
    version: '3.152',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Pil Angka Detikan Napas & Fade-Out Musik Halus Saat Masuk Doa',
    category: 'Pembaruan',
    changes: [
      'Menambahkan wadah pil transparan lembut tanpa garis tepi putih untuk angka hitung mundur di sesi atur napas agar lebih rapi dan nyaman dibaca di mode Terang maupun Gelap',
      'Memperhalus transisi fade-out musik saat selesai atur napas dan masuk ke menu doa menggunakan kurva cosinus lembut berdurasi 1.55 detik sehingga alunan masih tersisa tenang sekitar 1 detik di menu doa sebelum menghilang penuh tanpa terputus tiba-tiba'
    ]
  },
  {
    version: '3.151',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Pil Pilihan Pertanyaan Bersih Tanpa Outline Putih',
    category: 'Pembaruan',
    changes: [
      'Menghapus garis tepi (outline) dan kilau garis dalam berwarna putih pada seluruh pil pilihan pertanyaan Ruang Hati di mode Terang maupun Gelap agar tampilan terasa lebih lembut dan bersih'
    ]
  },
  {
    version: '3.150',
    date: '21 Desember 2026',
    title: 'Animasi Petunjuk Napas Per Kata, Hitung Mundur Tenang & Perbaikan Animasi Burung',
    category: 'Pembaruan',
    changes: [
      'Menghadirkan animasi kemunculan per kata yang halus pada seluruh teks panduan napas ("Bersiap perlahan", "Tarik napas perlahan", "Tahan sebentar", "Hembuskan perlahan", dan "Sudah siap?")',
      'Memisahkan jeda munculnya angka detikan agar tidak berbarengan dengan judul panduan, serta menambahkan animasi hitung mundur halus dan tenang (6 -> 5 -> 4 -> 3 -> 2 -> 1, 4 -> 3 -> 2 -> 1, 2 -> 1, dan 3 -> 2 -> 1)',
      'Memperbaiki animasi burung pagi di langit utama dengan memisahkan kedua sayap berengsel alami (tidak lagi terbalik ke bawah), memperhalus jalur terbang melayang, serta mengaktifkan kembali animasi terbang mulus di perangkat Android'
    ]
  },
  {
    version: '3.149',
    date: '21 Desember 2026',
    title: 'Perbaikan Error React Key Spread pada Transisi Swipe Ruang Hati',
    category: 'Perbaikan',
    changes: [
      'Memindahkan prop key langsung ke setiap elemen layar Ruang Hati (tanpa di-spread) untuk menghilangkan peringatan dan error React pada saat berpindah tahap',
      'Menggunakan variants pada animasi swipe agar arah geser kiri (maju) dan geser kanan (kembali) bekerja lebih halus dan konsisten'
    ]
  },
  {
    version: '3.148',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Transisi Shape Khusus Masuk/Keluar dengan Warna Gradasi Tema & Swipe Internal',
    category: 'Pembaruan',
    changes: [
      'Membatasi transisi bentuk (shape transition) hanya saat masuk dari Beranda ke Ruang Hati dan saat keluar kembali ke Beranda agar perpindahan di dalam Ruang Hati terasa lebih ringan dan tidak berlebihan',
      'Memadukan warna bentuk akhir transisi shape saat masuk Ruang Hati dari warna tema aplikasi (biru/pink) berbaur lembut ke hijau sesuai suasana hati awal, dan sebaliknya saat kembali ke Beranda dari warna suasana hati terakhir berbaur kembali ke warna tema aplikasi (biru/pink)',
      'Mengganti seluruh perpindahan tahap di dalam Ruang Hati (setelah pertanyaan selesai, mulai atur napas, hingga masuk ke doa) dengan transisi geser ke kiri (swipe-left) saat maju dan geser ke kanan (swipe-right) saat kembali',
      'Menghapus ikon tanda panah pada teks tombol "Mulai atur napas" dan "Mulai berdoa" agar tampilan lebih bersih dan tenang'
    ]
  },
  {
    version: '3.147',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Peningkatan Volume Gain Staging & Pergantian Tema Ambience Khusus Saat Masuk Breathe',
    category: 'Pembaruan',
    changes: [
      'Memperbaiki gain staging audio agar jernih dan nyaman terdengar pada volume perangkat 40%–60% tanpa distorsi: padGain 0.62 (tiap voice 0.25–0.30), subGain 0.35–0.42, breathMasterGain 1.55–1.75, dryBus 0.95, reverbWet 0.85, serta masterGain 0.95',
      'Menambahkan makeup gain bersih (2.0x) tepat sebelum DynamicsCompressorNode yang diatur sebagai soft limiter (threshold -8, knee 12, ratio 6) sehingga suara tetap empuk, penuh, dan bebas pecah/clipping',
      'Menjaga musik ambience relaxing default tetap stabil selama berada di menu Ruang Hati (termasuk saat menggeser slider mood dan menjawab pertanyaan) tanpa perubahan akor atau nada',
      'Memindahkan pergantian tema ambience khusus mood ke saat masuk menu Breathe menggunakan transisi bersih Fade-Out (0.7s menuju 0.0001) -> Ganti Preset Akor & Filter -> Fade-In (1.1s) bebas glitch maupun pitch bend'
    ]
  },
  {
    version: '3.146',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Audit Spesifikasi VelvetAudioEngine (Hembusan Napas Alami, Dip Halus & Doa Hening Otomatis)',
    category: 'Pembaruan',
    changes: [
      'Menjadikan VelvetAudioEngine singleton persisten dengan manajemen suspendTimer aman serta pola anchor wajib cancelScheduledValues + batas minimum 0.0001 pada seluruh ramp AudioParam (bebas klik, pop, glitch, maupun bug audio mati mendadak)',
      'Menyempurnakan sintesis hembusan napas alami (loop stereo Paul Kellet 7-pole pink noise 6 detik, dual formant F1 460Hz Q:1.6 & F2 1150Hz Q:2.0 gain 0.42, low-pass 1800Hz) dengan jalur breathEnvGain dan breathMasterGain terpisah yang lembut dan jelas terdengar di sesi Breathe',
      'Menambahkan efek gentle volume dip 25% pada pad saat berganti mood atau masuk ke Breathe (0.6s turun -> geser akor setTargetAtTime 1.0s -> 1.2s naik kembali) beserta fade-in breathMasterGain 0.8s sebelum tarikan napas pertama',
      'Menjadikan bagian Rangkaian Doa dan Dzikir sepenuhnya hening (tanpa musik): begitu tombol "Mulai berdoa", "Lewati", atau lanjut doa ditekan, seluruh audio otomatis fade-out halus selama 1.15 detik menuju 0.0001 lalu suspend setelah 1300ms, dan otomatis resume dengan fade-in 1.2s bila kembali ke Ruang Hati',
      'Menyelaraskan durasi fade-out saat mute/keluar ke 0.7 detik serta fade-out hembusan napas di layar "Sudah siap?" ke 0.6 detik'
    ]
  },
  {
    version: '3.145',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Bintang Halus Lebih Sedikit, Awan Naik Lebih Lembut & Orb Bulat Bersih Tanpa Blur',
    category: 'Pembaruan',
    changes: [
      'Mengurangi jumlah titik bintang menjadi 8 bintang lembut yang tersebar renggang di area langit terbuka agar tampilan jauh lebih tenang dan tidak ramai',
      'Memperhalus efek muncul dan pudar bintang dengan kurva animasi sinus lembut, jeda senyap saat menghilang sebelum berpindah posisi, gerak naik tipis yang harmonis, serta menghapus filter opacity agar bebas kedip atau patah-patah',
      'Memperlambat dan memperpanjang jalur naik awan pastel latar agar terasa mengalir sangat halus dan damai ke atas',
      'Mengembalikan karakter tengah sesi atur napas dan layar persiapan ke bentuk lingkaran bersih tanpa efek blur (tetap mempertahankan ekspresi bibir bulat "O" saat menghembus dan wajah ceria saat "Sudah siap?")'
    ]
  },
  {
    version: '3.144',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Bintang Titik Berkilau Acak, Awan Naik Halus, Orb Blur Bulat & Ekspresi Napas Ceria',
    category: 'Pembaruan',
    changes: [
      'Mengganti ikon bintang 4 sudut menjadi titik cahaya bulat kecil bersinar yang berkelip perlahan dan berpindah muncul secara acak di area langit terbuka tanpa menutupi teks panduan, orb tengah, maupun tombol',
      'Mengubah arah gerak awan pastel di latar sesi atur napas agar melayang naik secara perlahan, halus, dan tenang dengan transisi pudar lembut',
      'Mengubah karakter tengah di dalam cincin halo sesi atur napas dan layar persiapan menjadi lingkaran cahaya lembut bergradasi blur murni (blurred blob) tanpa garis tepi keras',
      'Menambahkan animasi bentuk bibir bulat "O" yang membuka dan menutup lembut seolah menghembuskan napas saat fase hembuskan napas berlangsung',
      'Menghadirkan ekspresi wajah ceria (^ ^ dengan senyum lebar dan pipi merona lembut) saat masuk ke layar "Sudah siap?" untuk membantu mengangkat suasana hati sebelum berdoa'
    ]
  },
  {
    version: '3.143',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Perombakan Total Mesin Audio VelvetAudioEngine (Hangat, Lush & Sinematik)',
    category: 'Rilis Utama',
    changes: [
      'Membangun ulang seluruh audio engine terpusat (VelvetAudioEngine) dengan rantai master bus empuk: DynamicsCompressor (-14dB, knee 28, ratio 3.5), low-shelf hangat (130Hz +4.5dB), master high-cut (2700Hz), serta fade-in 1.2 detik dan fade-out 0.65 detik bebas klik',
      'Menghadirkan Dark Velvety Stereo Reverb prosedural berdurasi 4.5 detik (decay 2.7) berfilter low-pass satu kutub gelap untuk ekor suara yang lembut dan melayang',
      'Memperkaya Velvet Synth Pad 5 suara (gabungan sine + triangle ter-detune halus dengan LFO ±5 cents & panning organik) melalui dua filter low-pass berurutan (24dB/oct), fondasi Warm Sub-Bass (low-pass 140Hz), dan chime pentatonik halus khusus reverb',
      'Menambahkan sintesis hembusan napas alami stereo (Paul Kellet 7-pole pink noise + filter vokal dual-formant + low-pass 1800Hz) yang aktif khusus di sesi Breathe dan padam halus saat masuk ke layar Sudah Siap maupun rangkaian doa',
      'Menyelaraskan tema musik secara mulus mengikuti geseran mood Ruang Hati (Cmaj9 netral default, Am9 hangat Sedih, Dm9 grounding Cemas, Cmaj9 damai Tenang, dan Fmaj9 bercahaya Bahagia/Bersyukur) dengan alur nonstop tanpa terputus serta kontrol Mute sinkron di semua halaman'
    ]
  },
  {
    version: '3.142',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Bentuk Awan Berubah Halus Sesuai Mood & Penyempurnaan Lingkaran Napas Bintang Berkilau',
    category: 'Pembaruan',
    changes: [
      'Menghadirkan perubahan bentuk siluet awan yang unik dan bergerak sangat halus mengikuti setiap suasana hati di layar pilihan mood (dari awan mendung merunduk saat Sedih hingga awan mekar penuh saat Bahagia dan Bersyukur)',
      'Membersihkan efek blur awan di belakang lingkaran atur napas sehingga tampil murni berupa lingkaran cahaya konsentris yang bersih bersama ekspresi tenang di tengahnya',
      'Merapikan posisi bintang agar tidak menutupi teks panduan, menambahkan pendaran cahaya (glow) lembut di tiap bintang 4 sudut, serta memperlambat kelipan bintang dan gerak awan langit agar terasa lebih damai dan tenang'
    ]
  },
  {
    version: '3.141',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Desain Atur Napas Langit Pastel, Cincin Halo Berlapis & Audio Panduan Serasi',
    category: 'Pembaruan',
    changes: [
      'Memperbarui tampilan atur napas dengan latar langit bergradien lembut yang menyesuaikan tema suasana hati (mode Terang maupun Gelap), awan-awan pastel yang melayang perlahan, serta kilau bintang 4 sudut yang berkelip tenang',
      'Membungkus karakter awan blur yang tetap berada di posisi tengah dengan dua lapisan cincin halo kaca transparan yang mengembang saat tarik napas, berhenti lembut saat tahan napas, dan mengecil perlahan saat hembuskan napas',
      'Menyederhanakan tipografi panduan napas menjadi judul fase besar beserta keterangan durasi (4 detik, 2 detik, 6 detik) di bagian atas agar mudah diikuti dengan nyaman',
      'Menambahkan mesin audio panduan napas offline bergaya lembut dan hangat (embusan napas halus, pad langit hangat bernuansa tengah, serta denting transisi tipis di tiap fase) yang otomatis berpindah mulus dari musik pertanyaan dan padam tanpa bunyi kejut saat dilewati atau keluar'
    ]
  },
  {
    version: '3.140',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Audit & Perbaikan Menyeluruh Sistem Audio Ambience (Bebas Kresek & Bebas Glitch "TETTT")',
    category: 'Perbaikan',
    changes: [
      'Menyempurnakan gain staging dan headroom audio ambience Ruang Hati dengan filter DC blocker 28Hz, limiter keselamatan transparan, penghapusan WaveShaper oversampling, buffer pink-noise ber-crossfade mulus (bebas klik setiap loop), serta batas modulasi LFO yang stabil agar suara hangat tetap bersih tanpa kresek atau statis',
      'Menerapkan prosedur shutdown audio 6-tahap terkontrol (fade-out halus 380ms menuju exact 0.0 di belakang limiter -> jadwal berhenti oscillator akurat pada audio thread -> pemutusan node hanya setelah benar-benar senyap) untuk menghilangkan total suara glitch digital "TETTT" saat keluar, berpindah halaman, maupun menutup aplikasi',
      'Memperkuat manajemen siklus hidup audio: satu AudioContext bersama, bus efek suara (SFX) dengan pelacakan sumber aktif & pembersihan otomatis, perlindungan tombol tutup dari pemicuan ulang saat pointer-down, serta pelacakan retiring graph agar buka-tutup cepat Ruang Hati tidak pernah menciptakan loop ganda atau kebocoran suara'
    ]
  },
  {
    version: '3.139',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Riak Gelombang Halus Penuh Layar, Siluet Awan Proporsional, Layar Tetap Nyala & Perbaikan Audio Keluar',
    category: 'Perbaikan',
    changes: [
      'Memperbarui efek riak panduan napas menjadi gelombang cahaya bergradien radial lembut yang mengalir tenang dan mulus memenuhi seluruh layar (tanpa garis tipis kaku dan bebas tepi kotak terpotong)',
      'Menata ulang posisi gumpalan awan kiri dan kanan sedikit serong ke atas agar bentuk awan terasa lebih bulat organik dan proporsional (tidak terlalu melebar horizontal)',
      'Menjaga layar perangkat tetap menyala otomatis (Screen Wake Lock dengan dukungan perangkat seluler) selama sesi atur napas berlangsung agar tidak meredup di tengah tarikan napas',
      'Memperbaiki gangguan suara dengung ("tettt") saat keluar atau berpindah aplikasi dari Ruang Hati dengan sistem pemadaman audio halus otomatis (pagehide/visibilitychange) serta kurva amplop yang aman di iOS dan Android'
    ]
  },
  {
    version: '3.138',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Portal Reverse Shape Transition Saat Keluar ke Beranda & Pil Pilihan Glassmorphism',
    category: 'Pembaruan',
    changes: [
      'Menambahkan transisi Shape Transition arah terbalik (reverse portal) saat keluar dari Ruang Hati kembali ke Beranda (baik lewat tombol X, tombol kembali di Pertanyaan 1, "Kembali ke Beranda", maupun tombol kembali perangkat): layar Ruang Hati menyusut berputar ke tengah menjadi squircle -> segel 12 kelopak -> berlian -> lingkaran sebelum menyingkap Beranda secara mulus dengan warna mengikuti suasana hati aktif',
      'Memperbarui seluruh pil pilihan pertanyaan Ruang Hati dengan gaya glassmorphism buram transparan (frosted backdrop-filter, bingkai kilau kaca halus, dan pantulan tepi lembut) yang menyatu harmonis dengan latar Aurora di mode Terang maupun Gelap'
    ]
  },
  {
    version: '3.137',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Riak Napas Bulat Murni Bebas Kotak & Spektrum Warna Abu-abu hingga Hijau',
    category: 'Perbaikan',
    changes: [
      'Membangun ulang efek riak panduan napas menggunakan cincin vektor SVG konsentris murni (overflow-visible) serta merapikan batas gradien awan dan halo sehingga benar-benar bulat halus tanpa garis tepi kotak terpotong di ukuran layar mana pun',
      'Memperluas palet warna seluruh 10 suasana hati Ruang Hati secara berurutan dari Abu-abu lembut (Sedih) -> Biru (Merasa kosong, Kesepian) -> Ungu (Sedang cemas, Merasa gelisah, Lelah) -> Kuning hangat (Ingin tenang, Butuh semangat) -> Hijau segar & zamrud (Bahagia, Bersyukur)',
      'Menyesuaikan warna Aurora, karakter awan saat merangkai panduan, transisi Shape, dan kontras teks tombol secara otomatis agar setiap warna dari abu-abu hingga hijau tetap serasi, lembut, dan mudah dibaca di mode Terang maupun Gelap'
    ]
  },
  {
    version: '3.136',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Aba-Aba Atur Napas, Efek Riak, Ekspresi Awan Tenang & Keselarasan Warna Lembut',
    category: 'Pembaruan',
    changes: [
      'Menambahkan layar aba-aba pembuka sebelum atur napas dengan tombol "Mulai atur napas" yang beralih mulus menggunakan Shape Transition menuju panduan napas beserta hitung mundur lembut 3 · 2 · 1 sebelum tarikan napas pertama',
      'Menghadirkan efek riak konsentris lembut (tanpa garis tepi keras & tanpa CSS filter: blur()) yang selaras dengan ritme tarik napas, tahan, dan hembuskan, serta ekspresi wajah awan terpejam yang tenang dan lembut mengikuti setiap napas',
      'Memperbaiki warna latar Aurora agar tetap cerah lembut (tidak berubah keabu-abuan setelah Pertanyaan 2) dan menyelaraskan seluruh tombol, chip pilihan, indikator progres, serta transisi Shape Ruang Hati dengan palet warna soft yang menyatu dengan warna awan'
    ]
  },
  {
    version: '3.135',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Persiapan Atur Napas Blob Blur Kondisional & Aurora Serasi Warna Awan',
    category: 'Fitur Baru',
    changes: [
      'Menghadirkan pengalaman atur napas layar penuh yang lembut sebelum memulai rangkaian doa khusus bagi pengguna yang memilih suasana hati Sedih, Sedang cemas, Lelah, Merasa gelisah, Kesepian, atau Merasa kosong (tidak muncul untuk Bahagia dan Bersyukur)',
      'Merancang orb atur napas berbentuk blob awan blur organik bercahaya tanpa garis tepi dengan ritme halus 3 putaran (Tarik napas 4 detik, Tahan 2 detik, Hembuskan 6 detik), tombol Lewati kapan saja, layar penutup "Sudah siap?" dengan tombol "Mulai berdoa", dukungan mode terang/gelap serta reduced-motion, dan transisi Shape Transition mulus ke panduan doa',
      'Menyelaraskan warna latar Aurora Ruang Hati secara otomatis mengikuti palet warna karakter awan sesuai suasana hati yang dipilih sehingga keseluruhan tampilan terasa menyatu dan serasi'
    ]
  },
  {
    version: '3.134',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Karakter Blob Bentuk Awan dengan Gumpalan Kiri-Kanan Bergerak Mandiri',
    category: 'Pembaruan',
    changes: [
      'Menyempurnakan bentuk karakter blob blur di Pertanyaan 1 dan layar "Merangkai panduan untukmu..." menjadi siluet awan lembut dengan gumpalan blur bagian kiri, kanan, dan puncak atas yang masing-masing mengapung dan bernapas dengan ritme gerak mandirinya sendiri',
      'Seluruh gumpalan awan tetap menggunakan gradien radial Gaussian murni tanpa CSS filter: blur() agar animasi super halus 60/120fps dan bebas kedip di iOS maupun Android'
    ]
  },
  {
    version: '3.133',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Karakter Blob Blur Berekspresi Sedang Merangkai Panduan',
    category: 'Pembaruan',
    changes: [
      'Mengganti ikon bintang statis pada layar "Merangkai panduan untukmu..." dengan karakter blob pastel blur lembut yang selaras dengan suasana hati pilihanmu',
      'Menghadirkan animasi ekspresi hidup seolah sedang berpikir dan merangkai bacaan (mata melirik lembut kanan-kiri, kedipan halus, alis berpikir tipis, mulut merenung yang beralih menjadi senyum hangat, serta titik cahaya lembut melayang di atasnya) tanpa CSS filter: blur() agar tetap mulus dan bebas kedip di iOS maupun Android'
    ]
  },
  {
    version: '3.132',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Fade-In & Fade-Out Halus pada Musik Ambience',
    category: 'Pembaruan',
    changes: [
      'Menambahkan jalur envelope fade-in & fade-out perseptual tersendiri (kurva S-curve halus ~2 detik saat mulai dan kurva eksponensial lembut ~1,1 detik disertai pelembutan filter saat berhenti) agar musik ambience selalu naik dan menghilang secara alami tanpa potongan tiba-tiba',
      'Memulai fade-in musik ambience langsung sejak tombol Ruang Hati ditekan agar menyatu dengan transisi portal pembuka, serta memastikan fade-out tetap tuntas dengan mulus saat keluar dari Ruang Hati, saat mute/unmute, maupun saat beralih ke panduan doa'
    ]
  },
  {
    version: '3.131',
    date: '21 Desember 2026',
    title: 'Navigasi Bawah 5 Menu: Ruang Hati, Tasbih, Dzikir & Profil di Bar Bawah',
    category: 'Pembaruan',
    changes: [
      'Menata ulang bilah navigasi bawah menjadi 5 tab simetris: Beranda, Ruang Hati (di sebelah kiri Tasbih), Tasbih (tengah), Dzikir (di sebelah kanan Tasbih), dan Profil (paling kanan)',
      'Menghapus kartu widget Ruang Hati dari Beranda (termasuk membersihkan otomatis susunan widget tersimpan) sehingga Ruang Hati dapat diakses langsung dari bilah navigasi bawah',
      'Memindahkan akses Profil dari header atas Beranda ke ujung kanan bilah navigasi bawah serta menampilkan bilah navigasi tetap aktif saat berada di halaman Profil'
    ]
  },
  {
    version: '3.130',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Animasi Teks Mood Per Kata (In-Out Berurutan) & Jarak Deskripsi Lebih Lega',
    category: 'Pembaruan',
    changes: [
      'Menambahkan animasi per kata pada judul dan deskripsi suasana hati di Pertanyaan 1: setiap kata muncul berurutan lembut dari bawah dan keluar berurutan ke atas dengan jeda ritme halus antara judul dan deskripsi',
      'Memberikan jarak bernapas yang lebih lega antara baris kedua deskripsi suasana hati dan rel kapsul slider agar tidak lagi terasa mepet di layar ponsel'
    ]
  },
  {
    version: '3.129',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Slider Kapsul Tebal Gaya Referensi & Animasi Teks Mood Naik-Turun Halus',
    category: 'Pembaruan',
    changes: [
      'Menyesuaikan bentuk slider Pertanyaan 1 menjadi kapsul tebal yang bersih dengan bulatan thumb putih murni berada rapi di dalam rel kapsul serta label ujung minimalis kiri-kanan sesuai referensi',
      'Menambahkan animasi transisi vertikal halus pada label dan deskripsi suasana hati (muncul lembut dari bawah, lalu bergulir keluar ke atas secara bersamaan dengan efek mask tepi halus saat slider digeser)'
    ]
  },
  {
    version: '3.128',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Slider Suasana Hati Horizontal dengan Karakter Blob Blur Morfing',
    category: 'Fitur Baru',
    changes: [
      'Mengubah Pertanyaan 1 Ruang Hati menjadi slider horizontal interaktif dengan karakter blob pastel bertepi lembut/blur organik yang warna, postur, serta ekspresi wajahnya (mata, alis tipis, dan senyum garis putih) bermorfing secara kontinu dan mulus mengikuti seluruh 10 suasana hati',
      'Mendukung geser langsung di batang slider maupun usap horizontal langsung pada karakter blob dengan respons sentuh halus, efek bernapas lembut, umpan balik taktil ringan, serta sinkronisasi warna aurora latar secara real-time di mode Terang maupun Gelap',
      'Dibangun sepenuhnya dengan gradien radial Gaussian berlapis tanpa CSS filter: blur() agar tetap mulus 60/120fps dan bebas kedip di iOS maupun Android'
    ]
  },
  {
    version: '3.127',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Masuk Langsung Tanpa Transisi Shape Saat Klik Mulai Panduan',
    category: 'Pembaruan',
    changes: [
      'Menghilangkan transisi shape saat menekan "Mulai panduan" (maupun saat memilih langsung rangkaian bacaan) sehingga layar bacaan terpandu langsung terbuka cepat dan tenang'
    ]
  },
  {
    version: '3.126',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Transisi Shape Portal UI Langsung & Perbaikan Klik Pertanyaan Pertama',
    category: 'Perbaikan',
    changes: [
      'Mengubah lapisan akhir Shape Transition menjadi portal UI langsung (live CSS clip-path squircle berputar yang menyingkap layar tujuan asli langsung di tengah bentuk kelopak tanpa veil solid gelap dan tanpa jeda layar hitam)',
      'Menerapkan mekanisme portal langsung tersebut di seluruh perpindahan Ruang Hati (membuka dari Beranda, dari "Merangkai panduan untukmu..." ke panduan doa, masuk mode bacaan terpandu, membuka panduan terakhir, hingga layar penutup)',
      'Memperbaiki bug klik pada Pertanyaan 1 agar tidak memutar ulang animasi pertanyaan pertama ataupun tertunda, melainkan langsung berpindah mulus ke Pertanyaan 2 saat pilihan diklik'
    ]
  },
  {
    version: '3.125',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Optimasi Transisi Shape Bebas Blank/Black Screen & Pembersihan Ikon',
    category: 'Perbaikan',
    changes: [
      'Menghilangkan seluruh layar hitam, layar putih, dan blank frame pada setiap perpindahan layar Ruang Hati dengan sistem pre-render layar tujuan dua-lapis serta overlay transisi shape persisten tersinkronisasi paint frame (3-frame GPU commit gate sebelum veil melarut)',
      'Menerapkan transisi shape yang sama secara langsung sejak menekan "Mulai perjalanan" dari Beranda, saat beralih dari layar "Merangkai panduan untukmu..." ke panduan doa, saat masuk ke mode bacaan terpandu (Arab, Latin, arti, dan navigasi sudah siap tampil), saat membuka panduan terakhir, hingga layar penutup — dalam mode Terang maupun Gelap',
      'Menghapus ikon bintang/blink pada tombol "Buka panduan terakhirmu" agar tampil lebih bersih dan tenang'
    ]
  },
  {
    version: '3.124',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Sistem Audio Ambient AI Progresif 6-Tahap Berkelanjutan',
    category: 'Pembaruan',
    changes: [
      'Merancang ulang total audio Ruang Hati menjadi SATU soundscape ambient AI futuristik berkelanjutan pada satu graf Web Audio API yang sama dari pertanyaan pertama hingga panduan doa siap — tanpa jeda, tanpa restart antar pertanyaan, dan tanpa pergantian suara kasar',
      'Meningkatkan kejernihan dan kehadiran bass hangat sejak Pertanyaan 1 (~35% kekayaan suara) agar langsung terdengar jelas di speaker ponsel maupun headphone, lalu terus berevolusi secara progresif melalui penambahan lapisan harmoni konsonan Cmaj9 di Pertanyaan 2 (~42%), Pertanyaan 3 (~50%), Pertanyaan 4 (~60%), hingga puncak pemrosesan doa (~72%)',
      'Menyempurnakan resolusi akhir saat panduan doa muncul dengan pelepasan harmoni Cmaj9 yang menenangkan, penurunan hangat sub-bass, serta fade-out halus 1,65 detik yang tersinkronisasi dengan transisi bentuk penuh layar'
    ]
  },
  {
    version: '3.123',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Transisi Shape 4-Lapisan Referensi & Penyempurnaan Total Desain Audio AI',
    category: 'Pembaruan',
    changes: [
      'Menyesuaikan transisi antar layar pemrosesan dan panduan doa persis seperti gerakan video referensi (lingkaran membesar -> berlian persegi membulat berputar -> bentuk bunga bergelombang 12 kelopak berputar -> squircle lembut memenuhi layar lalu melarut halus) dengan warna yang sepenuhnya mengikuti tema aktif Ruang Dzikir (Biru & Pink, Terang & Gelap)',
      'Merancang ulang total pengalaman audio Ruang Hati menjadi dua identitas suara lembut, hangat, dan berkelas: loop ambient futuristik berkelanjutan saat memilih suasana hati (startMoodAmbient/stopMoodAmbient) yang mengalir mulus tanpa restart antar pertanyaan, serta atmosfer pemrosesan doa tersendiri (startPrayerGenerationSound/updateGenerationSound/stopPrayerGenerationSound) yang beresolusi tenang saat panduan muncul',
      'Menghapus seluruh sumber suara kasar (gelombang sawtooth, distorsi WaveShaper, puncak filter resonan tinggi, dan hentakan keras) lalu menggantinya dengan sub-bass sine bulat, harmoni triangle lembut, low-pass halus, serta crossfade mulus bebas tumpang tindih'
    ]
  },
  {
    version: '3.122',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Transisi Morfing Bentuk Cair Organik Menuju Panduan Doa',
    category: 'Pembaruan',
    changes: [
      'Menghadirkan transisi sinematik morfing bentuk cair organik berbasis kurva Bezier SVG antara layar pemrosesan AI dan layar panduan ibadah: lingkaran lembut di tengah berubah menjadi berlian membulat, lalu bermorfing menjadi bentuk organik besar yang berputar dengan tepi cair tak beraturan hingga memenuhi seluruh layar',
      'Menyinkronkan puncak ekspansi cairan penuh layar secara presisi dengan resolusi suara bass pemrosesan AI, lalu melarutkan lapisan warna tema secara halus (opacity dissolve) untuk menyingkap panduan dzikir dan doa di bawahnya tanpa potongan tajam',
      'Mempertahankan sepenuhnya 4 palet warna tema asli Ruang Dzikir (Biru & Pink, mode Terang & Gelap) serta performa ringan bebas blur filter agar mulus 60/120fps tanpa kedip di iOS maupun Android'
    ]
  },
  {
    version: '3.121',
    date: '21 Desember 2026',
    title: 'Perbaikan Animasi Ruang Hati untuk iOS & Anti-Kedip GPU Android',
    category: 'Perbaikan',
    changes: [
      'Menghilangkan kedipan parah pada aurora dan kartu pilihan di perangkat Android dengan mengganti 6 lapisan blur/border-radius/background-position dan mix-blend-mode menjadi awan cahaya radial-gradient kurva Gaussian murni yang dianimasikan 100% di GPU compositor (transform & opacity saja)',
      'Memperhalus animasi kemunculan pertanyaan pertama Ruang Hati di iOS Safari dengan memindahkan animasi bertahap ke CSS keyframes murni pada compositor thread, menghilangkan lapisan opasitas layar penuh saat mount, dan menstabilkan 2 frame awal (double-rAF) sebelum chip mulai naik berurutan',
      'Menghilangkan re-render React berulang saat fase merangkai panduan agar mekarnya aurora dan suara pemrosesan AI berjalan mulus tanpa gangguan di iOS maupun Android'
    ]
  },
  {
    version: '3.120',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Desain Ulang Suara Pemrosesan AI Resonansi Bass Berkelanjutan',
    category: 'Pembaruan',
    changes: [
      'Merancang ulang suara pemrosesan Ruang Hati menjadi drone bass elektronik futuristik berkelanjutan (sub-bass sine, harmoni triangle/sawtooth berlapis, sapuan filter formant vokal, saturasi hangat, shimmer metalik FM halus, dan kompresor gain staging) yang jelas terdengar di speaker ponsel maupun headphone',
      'Membangun controller audio khusus (startProcessingSound, updateProcessingIntensity, stopProcessingSound, disposeProcessingAudio) pada satu AudioContext bersama agar suara terus berevolusi selama perangkaian panduan lalu beresolusi hangat saat hasil muncul dan bersih tanpa kebocoran memori',
      'Menyinkronkan evolusi intensitas suara pemrosesan secara mulus dengan mekarnya cahaya aurora atmosferik penuh layar tanpa garis gelombang ataupun equalizer'
    ]
  },
  {
    version: '3.119',
    date: '21 Desember 2026',
    title: 'Ruang Hati: Animasi Kemunculan Bertahap Pertanyaan & Chip Pilihan',
    category: 'Pembaruan',
    changes: [
      'Menghadirkan animasi kemunculan bertahap ala asisten modern di Ruang Hati sehingga judul pertanyaan muncul lembut dari bawah, diikuti teks pendukung, lalu setiap chip pilihan muncul satu per satu secara berurutan dari kiri ke kanan',
      'Menambahkan umpan balik halus pada chip yang dipilih sebelum pertanyaan lama bergeser lembut ke atas dan memunculkan pertanyaan berikutnya tanpa lonjakan tata letak',
      'Menjaga tata letak chip berlebar alami rata kiri, respons sentuhan instan, dukungan jumlah chip dinamis, serta penghormatan terhadap preferensi pengurangan gerak (reduced motion)'
    ]
  },
  {
    version: '3.118',
    date: '20 Desember 2026',
    title: 'Perbaikan Animasi Aurora Ruang Hati: Cahaya Atmosferik Mengalir Dinamis',
    category: 'Perbaikan',
    changes: [
      'Membangun ulang latar aurora Ruang Hati menjadi 6 lapisan awan cahaya radial-gradient yang saling tumpang tindih dengan animasi CSS keyframe GPU yang terus bergerak halus tanpa henti (posisi 3D, skala, opasitas, morphing bentuk, dan distribusi cahaya)',
      'Menetapkan durasi gerak independen yang tidak sinkron (8,6–17,8 detik) pada tiap lapisan dengan arah bergantian agar cahaya selalu mengalir organik, terasa berdimensi, dan tanpa garis gelombang atau latar statis',
      'Menjaga adaptasi penuh untuk seluruh 4 tema aplikasi (Biru & Pink, mode Terang & Gelap) serta transisi halus untuk fase merangkai panduan dan suasana hati di layar penutup'
    ]
  },
  {
    version: '3.117',
    date: '20 Desember 2026',
    title: 'Ruang Hati: Penutup & Refleksi Akhir yang Personal dan Kontekstual',
    category: 'Pembaruan',
    changes: [
      'Menghadirkan mesin penutup dinamis 100% offline sehingga judul, pesan pendukung, refleksi penutup, dan langkah kecil berikutnya pada layar selesai menyesuaikan suasana hati, kebutuhan utama, niat doa, serta rangkaian dzikir yang baru saja diselesaikan',
      'Menyesuaikan atmosfer cahaya aurora pada layar penutup secara halus mengikuti suasana hati (seperti hangat berkilau untuk Bahagia/Bersyukur, teduh lembut untuk Sedih, stabil tenang untuk Cemas, hingga redup hangat untuk Lelah) dengan tetap menjaga warna tema aktif aplikasi',
      'Menambahkan desain audio penutup khusus yang lembut dengan resonansi rendah, shimmer halus, dan fade-out tenang sesuai nuansa hati tanpa efek suara yang berlebihan'
    ]
  },
  {
    version: '3.116',
    date: '20 Desember 2026',
    title: 'Ruang Hati: Mesin Pertanyaan Kontekstual Dinamis (Offline)',
    category: 'Pembaruan',
    changes: [
      'Menghadirkan mesin pertanyaan kontekstual 100% offline di Ruang Hati sehingga Pertanyaan 2 menyesuaikan keadaan hati yang dipilih, dan Pertanyaan 3 menyesuaikan kombinasi keadaan hati serta kebutuhan',
      'Menambahkan pembaruan otomatis saat kembali ke pertanyaan sebelumnya agar pilihan lanjutan langsung dihitung ulang dan opsi yang tidak relevan otomatis dibersihkan',
      'Memperbarui mesin rekomendasi lokal untuk mempertimbangkan seluruh 4 jawaban guna merangkai bacaan dzikir dan doa shahih yang lebih personal tanpa koneksi internet'
    ]
  },
  {
    version: '3.115',
    date: '20 Desember 2026',
    title: 'Perbaikan Aurora Ruang Hati: Cahaya Lembut Penuh Tanpa Garis',
    category: 'Perbaikan',
    changes: [
      'Menghapus bentuk garis gelombang dan menggantinya dengan awan cahaya aurora murni yang sangat lembut, mengalir organik, dan muncul halus dari bagian bawah layar',
      'Memperbaiki garis potong horizontal di bagian bawah saat proses merangkai panduan dengan merender aurora penuh satu layar penuh secara mulus dari bawah ke atas'
    ]
  },
  {
    version: '3.114',
    date: '20 Desember 2026',
    title: 'Aurora Gelombang Cahaya Halus di Ruang Hati',
    category: 'Pembaruan',
    changes: [
      'Memperbarui latar aurora Ruang Hati menjadi efek gelombang cahaya lembut ala asisten modern yang muncul halus dari bagian bawah layar dan mengalir pelan secara organik',
      'Menyesuaikan gradasi cahaya gelombang secara otomatis mengikuti tema aktif (Biru & Pink, mode Terang & Gelap) dengan transisi naik-mekar yang tetap lembut saat merangkai panduan',
      'Menggunakan kanvas ringan beresolusi ringkas yang di-upscale oleh GPU sehingga gelombang tetap halus di Android, iOS, maupun desktop tanpa membebani performa'
    ]
  },
  {
    version: '3.113',
    date: '20 Desember 2026',
    title: 'Bagian Widget Tersimpan & Transisi Halus Mode Edit',
    category: 'Pembaruan',
    changes: [
      'Menambahkan bagian khusus "Widget Tersimpan" di bagian paling atas panel Tambah Widget Lainnya agar setiap widget yang dihapus lewat tombol X (seperti Ruang Hati) otomatis tersimpan rapi dan dapat dipasang kembali ke posisi semula dengan 1 ketukan',
      'Menampilkan indikator jumlah widget tersimpan pada tombol "+ Tambah Widget Lainnya" saat mode edit aktif',
      'Menambahkan transisi halus sekali jalan (tanpa efek goyangan) saat masuk/keluar mode edit, tombol kontrol muncul lembut, kartu menyusut halus saat dihapus, dan muncul lembut saat dipasang kembali'
    ]
  },
  {
    version: '3.112',
    date: '20 Desember 2026',
    title: 'Penyempurnaan Mode Edit Widget: Geser Halus & Tombol X Flawless',
    category: 'Pembaruan',
    changes: [
      'Menghapus ikon titik pegangan geser di sudut kartu agar tampilan mode edit lebih bersih — pengguna cukup menggeser langsung kartunya untuk memindahkan posisi',
      'Menambahkan animasi perpindahan (FLIP glide) yang halus dan ringan setiap kali kartu bergeser, dihapus, atau ditukar posisinya sehingga tidak berpindah secara tiba-tiba',
      'Memperhalus desain tombol hapus (X) menjadi kaca buram (frosted glass) yang serasi dengan tombol Ganti di mode Terang maupun Gelap'
    ]
  },
  {
    version: '3.111',
    date: '20 Desember 2026',
    title: 'Widget Kartu Kotak Terpisah & Geser Urutan Ringan',
    category: 'Pembaruan',
    changes: [
      'Memisahkan seluruh kartu kotak Menu Cepat (Doa Tidur/Dzikir Waktu, Surat Yasin, Setelah Sholat, Asmaul Husna) dan Ruang Hajat (Rezeki, Ketenangan, Bicara, Ilmu, Ampunan, Keselamatan, Kemudahan, Dunia Akhirat) menjadi widget mandiri yang bisa dihapus, diganti, atau dipindah satu per satu',
      'Menambahkan fitur geser-dan-pindah (drag-to-reorder) urutan seluruh widget Beranda secara langsung di mode edit, baik lewat tombol pegangan geser maupun tahan sebentar pada kartu, lengkap dengan gulir otomatis di tepi layar',
      'Menghapus animasi goyangan (wiggle) saat mode edit agar performa aplikasi tetap ringan, tenang, dan hemat baterai di semua perangkat'
    ]
  },
  {
    version: '3.110',
    date: '20 Desember 2026',
    title: 'Fitur Kustomisasi Widget Beranda (Sentuh Lama)',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan mode edit widget di Beranda dengan menyentuh lama kartu/widget mana saja untuk memunculkan ikon X (hapus) dan tombol Ganti pada seluruh widget',
      'Menghadirkan panel pilihan Ganti Widget untuk mengganti posisi dengan widget tersembunyi, 6 widget tambahan (Al-Waqiah, Tasbih, Sholat Sunnah, Panduan Wudhu, Doa Harian, Dzikir Pagi & Petang), atau menukar posisi dengan widget aktif lainnya',
      'Menambahkan kartu header melayang di bagian atas saat mode edit berisi tombol "Atur seperti semula?" untuk mengembalikan susunan bawaan dan tombol "OK" untuk selesai mengedit',
      'Menyimpan susunan widget pilihan pengguna secara otomatis di penyimpanan lokal perangkat serta menambahkan tombol Tambah Widget Lainnya saat mode edit'
    ]
  },
  {
    version: '3.109',
    date: '20 Desember 2026',
    title: 'Fitur Baru: Ruang Hati — Panduan Refleksi & Dzikir Offline',
    category: 'Fitur Baru',
    changes: [
      'Menghadirkan kartu Ruang Hati di Beranda yang membuka pengalaman layar penuh yang tenang untuk refleksi diri 100% offline',
      'Menambahkan alur personalisasi 4 langkah dengan chip pilihan melayang berlebar alami, latar aurora atmosferik lembut (mode Terang & Gelap), serta transisi perangkaian panduan yang imersif',
      'Menambahkan desain suara atmosferik lembut berbasis Web Audio API lokal (dengan tombol aktif/senyap yang tersimpan otomatis)',
      'Menyediakan rekomendasi dzikir dan doa bersumber shahih secara deterministik lengkap dengan mode panduan fokus langkah demi langkah, jeda/lanjut, dan penghitung opsional'
    ]
  },
  {
    version: '3.108',
    date: '20 Desember 2026',
    title: 'Animasi Halus Navigasi Bawah Saat Scroll',
    category: 'Pembaruan',
    changes: [
      'Menambahkan transisi halus pada bilah navigasi bawah saat pengguna menggulir ke bawah: tombol Tasbih tengah otomatis menyatu sejajar seperti ikon Beranda dan Dzikir sementara bilah melayang menyempit dan merapat',
      'Saat pengguna menggulir ke atas atau kembali ke bagian atas halaman, bilah navigasi dan tombol Tasbih bercahaya di tengah kembali melebar seperti semula secara lembut'
    ]
  },
  {
    version: '3.107',
    date: '20 Desember 2026',
    title: 'Tasbih Mode Tanpa Teks & Target Fleksibel',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan pilihan mode Tanpa Teks pada halaman Tasbih agar pengguna bebas membaca dzikir pilihan sendiri tanpa teks bawaan',
      'Menambahkan pengaturan target hitungan fleksibel pada mode Tanpa Teks: Tanpa Target (∞), 33, 99, 100, serta input angka target kustom sesuai kebutuhan',
      'Memperbaiki jarak spasi pada tampilan jumlah Pengguna Aktif di Beranda agar terbaca rapi'
    ]
  },
  {
    version: '3.106',
    date: '20 Desember 2026',
    title: 'Penyempurnaan Tampilan Mode Landscape',
    category: 'Pembaruan',
    changes: [
      'Menata ulang Beranda menjadi grid dua kolom yang seimbang di layar landscape dan tablet beserta skala atmosfer langit dan kubah masjid yang lebih proporsional',
      'Menghadirkan tata letak dua sisi (kiri-kanan) untuk halaman Tasbih dan Kompas Kiblat agar nyaman digunakan di ponsel miring maupun layar lebar',
      'Mengubah daftar Dzikir, Asmaul Husna, Sholat Sunnah, Ruang Hajat, dan Catatan Pribadi menjadi grid multi-kolom serta memusatkan lebar bacaan pada halaman Doa, Surah Yasin, Surah Al-Waqiah, Dzikir Setelah Sholat, dan Profil',
      'Membuat bilah navigasi bawah dan header lebih ringkas serta mendukung area aman horizontal pada ponsel dalam posisi landscape'
    ]
  },
  {
    version: '3.105',
    date: '20 Desember 2026',
    title: 'Penyempurnaan Label Pengguna Aktif & Wudhu',
    category: 'Pembaruan',
    changes: [
      'Menghapus ikon pada label Pengguna Aktif di Beranda sehingga tampil lebih bersih hanya berupa teks',
      'Mengubah bentuk label Wajib dan Sunnah pada panduan Wudhu menjadi bulat penuh (full rounded)'
    ]
  },
  {
    version: '3.104',
    date: '20 Desember 2026',
    title: 'Penyederhanaan Tampilan Beranda',
    category: 'Pembaruan',
    changes: [
      'Menghapus kartu Konsistensi Dzikir Hari Ini dari halaman Beranda agar tampilan lebih ringkas'
    ]
  },
  {
    version: '3.103',
    date: '20 Desember 2026',
    title: 'Bulan Sabit di Langit Malam',
    category: 'Pembaruan',
    changes: [
      'Menambahkan ilustrasi bulan sabit bercahaya lembut di langit malam pada latar utama dan kartu Jadwal Sholat (mendukung mode Terang/Gelap serta tema Biru/Pink)'
    ]
  },
  {
    version: '3.102',
    date: '20 Desember 2026',
    title: 'Tampilan Garis Progres Dzikir Lebih Bersih',
    category: 'Perbaikan',
    changes: [
      'Menghapus titik bulat kecil pada garis lengkung progres tasbih Dzikir Setelah Sholat agar tampil lebih bersih'
    ]
  },
  {
    version: '3.101',
    date: '20 Desember 2026',
    title: 'Label Wajib & Sunnah Wudhu serta Animasi Riak & Garis Halus',
    category: 'Pembaruan',
    changes: [
      'Menambahkan keterangan Wajib dan Sunnah pada setiap langkah di panduan Tata Cara Berwudhu Lengkap',
      'Memperhalus efek riak air serta garis progres lengkung dan langkah pada Dzikir Setelah Sholat agar mengalir selembut halaman Tasbih utama'
    ]
  },
  {
    version: '3.100',
    date: '20 Desember 2026',
    title: 'Tampilan Halaman Pemasangan Lebih Bersih',
    category: 'Pembaruan',
    changes: [
      'Menghapus kartu pembungkus besar pada halaman pemilihan tema ikon dan tutorial pemasangan PWA agar tampil lebih lega dan menyatu dengan latar'
    ]
  },
  {
    version: '3.99',
    date: '20 Desember 2026',
    title: 'Panduan Wudhu Lengkap, Mode Khusus PWA & Pembaruan Link',
    category: 'Pembaruan',
    changes: [
      'Menambahkan panduan Tata Cara Berwudhu Lengkap (urutan, rukun, niat, doa setelah wudhu, dan hal yang membatalkan) di bagian Memahami Sholat',
      'Merapikan teks kutipan pengingat pada kartu Jadwal Sholat menjadi rata kiri',
      'Memperbarui tautan bagikan aplikasi ke ruangdzikir.vercel.app',
      'Menjadikan pembukaan lewat browser khusus untuk memilih tema ikon aplikasi (Biru/Pink) dan tutorial pemasangan PWA ke layar utama dengan keterangan 100% aman'
    ]
  },
  {
    version: '3.98',
    date: '20 Desember 2026',
    title: 'Riak Seluruh Layar, Suara Ketukan & Petunjuk Dzikir',
    category: 'Pembaruan',
    changes: [
      'Efek riak pada tasbih Dzikir Setelah Sholat kini memancar ke seluruh layar dari titik ketukan',
      'Menambahkan suara ketukan yang lembut dan jernih di setiap hitungan dzikir',
      'Menambahkan teks petunjuk kecil berwarna abu-abu "Ketuk di mana saja untuk berdzikir" di bawah kartu bacaan'
    ]
  },
  {
    version: '3.97',
    date: '20 Desember 2026',
    title: 'Checklist Kebiasaan Dinamis & Penjelasan Ringkas',
    category: 'Pembaruan',
    changes: [
      'Mempersingkat keterangan tiap pilihan kebiasaan agar terbaca utuh tanpa terpotong titik-titik',
      'Daftar kebiasaan di beranda kini tampil dinamis sesuai hari dan waktunya (seperti Yasin saat Kamis sore–Jumat, Puasa Senin–Kamis saat menjelang & harinya, Dzikir Pagi/Petang, dan Amalan Malam)'
    ]
  },
  {
    version: '3.96',
    date: '20 Desember 2026',
    title: 'Ketuk di Mana Saja & Konfirmasi Ulangi Dzikir',
    category: 'Pembaruan',
    changes: [
      'Pada langkah dzikir berulang di Dzikir Setelah Sholat, sekarang bisa mengetuk area mana saja di layar untuk menghitung (kecuali tombol kembali, selanjutnya, dan ulangi)',
      'Menambahkan pop-up konfirmasi sebelum mengulangi seluruh sesi dzikir setelah sholat dari awal agar progres tidak terhapus tanpa sengaja'
    ]
  },
  {
    version: '3.95',
    date: '20 Desember 2026',
    title: 'Kartu Dzikir Setelah Sholat Selalu Tampil di Waktunya',
    category: 'Perbaikan',
    changes: [
      'Kartu ajakan dzikir setelah sholat kini tetap tampil sepanjang waktu sholat berlangsung hingga selesai dibaca, tidak lagi hilang setelah 90 menit',
      'Menghapus bentuk segitiga kecil di atas kartu Jadwal Sholat agar tampilannya lebih bersih'
    ]
  },
  {
    version: '3.94',
    date: '20 Desember 2026',
    title: 'Desain Baru Tombol Dzikir & Warna Tema Lebih Seragam',
    category: 'Pembaruan',
    changes: [
      'Menata ulang tombol hitung setengah lingkaran di Dzikir Setelah Sholat agar lebih rapi, menyatu dengan dasar layar, garis progres berada rapi di dalam, serta bereaksi lembut saat ditekan',
      'Menyeragamkan warna biru dan pink di seluruh tampilan agar tidak lagi belang antara warna muda dan tua pada tombol, teks, garis progres, dan latar'
    ]
  },
  {
    version: '3.93',
    date: '20 Desember 2026',
    title: 'Ukuran Setengah Lingkaran Lebih Lega & Tombol Simetris',
    category: 'Pembaruan',
    changes: [
      'Memperbesar tombol hitung setengah lingkaran di bagian bawah agar jauh lebih lega dan nyaman ditekan',
      'Tombol lanjut di sebelah kanan khusus tampilan setengah lingkaran kini berupa ikon panah > simetris dengan tombol < di kiri'
    ]
  },
  {
    version: '3.92',
    date: '20 Desember 2026',
    title: 'Tombol Hitung Setengah Lingkaran di Bawah',
    category: 'Pembaruan',
    changes: [
      'Tombol hitung dzikir setelah sholat kini berbentuk setengah lingkaran di tengah bawah dengan garis progres melengkung agar lebih nyaman ditekan tanpa perlu scroll'
    ]
  },
  {
    version: '3.91',
    date: '20 Desember 2026',
    title: 'Tombol Hitung Dzikir Menempel di Bawah',
    category: 'Pembaruan',
    changes: [
      'Tombol hitung dzikir setelah sholat kini selalu menempel di bar bawah sejajar tombol lanjut dan kembali, jadi tidak perlu scroll untuk mengetuk hitungan',
      'Dilengkapi garis progres tipis di atas tombol bawah dan tombol Ulangi ringkas di dalam kartu bacaan'
    ]
  },
  {
    version: '3.90',
    date: '20 Desember 2026',
    title: 'Kartu Setelah Sholat Lebih Ringkas',
    category: 'Pembaruan',
    changes: [
      'Menghapus tulisan kecil di bagian atas kartu pengingat setelah sholat agar tampilan lebih bersih dan ringkas'
    ]
  },
  {
    version: '3.89',
    date: '20 Desember 2026',
    title: 'Desain Kartu Setelah Sholat Lebih Rapi & Tenang',
    category: 'Pembaruan',
    changes: [
      'Menghapus ikon centang besar pada kartu pengingat setelah sholat di bagian atas beranda',
      'Memperhalus tampilan kartu agar senada dengan kartu Jadwal Sholat, lengkap dengan tombol Mulai/Lanjut yang rapi'
    ]
  },
  {
    version: '3.88',
    date: '20 Desember 2026',
    title: 'Perbaikan Tombol Kembali, Kartu Progres & Checklist Lebih Lembut',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki tombol kembali (<) di halaman Dzikir Setelah Sholat dan halaman lain agar selalu langsung kembali dengan lancar',
      'Kartu pengingat setelah sholat di paling atas kini tetap tampil lengkap dengan progres bacaan sampai seluruh dzikir selesai',
      'Mempercantik lingkaran centang pada daftar kebiasaan dengan warna lembut senada tema tanpa garis tepi hitam'
    ]
  },
  {
    version: '3.87',
    date: '20 Desember 2026',
    title: 'Checklist Lebih Jelas & Kartu Setelah Sholat di Atas',
    category: 'Pembaruan',
    changes: [
      'Lingkaran centang pada daftar kebiasaan dibuat lebih jelas dan mudah dilihat di mode terang maupun gelap',
      'Pengingat "Baru selesai sholat..." kini muncul paling atas di atas kartu Jadwal Sholat, dan langsung hilang setelah diklik'
    ]
  },
  {
    version: '3.86',
    date: '20 Desember 2026',
    title: 'Daftar Kebiasaan & Beranda Menyesuaikan',
    category: 'Fitur Baru',
    changes: [
      'Menambah pilihan checklist kebiasaan di awal (seperti Puasa Senin–Kamis, Dzikir Pagi & Petang, Yasin, Al-Waqi\'ah, Amalan Malam, dan Dzikir Setelah Sholat)',
      'Beranda kini menyesuaikan dengan kebiasaanmu, lengkap dengan jadwal sahur/berbuka di hari puasa dan penanda selesai harian',
      'Semua pilihan kebiasaan dapat diubah kapan saja lewat halaman Profil & Pengaturan'
    ]
  },
  {
    version: '3.85',
    date: '20 Desember 2026',
    title: 'Ukuran Huruf Sinkron & Pilihan Baca Lebih Fleksibel',
    category: 'Pembaruan',
    changes: [
      'Ukuran huruf di Profil kini langsung tersambung ke semua bacaan termasuk Doa, Dzikir Setelah Sholat, Yasin, dan Al-Waqi\'ah',
      'Kini bisa menampilkan atau menyembunyikan teks Latin dan Arti secara terpisah sesuai kenyamanan membaca'
    ]
  },
  {
    version: '3.84',
    date: '20 Desember 2026',
    title: 'Gambar Kubah Lebih Ringan & Tenang',
    category: 'Pembaruan',
    changes: [
      'Gambar kubah di kartu Jadwal Sholat dibuat benar-benar diam tanpa animasi agar aplikasi lebih ringan',
      'Membersihkan sisa animasi lama dan memperhalus cahaya lembut di belakang kubah'
    ]
  },
  {
    version: '3.83',
    date: '19 Desember 2026',
    title: 'Kartu Jadwal Sholat Lebih Ringan & Bersih',
    category: 'Pembaruan',
    changes: [
      'Menghapus animasi pada gambar kubah di kartu Jadwal Sholat agar aplikasi lebih ringan',
      'Menghapus ikon masjid di samping tulisan Jadwal Sholat agar tampilan atas kartu lebih rapi'
    ]
  },
  {
    version: '3.82',
    date: '19 Desember 2026',
    title: 'Perbaikan Mode Gelap & Performa Android',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki kartu yang sempat tampil putih pada mode gelap di Android',
      'Efek riak Tasbih di Android dibuat lebih stabil dan ringan',
      'Mengurangi animasi latar dan efek berat di Android agar aplikasi terasa lebih lancar'
    ]
  },
  {
    version: '3.81',
    date: '19 Desember 2026',
    title: 'Lebih Ringan di Android',
    category: 'Pembaruan',
    changes: [
      'Khusus pengguna Android, tampilan kartu dibuat lebih solid dan ringan agar lebih halus saat digulir'
    ]
  },
  {
    version: '3.80',
    date: '19 Desember 2026',
    title: 'Tombol Panah Mepet Tepi Kanan',
    category: 'Pembaruan',
    changes: [
      'Tombol panah untuk membuka kembali ikon Catatan Pribadi dan Profil kini berbentuk setengah membulat dan menempel rapi di tepi kanan layar'
    ]
  },
  {
    version: '3.79',
    date: '19 Desember 2026',
    title: 'Tombol Tasbih, Info Layar Nyala & Ikon Atas Lebih Rapi',
    category: 'Pembaruan',
    changes: [
      'Tombol Tasbih sedikit diperbesar, diangkat ke atas, dan diberi pendar cahaya lembut',
      'Menambahkan ikon tanda tanya di samping Layar Nyala untuk menampilkan penjelasan singkat',
      'Ikon Catatan Pribadi dan Profil di Beranda otomatis bersembunyi setelah 5 detik dan bisa dibuka lagi lewat tombol panah'
    ]
  },
  {
    version: '3.78',
    date: '19 Desember 2026',
    title: 'Bayangan Kartu Lebih Halus',
    category: 'Pembaruan',
    changes: [
      'Bayangan kartu dan tombol dibuat lebih lembut agar tampilan terasa lebih ringan dan bersih di semua tema'
    ]
  },
  {
    version: '3.77',
    date: '19 Desember 2026',
    title: 'Ikon Tasbih Lebih Menyatu & Info Pembaruan Lebih Singkat',
    category: 'Pembaruan',
    changes: [
      'Tombol dan ikon Tasbih di bar bawah kini lebih halus dan menyatu dengan tampilan navigasi',
      'Catatan pembaruan dibuat lebih ringkas dan mudah dibaca'
    ]
  },
  {
    version: '3.76',
    date: '19 Desember 2026',
    title: 'Tampilan Baru Catatan Pribadi',
    category: 'Pembaruan',
    changes: [
      'Ikon Catatan Pribadi kini ada di sebelah kiri ikon Profil di Beranda',
      'Tampilan menulis catatan lebih rapi dan nyaman dengan simpan otomatis',
      'Ditambahkan tombol kembali di halaman daftar catatan'
    ]
  },
  {
    version: '3.75',
    date: '19 Desember 2026',
    title: 'Mode Gelap Lebih Nyaman',
    category: 'Pembaruan',
    changes: [
      'Garis tepi pada mode gelap dibuat lebih lembut agar tidak terlihat ramai',
      'Tampilan malam jadi lebih bersih dan nyaman di mata'
    ]
  },
  {
    version: '3.74',
    date: '19 Desember 2026',
    title: 'Perbaikan Tampilan & Pengingat',
    category: 'Pembaruan',
    changes: [
      'Pengingat tidak muncul saat kamu sedang membuka halaman Tasbih',
      'Ikon tengah navigasi diganti menjadi ikon Tasbih',
      'Garis pemisah jadwal sholat dibuat lurus dan lebih rapi'
    ]
  },
  {
    version: '3.73',
    date: '19 Desember 2026',
    title: 'Perbaikan Posisi Tombol',
    category: 'Perbaikan',
    changes: [
      'Tombol "Selesai Dibaca" tidak lagi menutupi kotak pengingat atau konfirmasi'
    ]
  },
  {
    version: '3.72',
    date: '19 Desember 2026',
    title: 'Tampilan Awal & Tasbih Lebih Bersih',
    category: 'Perbaikan',
    changes: [
      'Menghilangkan bayangan kotak di belakang teks saat aplikasi dibuka',
      'Tampilan pengingat lebih bersih tanpa banyak garis tepi',
      'Efek riak pada Tasbih dibuat cukup satu kali per ketukan'
    ]
  },
  {
    version: '3.71',
    date: '19 Desember 2026',
    title: 'Latar Tasbih Lebih Lapang',
    category: 'Pembaruan',
    changes: [
      'Menghapus gambar latar di halaman Tasbih agar lebih tenang',
      'Efek riak sentuhan kini meluas hingga memenuhi layar'
    ]
  },
  {
    version: '3.70',
    date: '19 Desember 2026',
    title: 'Gerakan Tasbih Lebih Halus',
    category: 'Pembaruan',
    changes: [
      'Halaman Tasbih kini fokus pada tampilan riak yang sederhana dan tenang',
      'Pergerakan cincin hitungan dibuat lebih mulus saat diketuk'
    ]
  },
  {
    version: '3.69',
    date: '19 Desember 2026',
    title: 'Tampilan Baru Tasbih',
    category: 'Fitur Baru',
    changes: [
      'Menghadirkan efek riak lembut dan cincin bercahaya setiap kali bertasbih',
      'Warna otomatis menyesuaikan tema pilihanmu'
    ]
  },
  {
    version: '3.68',
    date: '19 Desember 2026',
    title: 'Navigasi Bawah Lebih Sederhana',
    category: 'Pembaruan',
    changes: [
      'Menu bawah diringkas menjadi Beranda, Tasbih, dan Dzikir',
      'Akses Profil dipindahkan ke pojok kanan atas Beranda'
    ]
  },
  {
    version: '3.67',
    date: '19 Desember 2026',
    title: 'Tampilan Kartu Jadwal Lebih Rapi',
    category: 'Pembaruan',
    changes: [
      'Menghapus hiasan lengkung pada kartu jadwal sholat agar lebih lega'
    ]
  },
  {
    version: '3.66',
    date: '19 Desember 2026',
    title: 'Penyesuaian Kartu Jadwal Sholat',
    category: 'Pembaruan',
    changes: [
      'Tampilan jadwal sholat disamakan dengan gaya kartu di Beranda',
      'Menghapus tombol lokasi ganda agar terlihat lebih bersih'
    ]
  },
  {
    version: '3.65',
    date: '19 Desember 2026',
    title: 'Warna Teks Lebih Seragam',
    category: 'Pembaruan',
    changes: [
      'Warna tulisan diselaraskan di semua halaman agar nyaman dibaca pada tema Biru maupun Pink'
    ]
  },
  {
    version: '3.64',
    date: '19 Desember 2026',
    title: 'Tampilan Baru Sisa Waktu Sholat',
    category: 'Pembaruan',
    changes: [
      'Jam sholat berikutnya dan hitung mundur kini lebih jelas dan enak dilihat'
    ]
  },
  {
    version: '3.63',
    date: '19 Desember 2026',
    title: 'Bagian Atas Halaman Lebih Halus',
    category: 'Perbaikan',
    changes: [
      'Menghilangkan garis tegas di bagian atas halaman doa dan surat agar lebih menyatu'
    ]
  },
  {
    version: '3.62',
    date: '19 Desember 2026',
    title: 'Perbaikan Hitung Mundur Sholat',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki angka hitung mundur yang sempat tidak muncul',
      'Merapikan posisi jam sholat agar tidak saling bertumpuk'
    ]
  },
  {
    version: '3.61',
    date: '19 Desember 2026',
    title: 'Perbaikan Fitur Layar Tetap Menyala',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki tombol Layar Nyala agar tetap berfungsi baik saat membaca doa'
    ]
  },
  {
    version: '3.60',
    date: '19 Desember 2026',
    title: 'Kompas Kiblat & Fitur Baca Lebih Nyaman',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan Kompas Arah Kiblat sesuai lokasi',
      'Menambahkan pengatur ukuran huruf Arab dan tombol Layar Nyala saat membaca',
      'Menambahkan kartu pengingat konsistensi dzikir harian di Beranda'
    ]
  },
  {
    version: '3.59',
    date: '19 Desember 2026',
    title: 'Tampilan Atas Lebih Menyatu',
    category: 'Perbaikan',
    changes: [
      'Menghaluskan batas warna di bagian atas layar pada Beranda dan Dzikir'
    ]
  },
  {
    version: '3.58',
    date: '19 Desember 2026',
    title: 'Ikon Aplikasi Baru',
    category: 'Pembaruan',
    changes: [
      'Desain baru ikon aplikasi dengan nuansa tenang sesuai tema Biru dan Pink'
    ]
  },
  {
    version: '3.57',
    date: '19 Desember 2026',
    title: 'Warna Latar Sore Lebih Serasi',
    category: 'Perbaikan',
    changes: [
      'Menyesuaikan warna hiasan sore agar selaras dengan tema Biru dan Pink'
    ]
  },
  {
    version: '3.56',
    date: '19 Desember 2026',
    title: 'Latar Langit Sesuai Waktu',
    category: 'Pembaruan',
    changes: [
      'Latar Beranda kini berubah lembut mengikuti waktu pagi, siang, sore, dan malam'
    ]
  },
  {
    version: '3.55',
    date: '19 Desember 2026',
    title: 'Perapian Tampilan Semua Menu',
    category: 'Perbaikan',
    changes: [
      'Merapikan tampilan Dzikir Setelah Sholat, Amalan Malam, dan beberapa halaman lainnya',
      'Memperbaiki beberapa salah ketik pada teks bacaan dan menu'
    ]
  },
  {
    version: '3.54',
    date: '19 Desember 2026',
    title: 'Ilustrasi & Ikon Lebih Rapi',
    category: 'Pembaruan',
    changes: [
      'Memperbarui gambar langit masjid agar lebih halus di semua tema',
      'Menyeragamkan ikon menu dan memperbaiki nama kota yang sempat terpotong'
    ]
  },
  {
    version: '3.53',
    date: '14 November 2026',
    title: 'Grafik Waktu Sholat Lebih Lega',
    category: 'Pembaruan',
    changes: [
      'Memperlebar tampilan garis waktu sholat agar semua label mudah dibaca'
    ]
  },
  {
    version: '3.52',
    date: '14 November 2026',
    title: 'Posisi Teks Tasbih Lebih Pas',
    category: 'Perbaikan',
    changes: [
      'Memberi jarak lebih lega antara tulisan dzikir dan bagian atas layar'
    ]
  },
  {
    version: '3.51',
    date: '14 November 2026',
    title: 'Susunan Manik Tasbih Lebih Rapi',
    category: 'Pembaruan',
    changes: [
      'Manik-manik pada tampilan tasbih tersusun lebih simetris dan tidak saling menumpuk'
    ]
  },
  {
    version: '3.50',
    date: '14 November 2026',
    title: 'Tasbih Layar Penuh',
    category: 'Pembaruan',
    changes: [
      'Kini kamu bisa mengetuk di mana saja pada layar untuk menghitung dzikir'
    ]
  },
  {
    version: '3.49',
    date: '14 November 2026',
    title: 'Pembaruan Tampilan Tasbih',
    category: 'Pembaruan',
    changes: [
      'Tampilan baru rangkaian dzikir Subhanallah, Alhamdulillah, dan Allahu Akbar secara berurutan'
    ]
  },
  {
    version: '3.48',
    date: '6 November 2026',
    title: 'Pembaruan Aplikasi Lebih Cepat',
    category: 'Perbaikan',
    changes: [
      'Aplikasi lebih cepat memuat versi terbaru saat dibuka kembali'
    ]
  },
  {
    version: '3.47',
    date: '6 November 2026',
    title: 'Jadwal Sholat Otomatis',
    category: 'Pembaruan',
    changes: [
      'Kartu jadwal sholat otomatis menyoroti waktu sholat berikutnya'
    ]
  },
  {
    version: '3.46',
    date: '6 November 2026',
    title: 'Penyesuaian Warna Kartu Sholat',
    category: 'Pembaruan',
    changes: [
      'Warna kartu jadwal sholat disesuaikan agar menyatu dengan halaman Beranda'
    ]
  },
  {
    version: '3.45',
    date: '6 November 2026',
    title: 'Desain Baru Kartu Jadwal Sholat',
    category: 'Pembaruan',
    changes: [
      'Kartu jadwal sholat di Beranda dibuat lebih ringkas dan mudah dibaca',
      'Menghapus fitur bot Telegram agar aplikasi lebih ringan'
    ]
  },
  {
    version: '3.44',
    date: '27 Oktober 2026',
    title: 'Integrasi Pengingat Telegram',
    category: 'Fitur Baru',
    changes: [
      'Pengingat sholat dan dzikir bisa dihubungkan langsung ke Telegram'
    ]
  },
  {
    version: '3.43',
    date: '27 Oktober 2026',
    title: 'Perapian Menu Telegram',
    category: 'Perbaikan',
    changes: [
      'Pengaturan koneksi Telegram dibuat lebih sederhana dan teks tidak terpotong'
    ]
  },
  {
    version: '3.42',
    date: '27 Oktober 2026',
    title: 'Tampilan Telegram Lebih Rapi',
    category: 'Pembaruan',
    changes: [
      'Daftar pengingat ibadah pada menu Telegram disusun lebih nyaman digunakan'
    ]
  },
  {
    version: '3.41',
    date: '27 Oktober 2026',
    title: 'Perbaikan Simpan Catatan',
    category: 'Perbaikan',
    changes: [
      'Catatan kini tetap tersimpan otomatis meski hanya diisi judul atau isi saja'
    ]
  },
  {
    version: '3.40',
    date: '27 Oktober 2026',
    title: 'Halaman Tulis Catatan Lebih Bersih',
    category: 'Pembaruan',
    changes: [
      'Menghapus bingkai kaku agar pengalaman menulis catatan terasa lebih lega'
    ]
  },
  {
    version: '3.39',
    date: '26 Oktober 2026',
    title: 'Perbaikan Ruang Tulis & Menu Telegram',
    category: 'Pembaruan',
    changes: [
      'Teks yang diketik tidak lagi tertutup keyboard ponsel',
      'Tata letak tombol pengaturan dibuat lebih mudah disentuh'
    ]
  },
  {
    version: '3.38',
    date: '26 Oktober 2026',
    title: 'Peningkatan Catatan & Pengaturan',
    category: 'Pembaruan',
    changes: [
      'Merapikan tombol aksi di halaman catatan pribadi',
      'Menambahkan panduan singkat penghubung Telegram'
    ]
  },
  {
    version: '3.37',
    date: '26 Oktober 2026',
    title: 'Penyempurnaan Menu Telegram',
    category: 'Pembaruan',
    changes: [
      'Tampilan pengaturan Telegram dibuat serasi dengan tema aplikasi',
      'Memperbaiki kendala saat menautkan akun Telegram'
    ]
  },
  {
    version: '3.36',
    date: '26 Oktober 2026',
    title: 'Penyesuaian Bot Pengingat',
    category: 'Pembaruan',
    changes: [
      'Menyelaraskan tautan dan informasi akun bot pengingat'
    ]
  },
  {
    version: '3.35',
    date: '26 Oktober 2026',
    title: 'Perbaikan Gulir Halaman',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki halaman pengaturan Telegram agar bisa digulir sampai bawah'
    ]
  },
  {
    version: '3.34',
    date: '22 Oktober 2026',
    title: 'Peningkatan Catatan Pribadi',
    category: 'Fitur Baru',
    changes: [
      'Catatan kini terbuka di halaman penuh tanpa pop-up',
      'Menyimpan otomatis saat kamu selesai mengetik'
    ]
  },
  {
    version: '3.33',
    date: '06 Oktober 2026',
    title: 'Pengingat Ibadah via Telegram',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan pilihan pengingat sholat dan dzikir harian melalui Telegram'
    ]
  },
  {
    version: '3.32',
    date: '06 Oktober 2026',
    title: 'Hadirnya Ruang Pribadi',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan fitur catatan pribadi untuk menyimpan kutipan dan renungan',
      'Dilengkapi pencarian, penanda favorit, dan tempat sampah',
      'Menghapus menu Feed lama agar aplikasi lebih fokus dan tenang'
    ]
  },
  {
    version: '3.31',
    date: '06 Oktober 2026',
    title: 'Perbaikan Halaman Profil',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki kendala halaman Profil yang sempat kosong saat dibuka'
    ]
  },
  {
    version: '3.30',
    date: '06 Oktober 2026',
    title: 'Tampilan Kutipan Lebih Sederhana',
    category: 'Pembaruan',
    changes: [
      'Tampilan daftar kutipan dibuat lebih bersih dan fokus pada bacaan'
    ]
  },
  {
    version: '3.29',
    date: '26 Agustus 2026',
    title: 'Latar Atas Lebih Cerah',
    category: 'Pembaruan',
    changes: [
      'Tampilan langit di bagian atas Beranda dibuat lebih bersih dan tenang'
    ]
  },
  {
    version: '3.28',
    date: '25 Agustus 2026',
    title: 'Gulir Lebih Lancar',
    category: 'Pembaruan',
    changes: [
      'Halaman kutipan terasa lebih ringan dan lancar saat digulir',
      'Latar langit Beranda diperhalus di semua tema'
    ]
  },
  {
    version: '3.27',
    date: '25 Agustus 2026',
    title: 'Nuansa Langit Lebih Lembut',
    category: 'Pembaruan',
    changes: [
      'Menambahkan awan dan cahaya lembut di bagian atas halaman utama'
    ]
  },
  {
    version: '3.26',
    date: '25 Agustus 2026',
    title: 'Animasi Hitung Mundur Sholat',
    category: 'Pembaruan',
    changes: [
      'Angka hitung mundur waktu sholat kini bergulir halus setiap detik'
    ]
  },
  {
    version: '3.25',
    date: '25 Agustus 2026',
    title: 'Animasi Suka Lebih Halus',
    category: 'Pembaruan',
    changes: [
      'Memperhalus animasi ikon hati saat mengetuk dua kali pada kutipan'
    ]
  },
  {
    version: '3.24',
    date: '25 Agustus 2026',
    title: 'Aplikasi Lebih Ringan',
    category: 'Pembaruan',
    changes: [
      'Meningkatkan kecepatan aplikasi dan menyelaraskan warna di semua tema'
    ]
  },
  {
    version: '3.23',
    date: '25 Agustus 2026',
    title: 'Ketuk Dua Kali & Efek Suara',
    category: 'Pembaruan',
    changes: [
      'Kini bisa mengetuk dua kali untuk menyukai kutipan',
      'Menambahkan tombol nyala/mati efek suara di Profil'
    ]
  },
  {
    version: '3.22',
    date: '25 Agustus 2026',
    title: 'Posisi Navigasi Lebih Pas',
    category: 'Perbaikan',
    changes: [
      'Menyesuaikan posisi bar menu bawah agar lebih nyaman dijangkau ibu jari'
    ]
  },
  {
    version: '3.21',
    date: '25 Agustus 2026',
    title: 'Tampilan Kutipan Lebih Rapi',
    category: 'Pembaruan',
    changes: [
      'Daftar kutipan harian dan riwayat tampil lebih menyatu dalam satu alur'
    ]
  },
  {
    version: '3.20',
    date: '25 Agustus 2026',
    title: 'Pembaruan Tab Kutipan & Komentar',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan kolom komentar singkat dan tab kutipan tersimpan'
    ]
  },
  {
    version: '3.19',
    date: '25 Agustus 2026',
    title: 'Pilihan Desain Poster Baru',
    category: 'Pembaruan',
    changes: [
      'Menambahkan pilihan warna poster biru dan pink lembut untuk dibagikan'
    ]
  },
  {
    version: '3.18',
    date: '25 Agustus 2026',
    title: 'Ruang Aman Menu Bawah',
    category: 'Perbaikan',
    changes: [
      'Merapikan jarak menu bawah agar konten tidak tertutup saat digulir'
    ]
  },
  {
    version: '3.17',
    date: '25 Agustus 2026',
    title: 'Info Pengguna Aktif',
    category: 'Fitur Baru',
    changes: [
      'Menampilkan jumlah pengguna yang sedang aktif di halaman Beranda'
    ]
  },
  {
    version: '3.16',
    date: '25 Agustus 2026',
    title: '100 Kutipan Harian & Poster',
    category: 'Rilis Utama',
    changes: [
      'Menambahkan koleksi 100 kutipan harian yang berganti setiap hari',
      'Kini bisa menyimpan atau membagikan kutipan sebagai gambar'
    ]
  },
  {
    version: '3.15',
    date: '24 Agustus 2026',
    title: 'Hiasan Maulid Lebih Rapi',
    category: 'Pembaruan',
    changes: [
      'Memperhalus tampilan animasi pada spanduk Maulid Nabi'
    ]
  },
  {
    version: '3.14',
    date: '24 Agustus 2026',
    title: 'Hadirnya Kutipan Harian',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan menu kutipan islami harian yang bisa disimpan dan dibagikan'
    ]
  },
  {
    version: '3.13',
    date: '24 Agustus 2026',
    title: 'Penyesuaian Menu Bawah',
    category: 'Perbaikan',
    changes: [
      'Menyesuaikan jarak bar navigasi bawah agar pas di berbagai ukuran layar'
    ]
  },
  {
    version: '3.12',
    date: '23 Agustus 2026',
    title: 'Perbaikan Warna Mode Terang',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki teks dan kotak yang sempat terlihat terlalu gelap di mode terang'
    ]
  },
  {
    version: '3.11',
    date: '23 Agustus 2026',
    title: 'Penyempurnaan Mode Gelap & Terang',
    category: 'Pembaruan',
    changes: [
      'Menyelaraskan warna tulisan dan kartu agar nyaman di semua halaman'
    ]
  },
  {
    version: '3.10',
    date: '23 Agustus 2026',
    title: 'Tampilan Cincin Tasbih Lebih Jelas',
    category: 'Pembaruan',
    changes: [
      'Memperjelas cahaya pada lingkaran hitung tasbih digital'
    ]
  },
  {
    version: '3.9',
    date: '23 Agustus 2026',
    title: 'Peningkatan Notifikasi Pengingat',
    category: 'Pembaruan',
    changes: [
      'Pengingat dzikir dan waktu sholat tetap berjalan lebih tepat waktu'
    ]
  },
  {
    version: '3.8',
    date: '22 Agustus 2026',
    title: 'Perapian Halaman Doa',
    category: 'Perbaikan',
    changes: [
      'Merapikan tombol salin, bagikan, dan favorit pada halaman bacaan doa',
      'Mengurangi animasi latar agar aplikasi lebih hemat baterai'
    ]
  },
  {
    version: '3.7',
    date: '22 Agustus 2026',
    title: 'Animasi Latar Berdasarkan Waktu',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan hiasan langit pagi, siang, sore, dan malam yang bisa diatur dari Profil'
    ]
  },
  {
    version: '3.6',
    date: '22 Agustus 2026',
    title: 'Pilihan Mode Terang, Gelap & Otomatis',
    category: 'Fitur Baru',
    changes: [
      'Kini bisa memilih mode Terang, Gelap, atau mengikuti pengaturan ponsel'
    ]
  },
  {
    version: '3.5',
    date: '21 Agustus 2026',
    title: 'Warna Biru Lebih Seragam',
    category: 'Perbaikan',
    changes: [
      'Menyatukan nuansa biru di seluruh tombol dan menu agar lebih rapi'
    ]
  },
  {
    version: '3.4',
    date: '21 Agustus 2026',
    title: 'Pembaruan Pesan untuk Developer',
    category: 'Fitur Baru',
    changes: [
      'Nama otomatis terisi dari profil dan tersedia fitur hapus pesan sendiri'
    ]
  },
  {
    version: '3.3',
    date: '21 Agustus 2026',
    title: 'Cincin Tasbih Lebih Ramping',
    category: 'Perbaikan',
    changes: [
      'Menyesuaikan ketebalan lingkaran hitung tasbih agar lebih elegan'
    ]
  },
  {
    version: '3.2',
    date: '21 Agustus 2026',
    title: 'Tampilan Tombol Tasbih',
    category: 'Perbaikan',
    changes: [
      'Merapikan bentuk dan warna tombol hitung pada Tasbih Digital'
    ]
  },
  {
    version: '3.1',
    date: '21 Agustus 2026',
    title: 'Penyesuaian Desain Tasbih',
    category: 'Perbaikan',
    changes: [
      'Mengembalikan desain tombol hitung tasbih yang nyaman digunakan'
    ]
  },
  {
    version: '3.0',
    date: '21 Agustus 2026',
    title: 'Tata Letak Tasbih Lebih Ringkas',
    category: 'Pembaruan',
    changes: [
      'Bacaan dzikir dan tombol reset kini lebih mudah dijangkau dalam satu layar'
    ]
  },
  {
    version: '2.9',
    date: '21 Agustus 2026',
    title: 'Fitur Kirim Pesan',
    category: 'Fitur Baru',
    changes: [
      'Kini bisa mengirim saran atau pesan untuk pengembang langsung dari menu Profil'
    ]
  },
  {
    version: '2.8',
    date: '21 Agustus 2026',
    title: 'Pengaturan Pengingat Terpisah',
    category: 'Pembaruan',
    changes: [
      'Pengingat malam dan doa rezeki kini bisa diatur masing-masing di Profil'
    ]
  },
  {
    version: '2.7',
    date: '21 Agustus 2026',
    title: 'Kontrol Pengingat Harian',
    category: 'Pembaruan',
    changes: [
      'Menambahkan tombol nyala/mati pengingat harian di menu Profil'
    ]
  },
  {
    version: '2.6',
    date: '21 Agustus 2026',
    title: 'Pengalaman Layaknya Aplikasi Ponsel',
    category: 'Pembaruan',
    changes: [
      'Dukungan penuh tombol kembali ponsel dan penyimpanan untuk penggunaan offline'
    ]
  },
  {
    version: '2.5',
    date: '21 Agustus 2026',
    title: 'Peningkatan Stabilitas',
    category: 'Perbaikan',
    changes: [
      'Memperbaiki beberapa kendala teknis agar aplikasi lebih stabil'
    ]
  },
  {
    version: '2.4',
    date: '21 Agustus 2026',
    title: 'Panduan Amalan Malam Lebih Lengkap',
    category: 'Pembaruan',
    changes: [
      'Menambahkan bacaan niat sholat sunnah dan Ayat 1000 Dinar yang bisa dibuka tutup'
    ]
  },
  {
    version: '2.3',
    date: '21 Agustus 2026',
    title: 'Perbaikan Kestabilan Aplikasi',
    category: 'Perbaikan',
    changes: [
      'Memperhalus koneksi dan keandalan aplikasi saat digunakan'
    ]
  },
  {
    version: '2.2',
    date: '21 Agustus 2026',
    title: 'Fitur Baru Amalan Malam',
    category: 'Fitur Baru',
    changes: [
      'Menambahkan daftar cek ibadah malam dan pengingat sebelum tidur'
    ]
  },
  {
    version: '2.1',
    date: '21 Agustus 2026',
    title: 'Perpindahan Halaman Lebih Halus',
    category: 'Pembaruan',
    changes: [
      'Memperhalus animasi antar halaman dan merapikan ikon menu'
    ]
  },
  {
    version: '2.0',
    date: '20 Agustus 2026',
    title: 'Tampilan Baru Ruang Dzikir',
    category: 'Rilis Utama',
    changes: [
      'Pembaruan desain yang lebih modern, tenang, dan mudah digunakan'
    ]
  },
  {
    version: '1.3',
    date: '19 Agustus 2026',
    title: 'Doa Pribadi & Tema',
    category: 'Pembaruan',
    changes: [
      'Menambahkan fitur catatan doa sendiri serta pilihan tema dan ukuran huruf'
    ]
  },
  {
    version: '1.2',
    date: '18 Agustus 2026',
    title: 'Pengingat Dzikir & Sholat',
    category: 'Pembaruan',
    changes: [
      'Menambahkan pengingat dzikir harian serta efek getar dan suara pada tasbih'
    ]
  },
  {
    version: '1.1',
    date: '17 Agustus 2026',
    title: 'Koleksi Doa & Surah',
    category: 'Pembaruan',
    changes: [
      'Menambahkan kumpulan doa hajat serta Surah Yasin dan Al-Waqi’ah'
    ]
  },
  {
    version: '1.0',
    date: '15 Agustus 2026',
    title: 'Rilis Perdana Ruang Dzikir',
    category: 'Rilis Utama',
    changes: [
      'Panduan Dzikir Pagi dan Petang',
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

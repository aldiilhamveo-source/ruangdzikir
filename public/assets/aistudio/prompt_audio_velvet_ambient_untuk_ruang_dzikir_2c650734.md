# Prompt Siap Salin untuk Google AI Studio

Salin seluruh teks di bawah garis ini, lalu tempelkan langsung ke kolom chat AI Studio proyek **Ruang Dzikir** milikmu.

---

Tolong rombak total audio engine Web Audio API di aplikasi **Ruang Dzikir** ini agar kualitas suaranya jauh lebih empuk, hangat (*velvet warm*), *lush*, sinematik, bebas *bug/glitch/pop*, memiliki **suara hembusan napas manusia yang lembut & alami** pada sesi Breathe, serta **otomatis fade-out sampai senyap total saat masuk ke bagian Doa** (karena bagian Doa tanpa musik).

### 1. Arsitektur Audio Engine (Wajib Diterapkan)
Bangun satu class `VelvetAudioEngine` terpusat (*singleton* agar tidak pernah membuat lebih dari satu `AudioContext` saat berpindah halaman) dengan rantai DSP (*signal chain*) berikut:

- **Master Bus Empuk (Anti-Cempreng & Anti-Kliping):**
  - `DynamicsCompressorNode` (threshold `-14`, knee `28`, ratio `3.5`, attack `0.04`, release `0.25`)
  - `BiquadFilterNode` tipe `lowshelf` pada `130 Hz` dengan gain `+4.5 dB` untuk memberi kehangatan.
  - `BiquadFilterNode` tipe `lowpass` (master high-cut) pada `2700 Hz` (`Q: 0.5`) agar tidak ada frekuensi tajam yang menusuk telinga.
  - `masterGain` dengan *fade-in* halus (`1.2 detik`) saat mulai dan *fade-out* halus (`1.0 - 1.2 detik`) saat berhenti atau masuk ke bagian Doa.
- **Dark Velvety Stereo Reverb (`ConvolverNode`):**
  - Generate *Impulse Response* stereo secara prosedural berdurasi `4.5 detik` dengan kurva decay `2.7`.
  - Wajib lewatkan *white noise* IR ke *one-pole low-pass filter* (`lpState = lpState * 0.88 + white * 0.12`) agar ekor reverb-nya gelap, lembut, dan melayang (*ethereal*), bukan berdesis kasar.
  - Gabungkan `dryBus` (`0.78`) dan `reverbWet` (`0.72`).
- **Velvet Synth Pad (Cascaded Dual Low-Pass 24dB/oct):**
  - Gunakan 5 suara akor, tiap nada terdiri dari gabungan `sine` + `triangle` (level triangle `0.32`, sedikit *detune* `1.0018x`) yang dilewatkan ke `StereoPannerNode` (dengan fallback `GainNode` jika browser tidak mendukung).
  - Tambahkan LFO lambat (`0.06 - 0.14 Hz`) untuk modulasi *detune* halus (`±5 cents`) dan *panning* organik agar pad terasa bernapas dan lebar.
  - Lewatkan seluruh pad ke **dua filter `lowpass` berurutan** (`padFilter1` & `padFilter2`) sehingga karakternya sangat empuk dan bulat.
- **Warm Sub-Bass:**
  - `OscillatorNode` tipe `sine` di oktaf rendah yang dilewatkan ke `lowpass` `140 Hz` untuk fondasi suara yang menenangkan.
- **Soft Shimmer Chimes:**
  - Nada pentatonik tinggi (`sine`) dengan *attack* lambat (`0.18 detik`) dan *decay* panjang (`3.6 detik`) yang masuk ke `reverbNode` secara lembut saat transisi fase.

---

### 2. Sintesis Suara Hembusan Napas Alami (Khusus Mode Breathe)
Pastikan ada **suara hembusan napas (tarik & hembus) yang jelas terdengar, empuk, dan menyatu dengan musik** khusus saat berada di sesi Breathe:
- Generate **Pink Noise stereo** secara prosedural (algoritma Paul Kellet 7-pole, buffer looping 6 detik agar tidak putus).
- Lewatkan *pink noise* ke **Dual-Formant Vocal Tract Filter**:
  - `breathFormant1` (`bandpass`, default `460 Hz`, `Q: 1.6`)
  - `breathFormant2` (`bandpass`, default `1150 Hz`, `Q: 2.0`, gain `0.42`)
  - Gabungkan keduanya ke `breathLowpass` (`lowpass` `1800 Hz`) → `breathEnvGain` → `breathMasterGain` → kirim ke `dryBus` dan `reverbNode`.
- **Sinkronisasi Suara Napas dengan Fase Breathe:**
  - **Saat Tarik Napas (*Inhale*):**
    - Buka `padFilter1/2` perlahan ke hangat-terang.
    - Sapu frekuensi formant naik perlahan (`460Hz → 640Hz` & `1150Hz → 1480Hz`).
    - Naikkan `breathEnvGain` secara halus dengan *fade-in* (`0.0001 → 0.72` pada 60% durasi inhale) lalu *fade-out* halus kembali ke `0.0001` di akhir inhale.
  - **Saat Tahan (*Hold*):**
    - Pastikan `breathEnvGain` melakukan *fade-out* mulus ke `0.0001` dalam `0.35 detik` agar hembusan berhenti tanpa bunyi potong, sementara pad tetap melayang tenang.
  - **Saat Hembus Napas (*Exhale*):**
    - Turunkan `padFilter1/2` kembali ke hangat/gelap.
    - Sapu frekuensi formant turun seperti helaan napas lega *"haaaah..."* (`520Hz → 310Hz` & `1120Hz → 760Hz`).
    - Naikkan `breathEnvGain` lembut (`0.0001 → 0.75` pada 35% durasi exhale) lalu *fade-out* panjang & halus ke `0.0001` di ujung exhale.

---

### 3. Aturan Wajib Fade-In & Fade-Out (Anti-Bug, Anti-Glitch, Anti-Pop)
Setiap perubahan audio **dilarang keras** mengubah `gain.value` atau `frequency.value` secara langsung/instan. Wajib terapkan pola aman berikut di semua transisi:

1. **Pola Aman Sebelum Ramp (`cancelScheduledValues` + Anchor):**
   - Sebelum menjadwalkan perubahan apa pun pada `gain` atau `frequency`, selalu panggil:
     ```js
     param.cancelScheduledValues(now);
     param.setValueAtTime(Math.max(0.0001, param.value), now);
     ```
   - Gunakan `0.0001` (bukan `0`) untuk `exponentialRampToValueAtTime` agar tidak pernah memicu error/glitch Web Audio API.
   - Simpan referensi `suspendTimer` dan selalu `clearTimeout(suspendTimer)` jika audio dinyalakan lagi di tengah proses fade-out agar tidak terjadi bug audio tiba-tiba mati.
2. **Transisi Ganti Mood / Masuk Breathe (Crossfade / Dip Halus):**
   - Saat berpindah dari **Ruang Hati (Default)** ke **Breathe (Tema Mood)**:
     - **Jangan matikan atau buat ulang `AudioContext`**.
     - Lakukan *gentle volume dip* pada `padGain` (`turun halus 25% dalam 0.6s → geser frekuensi akor dengan setTargetAtTime(freq, now, 1.0) → naik kembali halus dalam 1.2s`) agar pergantian nada terasa mulus seperti musik film.
     - Lakukan *fade-in* `breathMasterGain` dalam `0.8 detik` sebelum fase inhale pertama dimulai.
3. **Transisi Selesai Breathe → Masuk Bagian Doa (WAJIB AUTO FADE-OUT TOTAL):**
   - Saat sesi Breathe selesai (masuk ke layar transisi *"Sudah siap?"*): langsung batalkan jadwal fase napas dan lakukan *fade-out* `breathEnvGain` & `breathMasterGain` ke `0.0001` dalam `0.6 detik` agar suara napas berhenti halus.
   - **Saat user menekan tombol "Mulai berdoa" / "Lanjut Doa" (atau melewati Breathe langsung ke bagian Doa):**
     - **Bagian Doa adalah TANPA MUSIK (hening total).**
     - Langsung jalankan **auto fade-out penuh** pada `masterGain` dari nilai saat ini menuju `0.0001` selama **`1.0 - 1.2 detik`** (serta hentikan semua timer/jadwal chime & napas).
     - Setelah fade-out benar-benar selesai (`setTimeout` sekitar `1300 ms`), barulah panggil `ctx.suspend()` agar tidak ada suara *click/pop* dan hemat resource.
   - Jika user nantinya kembali ke menu **Ruang Hati** atau mengulang **Breathe**, lakukan `ctx.resume()` dan *fade-in* `masterGain` kembali selama `1.2 detik`.
4. **Transisi Mute / Unmute & Tutup Aplikasi:**
   - **Unmute / Mulai:** *Fade-in* `masterGain` selama `1.0 - 1.2 detik`.
   - **Mute / Keluar:** *Fade-out* `masterGain` ke `0.0001` selama `0.7 detik`, lalu `suspend()` setelah fade-out selesai.

---

### 4. Alur Lengkap Musik Berdasarkan Menu & Mood
1. **Menu "Ruang Hati" (Pemilihan Mood):**
   - Putar **Musik Ambient Relaxing Default** dengan *fade-in* halus (`1.2s`) begitu ada interaksi pertama user.
   - **Tema Default ("Ruang Hati"):** Akor netral-hangat **Cmaj9** (`[130.81, 164.81, 196.00, 246.94, 293.66]`, Sub `65.41 Hz`), filter pad lembut (`~520 Hz`), **suara hembusan napas mati (`0.0001`)**.
2. **Menu "Breathe" (Berubah Sesuai Mood + Suara Hembusan Napas Aktif):**
   - **Sedih:** Melankolis hangat yang memeluk — Akor **Am9** (`[110.00, 130.81, 164.81, 196.00, 246.94]`, Sub `55.00 Hz`), filter pad dalam & empuk (`380–820 Hz`), suara hembusan napas lembut & menenangkan, chime sangat jarang.
   - **Sedang Cemas:** *Grounding* penenang detak jantung — Akor **Dm9** (`[146.83, 174.61, 220.00, 261.63, 329.63]`, Sub `73.42 Hz`), sub-bass sedikit lebih hangat/penuh, hembusan napas panjang & halus.
   - **Biasa Saja / Tenang:** Damai & seimbang — Akor **Cmaj9** (`[130.81, 164.81, 196.00, 246.94, 293.66]`, Sub `65.41 Hz`), filter pad sedang (`440–1050 Hz`).
   - **Bersyukur / Bahagia:** Cerah, lapang, dan bercahaya — Akor **Fmaj9** (`[174.61, 220.00, 261.63, 329.63, 392.00]`, Sub `87.31 Hz`), filter pad lebih terbuka (`520–1250 Hz`), shimmer chime pentatonik cerah muncul lebih sering dengan lembut.
3. **Menu "Rangkaian Doa / Dzikir" (Setelah Klik "Mulai berdoa" / "Lanjut Doa"):**
   - **Tanpa musik (hening total).** Musik ambient & seluruh efek suara dari tahap sebelumnya otomatis melakukan **fade-out mulus (`1.0 - 1.2 detik`)** sampai senyap total begitu tombol lanjut ke doa diklik.
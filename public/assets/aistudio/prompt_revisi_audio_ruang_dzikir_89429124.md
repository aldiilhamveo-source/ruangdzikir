# Prompt Revisi Khusus (Langsung Salin ke Google AI Studio)

---

Tolong revisi **khusus 2 hal berikut saja** pada sistem audio yang sudah ada (tidak perlu merombak ulang struktur UI atau fitur lainnya):

### 1. Naikkan Volume Audio (Perbaiki *Gain Staging* Agar Jelas di Volume Normal)
Saat ini suara audio terlalu pelan sehingga harus menaikkan volume HP/laptop sampai penuh baru terdengar. Tolong perbaiki *gain staging*-nya agar nyaman dan terdengar jelas di volume perangkat 40%–60% tanpa pecah (*clipping*):
- Naikkan level bus masing-masing lapisan suara secara proporsional:
  - `padGain`: naikkan ke sekitar `0.55 - 0.65` (dan gain per *voice* oscillator ke `0.25 - 0.30`).
  - `subGain`: naikkan ke sekitar `0.35 - 0.42`.
  - `breathMasterGain`: naikkan ke sekitar `1.5 - 1.8` agar hembusan napas terasa hangat dan jelas.
  - `dryBus`: `0.95` dan `reverbWet`: `0.85`.
- Tambahkan *makeup gain* bersih (`GainNode` dengan nilai sekitar `1.8` hingga `2.2`) **sebelum** `DynamicsCompressorNode`, lalu atur compressor sebagai *soft limiter* (`threshold: -8`, `knee: 12`, `ratio: 6`) sebelum menuju `masterGain` (`0.9`–`1.0`). Dengan begini suara tetap empuk, penuh, dan kencang secara natural tanpa distorsi.

### 2. Alur Tema Ambience: Ruang Hati Tetap Default, Ganti Tema Hanya Saat Masuk Menu Breathe
- **Saat di menu Ruang Hati (termasuk saat menggeser slider pilih mood):**
  - **Jangan** ganti musik, **jangan** ubah akor, dan **jangan** ubah tempo saat user menggeser slider mood.
  - Biarkan **musik ambience relaxing default** terus berjalan stabil dan tenang selama user berada di menu Ruang Hati.
- **Saat masuk ke menu Breathe (setelah user klik "Lanjutkan"):**
  - Baru ganti tema ambience dari musik *default* ke **tema ambience khusus sesuai mood yang dipilih** (setiap mood memiliki warna akor, kehangatan filter, dan karakter *shimmer* yang berbeda, dengan tempo yang tetap tenang).
  - Gunakan transisi **Fade-Out → Ganti Tema → Fade-In** agar mulus tanpa *glitch* atau bunyi nada meleset (*pitch bend*):
    1. Panggil `cancelScheduledValues(now)` + anchor `setValueAtTime(Math.max(0.0001, currentVal), now)`, lalu **fade-out** musik *default* ke `0.0001` secara halus selama **`0.6 - 0.8 detik`**.
    2. Saat volume sudah senyap (`0.0001`), ganti preset akor dan filter ke tema ambience mood yang dipilih secara bersih.
    3. Lakukan **fade-in** tema ambience mood baru tersebut secara halus selama **`1.0 - 1.2 detik`** kembali ke volume normal bersamaan dengan dimulainya sesi Breathe (dan suara hembusan napas).
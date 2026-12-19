# RUANG DZIKIR — MANDATORY AGENT INSTRUCTIONS & AUTO-VERSIONING POLICY

## 1. MANDATORY VERSIONING PROTOCOL (STRICT)

**Setiap kali agen melakukan perubahan kode (fitur baru, revisi UI, perbaikan bug, pembaruan notifikasi, optimasi, atau perubahan sekecil apapun), VERSI APLIKASI HARUS NAIK.**

Tidak boleh ada pergantian kode yang meninggalkan versi aplikasi tetap sama.

### Aturan Kenaikan Versi:
1. **Single Source of Truth**:
   - `version.json` (Format: `"version": "X.Y"`, `"semver": "X.Y.Z"`)
   - `src/config/appConfig.ts` (`APP_CHANGELOG` entri teratas dan `APP_VERSION`)
   - `package.json` (`version: "X.Y.Z"`)
   - `public/sw.js` (`CACHE_NAME = 'ruang-dzikir-cache-vX.Y'`)
2. **Pola Kenaikan**:
   - Baseline saat ini: **3.10**
   - Perubahan berikutnya: **3.11** → **3.12** → **3.13** → **3.14** dst. (atau Major seperti **4.0** jika perombakan arsitektur besar).
   - **DILARANG KERAS** mereset versi ke 1.0 / 2.0 / 3.9 atau menurunkan versi.
3. **Catat Riwayat (Changelog)**:
   - Tambahkan entri baru di array teratas `APP_CHANGELOG` di `src/config/appConfig.ts` dengan tanggal, judul pembaruan, dan poin-poin perubahan yang baru saja dilakukan.
4. **PWA Cache Busting**:
   - Pastikan `public/sw.js` `CACHE_NAME` diperbarui agar browser klien otomatis membuang cache lama dan memuat bundle terbaru.

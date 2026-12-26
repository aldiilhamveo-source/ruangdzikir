export interface UserSettings {
  userName: string;
  fontSize: 'small' | 'normal' | 'large';
  readingMode: 'lengkap' | 'arab' | 'latin' | 'arti';
}

export type ActiveTab =
  | 'beranda'
  | 'dzikir'
  | 'tasbih'
  | 'kiblat'
  | 'ruang-pribadi'
  | 'feed'
  | 'favorit'
  | 'profil'
  | 'ruang-hajat'
  | 'setelah-sholat'
  | 'yasin'
  | 'waqiah'
  | 'custom-doa'
  | 'baca-custom-doa'
  | 'riwayat-pembaruan'
  | 'amalan-malam'
  | 'pesan-developer'
  | 'editor-catatan'
  | 'ruang-hati'
  | 'qadha';

export interface ProgressState {
  sholatCount: number; // e.g. 4 dari 12
  pagiCount: number;
  petangCount: number;
}

export type NoteColor = 'cream' | 'sage' | 'lavender' | 'pink';

export interface PersonalNote {
  id: string;
  clientToken: string;
  title?: string;
  content: string;
  color: NoteColor;
  isFavorite: boolean;
  isDeleted: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteColorTheme {
  id: NoteColor;
  name: string;
  cardClass: string;
  dotClass: string;
  borderClass: string;
  bgHex: string;
  borderHex: string;
  textHex: string;
}

export const NOTE_COLORS: Record<NoteColor, NoteColorTheme> = {
  cream: {
    id: 'cream',
    name: 'Kuning Krem',
    cardClass: 'bg-[#FEFCE8] text-[#713F12] border-[#FEF08A] hover:border-[#FDE047] dark:bg-[#232014] dark:text-[#FEF08A] dark:border-[#42391C]',
    dotClass: 'bg-[#FDE047] border-[#EAB308]',
    borderClass: 'border-[#FEF08A] dark:border-[#42391C]',
    bgHex: '#FEFCE8',
    borderHex: '#FEF08A',
    textHex: '#713F12'
  },
  sage: {
    id: 'sage',
    name: 'Hijau Sage',
    cardClass: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0] hover:border-[#86EFAC] dark:bg-[#13241A] dark:text-[#BBF7D0] dark:border-[#1E4A32]',
    dotClass: 'bg-[#86EFAC] border-[#22C55E]',
    borderClass: 'border-[#BBF7D0] dark:border-[#1E4A32]',
    bgHex: '#F0FDF4',
    borderHex: '#BBF7D0',
    textHex: '#166534'
  },
  lavender: {
    id: 'lavender',
    name: 'Biru Lavender',
    cardClass: 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE] hover:border-[#A5B4FC] dark:bg-[#181B34] dark:text-[#C7D2FE] dark:border-[#2D3363]',
    dotClass: 'bg-[#A5B4FC] border-[#6366F1]',
    borderClass: 'border-[#C7D2FE] dark:border-[#2D3363]',
    bgHex: '#EEF2FF',
    borderHex: '#C7D2FE',
    textHex: '#3730A3'
  },
  pink: {
    id: 'pink',
    name: 'Pink Muda',
    cardClass: 'bg-[#FDF2F8] text-[#9D174D] border-[#FBCFE8] hover:border-[#F472B6] dark:bg-[#281520] dark:text-[#FBCFE8] dark:border-[#52223F]',
    dotClass: 'bg-[#F472B6] border-[#EC4899]',
    borderClass: 'border-[#FBCFE8] dark:border-[#52223F]',
    bgHex: '#FDF2F8',
    borderHex: '#FBCFE8',
    textHex: '#9D174D'
  }
};

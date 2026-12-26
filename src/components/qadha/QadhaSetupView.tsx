import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RotateCcw, ArrowRight } from 'lucide-react';
import {
  QADHA_PRAYERS,
  QadhaCounts,
  QadhaState,
  calculateQadhaEstimate,
} from '../../data/qadhaData';
import { GlassCard, GlassSegmentedControl, GlassToggle } from '../ui/GlassUI';

interface QadhaSetupViewProps {
  currentState: QadhaState;
  isEditingExisting: boolean;
  onSubmit: (newTarget: QadhaCounts) => void;
  onCancel?: () => void;
  onResetAll?: () => void;
}

type SetupMode = 'estimasi' | 'manual';
type BufferOption = 0 | 5 | 10;

const BUFFER_OPTIONS: { value: BufferOption; label: string }[] = [
  { value: 0, label: '0%' },
  { value: 5, label: '+5%' },
  { value: 10, label: '+10%' },
];

function parseNumericInput(raw: string, fallback = 0): number {
  if (raw.trim() === '') return fallback;
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return fallback;
  const num = parseInt(cleaned, 10);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

export const QadhaSetupView: React.FC<QadhaSetupViewProps> = ({
  currentState,
  isEditingExisting,
  onSubmit,
  onCancel,
  onResetAll,
}) => {
  const [mode, setMode] = useState<SetupMode>('estimasi');

  // Estimasi Waktu inputs
  const [yearsText, setYearsText] = useState<string>(isEditingExisting ? '' : '1');
  const [monthsText, setMonthsText] = useState<string>('');
  const [includeFemaleDeduction, setIncludeFemaleDeduction] = useState<boolean>(false);
  const [haidText, setHaidText] = useState<string>('7');
  const [nifasText, setNifasText] = useState<string>('0');
  const [bufferPercent, setBufferPercent] = useState<BufferOption>(0);

  // Manual inputs
  const [manualTexts, setManualTexts] = useState<Record<keyof QadhaCounts, string>>(() => ({
    subuh: isEditingExisting ? String(currentState.target.subuh) : '',
    dzuhur: isEditingExisting ? String(currentState.target.dzuhur) : '',
    ashar: isEditingExisting ? String(currentState.target.ashar) : '',
    maghrib: isEditingExisting ? String(currentState.target.maghrib) : '',
    isya: isEditingExisting ? String(currentState.target.isya) : '',
  }));

  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const estimate = useMemo(
    () =>
      calculateQadhaEstimate({
        years: parseNumericInput(yearsText, 0),
        months: parseNumericInput(monthsText, 0),
        includeFemaleDeduction,
        haidDaysPerMonth: parseNumericInput(haidText, 7),
        nifasDays: parseNumericInput(nifasText, 0),
        bufferPercent,
      }),
    [yearsText, monthsText, includeFemaleDeduction, haidText, nifasText, bufferPercent]
  );

  const manualTarget = useMemo<QadhaCounts>(
    () => ({
      subuh: parseNumericInput(manualTexts.subuh, 0),
      dzuhur: parseNumericInput(manualTexts.dzuhur, 0),
      ashar: parseNumericInput(manualTexts.ashar, 0),
      maghrib: parseNumericInput(manualTexts.maghrib, 0),
      isya: parseNumericInput(manualTexts.isya, 0),
    }),
    [manualTexts]
  );

  const manualTotal =
    manualTarget.subuh +
    manualTarget.dzuhur +
    manualTarget.ashar +
    manualTarget.maghrib +
    manualTarget.isya;

  const isSubmitValid = mode === 'estimasi' ? estimate.finalDays > 0 : manualTotal > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSubmitValid) return;

    if (mode === 'estimasi') {
      const days = estimate.finalDays;
      onSubmit({
        subuh: days,
        dzuhur: days,
        ashar: days,
        maghrib: days,
        isya: days,
      });
    } else {
      onSubmit(manualTarget);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 text-left pb-28">
      {/* Gentle Welcome Copy */}
      <div className="flex flex-col gap-1.5 px-1">
        <h2
          className="text-[20px] font-extrabold tracking-tight leading-snug"
          style={{ color: 'var(--text-primary)' }}
        >
          {isEditingExisting ? 'Sesuaikan Target Qadha' : 'Mari mulai dengan tenang'}
        </h2>
        <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {isEditingExisting
            ? 'Perubahan target tidak akan menghapus shalat yang sudah berhasil kamu lunasi.'
            : 'Perkirakan jumlah shalat yang perlu dicicil perlahan. Tidak perlu terburu-buru, yang terpenting adalah mulai hari ini.'}
        </p>
      </div>

      {/* Mode Switcher */}
      <GlassSegmentedControl<SetupMode>
        layoutId="qadha-setup-mode-pill"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'estimasi', label: 'Estimasi Waktu' },
          { value: 'manual', label: 'Manual' },
        ]}
      />

      <AnimatePresence mode="wait" initial={false}>
        {mode === 'estimasi' ? (
          <motion.div
            key="estimasi"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex flex-col gap-4"
          >
            {/* Duration Inputs */}
            <GlassCard radius="24px" className="p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-0.5">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Perkiraan Durasi
                </span>
                <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  Masukkan perkiraan lama shalat yang terlewat
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Tahun
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={yearsText}
                    onChange={(e) => setYearsText(e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
                    className="w-full h-12 px-4 rounded-2xl text-[16px] font-bold tabular-nums border outline-none transition-colors focus:border-[var(--primary)]"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--divider-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Bulan
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={monthsText}
                    onChange={(e) => setMonthsText(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
                    className="w-full h-12 px-4 rounded-2xl text-[16px] font-bold tabular-nums border outline-none transition-colors focus:border-[var(--primary)]"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--divider-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </label>
              </div>

              {/* Female Deduction Toggle */}
              <div
                className="pt-4 border-t flex flex-col gap-3.5"
                style={{ borderColor: 'var(--divider-color)' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-col min-w-0">
                    <span
                      className="text-[13px] font-bold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Potongan Khusus Perempuan (Haid/Nifas)
                    </span>
                    <span
                      className="text-[11.5px] leading-snug mt-0.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Otomatis kurangi hari yang tidak wajib diqadha
                    </span>
                  </div>
                  <GlassToggle
                    checked={includeFemaleDeduction}
                    onChange={() => setIncludeFemaleDeduction((v) => !v)}
                    ariaLabel="Aktifkan potongan haid dan nifas"
                  />
                </div>

                <AnimatePresence initial={false}>
                  {includeFemaleDeduction && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <label className="flex flex-col gap-1.5">
                          <span
                            className="text-[11.5px] font-semibold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Rata-rata haid / bulan (hari)
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="7"
                            value={haidText}
                            onChange={(e) =>
                              setHaidText(e.target.value.replace(/[^\d]/g, '').slice(0, 2))
                            }
                            className="w-full h-11 px-3.5 rounded-xl text-[15px] font-bold tabular-nums border outline-none transition-colors focus:border-[var(--primary)]"
                            style={{
                              background: 'var(--input-bg)',
                              borderColor: 'var(--divider-color)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </label>

                        <label className="flex flex-col gap-1.5">
                          <span
                            className="text-[11.5px] font-semibold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Total hari nifas
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="0"
                            value={nifasText}
                            onChange={(e) =>
                              setNifasText(e.target.value.replace(/[^\d]/g, '').slice(0, 3))
                            }
                            className="w-full h-11 px-3.5 rounded-xl text-[15px] font-bold tabular-nums border outline-none transition-colors focus:border-[var(--primary)]"
                            style={{
                              background: 'var(--input-bg)',
                              borderColor: 'var(--divider-color)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </label>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Safety Buffer */}
              <div
                className="pt-4 border-t flex flex-col gap-2.5"
                style={{ borderColor: 'var(--divider-color)' }}
              >
                <div className="flex flex-col">
                  <span
                    className="text-[13px] font-bold leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Tambah Cadangan Kehati-hatian
                  </span>
                  <span
                    className="text-[11.5px] leading-snug mt-0.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Opsional, agar lebih tenang bila ada perkiraan yang terlewat
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {BUFFER_OPTIONS.map((opt) => {
                    const active = bufferPercent === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setBufferPercent(opt.value)}
                        className="h-11 rounded-2xl text-[13px] font-bold tabular-nums border cursor-pointer active:scale-[0.97] transition-all"
                        style={
                          active
                            ? {
                                background: 'var(--primary-gradient)',
                                borderColor: 'transparent',
                                color: '#FFFFFF',
                                boxShadow: '0 6px 14px var(--primary-glow)',
                              }
                            : {
                                background: 'var(--input-bg)',
                                borderColor: 'var(--divider-color)',
                                color: 'var(--text-secondary)',
                              }
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </GlassCard>

            {/* Real-time Calm Preview */}
            <GlassCard radius="24px" className="p-5 flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--text-accent)' }} />
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Pratinjau Target Awal
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <span
                  className="text-[24px] font-extrabold tracking-tight tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {estimate.finalDays.toLocaleString('id-ID')}
                  <span
                    className="text-[13px] font-semibold ml-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    kali per waktu shalat
                  </span>
                </span>
              </div>

              <p className="text-[12px] leading-relaxed tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {estimate.finalDays > 0 ? (
                  <>
                    Masing-masing Subuh, Dzuhur, Ashar, Maghrib, dan Isya sebanyak{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {estimate.finalDays.toLocaleString('id-ID')}
                    </strong>{' '}
                    hari.
                    {includeFemaleDeduction && estimate.deductionDays > 0 && (
                      <> (Dikurangi {estimate.deductionDays.toLocaleString('id-ID')} hari haid/nifas.)</>
                    )}
                    {bufferPercent > 0 && estimate.bufferDays > 0 && (
                      <> (Termasuk cadangan +{estimate.bufferDays.toLocaleString('id-ID')} hari.)</>
                    )}
                  </>
                ) : (
                  'Masukkan minimal 1 bulan atau 1 tahun untuk melihat perkiraan target.'
                )}
              </p>
            </GlassCard>
          </motion.div>
        ) : (
          <motion.div
            key="manual"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex flex-col gap-4"
          >
            <GlassCard radius="24px" className="p-5 flex flex-col gap-1">
              <div className="flex flex-col gap-0.5 mb-2">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Input Manual
                </span>
                <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  Tentukan jumlah masing-masing waktu shalat secara terpisah
                </p>
              </div>

              <div className="flex flex-col divide-y" style={{ borderColor: 'var(--divider-color)' }}>
                {QADHA_PRAYERS.map((prayer) => (
                  <label
                    key={prayer.key}
                    className="py-3 flex items-center justify-between gap-3"
                    style={{ borderColor: 'var(--divider-color)' }}
                  >
                    <div className="flex flex-col min-w-0">
                      <span
                        className="text-[14px] font-bold leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {prayer.label}
                      </span>
                      <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                        {prayer.rakaat} rakaat
                      </span>
                    </div>

                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={manualTexts[prayer.key]}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^\d]/g, '').slice(0, 5);
                        setManualTexts((prev) => ({ ...prev, [prayer.key]: clean }));
                      }}
                      className="w-28 h-11 px-3.5 rounded-xl text-right text-[15px] font-bold tabular-nums border outline-none transition-colors focus:border-[var(--primary)]"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--divider-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </label>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Action */}
      <div className="flex flex-col gap-2.5 pt-1">
        <button
          type="submit"
          disabled={!isSubmitValid}
          className={`w-full h-13 rounded-2xl font-bold text-[15px] text-white flex items-center justify-center gap-2 transition-all ${
            isSubmitValid
              ? 'cursor-pointer active:scale-[0.985]'
              : 'opacity-45 cursor-not-allowed'
          }`}
          style={{
            background: 'var(--primary-gradient)',
            boxShadow: isSubmitValid ? '0 10px 22px var(--primary-glow)' : 'none',
          }}
        >
          <span>{isEditingExisting ? 'Simpan Target' : 'Mulai Langkah Pertama'}</span>
          <ArrowRight className="w-4.5 h-4.5" strokeWidth={2.3} />
        </button>

        {isEditingExisting && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full h-11 rounded-2xl font-semibold text-[13.5px] cursor-pointer active:opacity-75 transition-opacity"
            style={{ color: 'var(--text-secondary)' }}
          >
            Batal
          </button>
        )}
      </div>

      {/* Gentle Reset Section (only when already set up) */}
      {isEditingExisting && onResetAll && (
        <div
          className="mt-4 pt-5 border-t flex flex-col gap-2.5"
          style={{ borderColor: 'var(--divider-color)' }}
        >
          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="w-full min-h-[44px] px-4 rounded-2xl flex items-center justify-center gap-2 text-[12.5px] font-semibold cursor-pointer active:opacity-75 transition-opacity glass-subtle"
              style={{ color: 'var(--text-secondary)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.1} />
              <span>Atur Ulang Semua Data Qadha</span>
            </button>
          ) : (
            <GlassCard radius="20px" className="p-4 flex flex-col gap-3">
              <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                Yakin ingin mengatur ulang target, riwayat pelunasan, dan hari istiqamah dari awal?
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="h-11 rounded-xl text-[13px] font-semibold glass-subtle cursor-pointer active:scale-[0.98]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Tidak Jadi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowResetConfirm(false);
                    onResetAll();
                  }}
                  className="h-11 rounded-xl text-[13px] font-bold cursor-pointer active:scale-[0.98] border"
                  style={{
                    background: 'rgba(244, 63, 94, 0.12)',
                    borderColor: 'rgba(244, 63, 94, 0.28)',
                    color: 'rgb(225, 29, 72)',
                  }}
                >
                  Ya, Reset Data
                </button>
              </div>
            </GlassCard>
          )}
        </div>
      )}
    </form>
  );
};

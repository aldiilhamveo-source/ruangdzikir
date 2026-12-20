import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ChevronDown, Moon, BookOpen, Heart } from 'lucide-react';
import {
  AmalanMalamState,
  getStoredAmalanMalam,
  saveStoredAmalanMalam,
  getAmalanProgress,
} from '../utils/amalanMalam';
import { triggerFeedback } from '../utils/feedback';
import AppDetailHeader from './AppDetailHeader';
import { GlassCard, GlassIconBadge, GlassSegmentedControl } from './ui/GlassUI';

interface AmalanMalamViewProps {
  onBack: () => void;
  onOpenWaqiah?: () => void;
  themeColor?: 'blue' | 'pink';
}

interface NightPracticeCardProps {
  id: string;
  title: string;
  subtitle: string;
  checked: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onToggleCheck: (e?: React.MouseEvent) => void;
  doneLabel: string;
  pendingLabel: string;
  children: React.ReactNode;
}

const NightPracticeCard: React.FC<NightPracticeCardProps> = ({
  title,
  subtitle,
  checked,
  isOpen,
  onToggleOpen,
  onToggleCheck,
  doneLabel,
  pendingLabel,
  children,
}) => {
  return (
    <GlassCard radius="22px" className="overflow-hidden transition-all">
      <div
        onClick={onToggleOpen}
        className="p-4 flex items-center justify-between cursor-pointer active:opacity-80 transition-opacity select-none gap-3"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={(e) => onToggleCheck(e)}
            aria-label={`Tandai ${title} selesai`}
            className="w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-90"
            style={{
              background: checked ? 'var(--primary-gradient)' : 'var(--glass-bg-subtle)',
              borderColor: checked ? 'transparent' : 'var(--glass-border-accent)',
              color: '#ffffff',
            }}
          >
            {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
          </button>

          <div className="flex flex-col min-w-0 text-left">
            <span
              className={`text-[14px] font-bold leading-snug transition-opacity ${
                checked ? 'line-through opacity-65' : ''
              }`}
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </span>
            <span className="text-[11px] font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {subtitle}
            </span>
          </div>
        </div>

        <ChevronDown
          className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[var(--text-accent)]' : 'text-[var(--text-muted)]'
          }`}
          strokeWidth={2.2}
        />
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden border-t"
            style={{ borderColor: 'var(--divider-color)' }}
          >
            <div
              className="p-4 flex flex-col gap-3.5 text-left"
              style={{ background: 'var(--glass-bg-subtle)' }}
            >
              {children}

              <button
                type="button"
                onClick={() => onToggleCheck()}
                className="w-full h-10 px-4 rounded-xl font-bold text-[12px] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] border"
                style={
                  checked
                    ? {
                        background: 'rgba(16, 185, 129, 0.14)',
                        borderColor: 'rgba(16, 185, 129, 0.35)',
                        color: 'rgb(16, 185, 129)',
                      }
                    : {
                        background: 'var(--glass-bg-elevated)',
                        borderColor: 'var(--glass-border)',
                        color: 'var(--text-primary)',
                      }
                }
              >
                <span
                  className="w-4 h-4 rounded-md flex items-center justify-center border"
                  style={
                    checked
                      ? {
                          background: 'rgb(16, 185, 129)',
                          borderColor: 'rgb(16, 185, 129)',
                          color: '#ffffff',
                        }
                      : {
                          borderColor: 'var(--glass-border-accent)',
                        }
                  }
                >
                  {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
                <span>{checked ? doneLabel : pendingLabel}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
};

interface ArabicBlockProps {
  label: string;
  arabic: string;
  latin: string;
  translation?: string;
}

const ArabicNiatBlock: React.FC<ArabicBlockProps> = ({ label, arabic, latin, translation }) => (
  <div className="flex flex-col gap-2">
    <span className="text-[10px] font-extrabold uppercase tracking-[0.12em]" style={{ color: 'var(--text-accent)' }}>
      {label}
    </span>
    <div
      className="p-3.5 rounded-[16px] border text-right"
      style={{
        background: 'var(--glass-bg-elevated)',
        borderColor: 'var(--divider-color)',
      }}
    >
      <p className="font-arabic text-[21px] leading-loose text-[var(--text-primary)]" dir="rtl">
        {arabic}
      </p>
    </div>
    <p className="text-[12.5px] italic leading-relaxed px-0.5" style={{ color: 'var(--text-primary)' }}>
      {latin}
    </p>
    {translation && (
      <div
        className="p-3 rounded-[14px] border"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--divider-color)',
        }}
      >
        <p className="text-[12px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {translation}
        </p>
      </div>
    )}
  </div>
);

export const AmalanMalamView: React.FC<AmalanMalamViewProps> = ({
  onBack,
  onOpenWaqiah,
}) => {
  const [state, setState] = useState<AmalanMalamState>(() => getStoredAmalanMalam());
  const [activeAccordion, setActiveAccordion] = useState<string | null>(null);

  const toggleAccordion = (id: string) => {
    setActiveAccordion((prev) => (prev === id ? null : id));
    triggerFeedback('tap');
  };

  const toggleItem = (key: keyof AmalanMalamState['items'], e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setState((prev) => {
      const nextVal = !prev.items[key];
      const updated: AmalanMalamState = {
        ...prev,
        items: {
          ...prev.items,
          [key]: nextVal,
        },
      };
      saveStoredAmalanMalam(updated);
      const nextProgress = getAmalanProgress(updated);
      if (nextVal && nextProgress.isAllDone) {
        triggerFeedback('complete');
      } else {
        triggerFeedback('tap');
      }
      return updated;
    });
  };

  const setWitirRakaat = (rakaat: 1 | 3) => {
    setState((prev) => {
      const updated: AmalanMalamState = {
        ...prev,
        witirRakaat: rakaat,
      };
      saveStoredAmalanMalam(updated);
      triggerFeedback('tap');
      return updated;
    });
  };

  const progress = getAmalanProgress(state);
  const pct = Math.round((progress.completedCount / progress.total) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative z-40 bg-transparent"
    >
      <AppDetailHeader
        title="Amalan Malam"
        subtitle="Rutinitas Malam hingga Subuh"
        onBack={onBack}
        rightAction={
          <GlassIconBadge size="sm">
            <Moon className="w-4 h-4" strokeWidth={2} />
          </GlassIconBadge>
        }
      />

      <div className="flex-1 overflow-y-auto overscroll-y-contain px-5 md:px-8 py-4 scrollbar-none">
        <div className="w-full max-w-3xl mx-auto flex flex-col gap-5 pb-32 text-left">
          {/* Progress Card */}
          <GlassCard radius="24px" className="p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--text-accent)' }}>
                  Progres Malam Ini
                </span>
                <span className="text-[18px] font-extrabold mt-0.5 tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {progress.completedCount} / {progress.total} selesai
                </span>
              </div>

              <span
                className="text-[12px] font-extrabold px-3 py-1 rounded-full border tabular-nums"
                style={
                  progress.isAllDone
                    ? {
                        background: 'rgba(16, 185, 129, 0.14)',
                        borderColor: 'rgba(16, 185, 129, 0.3)',
                        color: 'rgb(16, 185, 129)',
                      }
                    : {
                        background: 'var(--primary-soft)',
                        borderColor: 'var(--glass-border-accent)',
                        color: 'var(--text-accent)',
                      }
                }
              >
                {pct}%
              </span>
            </div>

            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--primary-soft)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: progress.isAllDone ? 'rgb(16, 185, 129)' : 'var(--primary-gradient)',
                }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 90, damping: 18 }}
              />
            </div>

            {progress.isAllDone && (
              <div
                className="p-3 rounded-2xl border flex items-center gap-3"
                style={{
                  background: 'rgba(16, 185, 129, 0.12)',
                  borderColor: 'rgba(16, 185, 129, 0.28)',
                }}
              >
                <div className="w-7 h-7 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" strokeWidth={2.8} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-extrabold text-emerald-600 dark:text-emerald-300 leading-tight">
                    Alhamdulillah
                  </span>
                  <span className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 font-medium">
                    Rutinitas malam ini telah selesai.
                  </span>
                </div>
              </div>
            )}
          </GlassCard>

          {/* SECTION 1: Sebelum Tidur */}
          <div className="flex flex-col gap-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] px-1" style={{ color: 'var(--text-secondary)' }}>
              Sebelum Tidur
            </span>

            <NightPracticeCard
              id="sholatTaubat"
              title="Sholat Taubat"
              subtitle="2 rakaat"
              checked={state.items.sholatTaubat}
              isOpen={activeAccordion === 'sholatTaubat'}
              onToggleOpen={() => toggleAccordion('sholatTaubat')}
              onToggleCheck={(e) => toggleItem('sholatTaubat', e)}
              doneLabel="Sudah dikerjakan"
              pendingLabel="Tandai sudah dikerjakan"
            >
              <ArabicNiatBlock
                label="Niat Sholat Taubat"
                arabic="أُصَلِّي سُنَّةَ التَّوْبَةِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى"
                latin="Ushallī sunnatat-taubati rak‘ataini lillāhi ta‘ālā."
              />
              <div className="flex flex-col gap-1 text-[12px] border-t pt-2.5" style={{ borderColor: 'var(--divider-color)', color: 'var(--text-secondary)' }}>
                <div>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Jumlah rakaat: </span>
                  2 rakaat
                </div>
                <p className="leading-relaxed mt-0.5">
                  Niat untuk melaksanakan sholat sunnah taubat. Persiapkan diri untuk beribadah di malam hari dan niatkan untuk bangun.
                </p>
              </div>
            </NightPracticeCard>
          </div>

          {/* SECTION 2: 03.00 · Bangun Malam */}
          <div className="flex flex-col gap-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] px-1" style={{ color: 'var(--text-secondary)' }}>
              03.00 · Bangun Malam
            </span>

            <div className="flex flex-col gap-2.5">
              <NightPracticeCard
                id="bangunWudhu"
                title="Bangun dan berwudhu"
                subtitle="03.00 · Qiyamullail"
                checked={state.items.bangunWudhu}
                isOpen={activeAccordion === 'bangunWudhu'}
                onToggleOpen={() => toggleAccordion('bangunWudhu')}
                onToggleCheck={(e) => toggleItem('bangunWudhu', e)}
                doneLabel="Sudah bangun & berwudhu"
                pendingLabel="Tandai sudah bangun & berwudhu"
              >
                <p className="text-[12px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Bangun di sepertiga malam terakhir, mencuci muka dan menggosok gigi, lalu mengambil wudhu dengan tertib dan sempurna sebelum memulai sholat malam.
                </p>
                <div className="border-t pt-2.5" style={{ borderColor: 'var(--divider-color)' }}>
                  <ArabicNiatBlock
                    label="Doa Setelah Wudhu"
                    arabic="أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ"
                    latin="Asyhadu allā ilāha illallāhu waḥdahū lā syarīka lah, wa asyhadu anna Muḥammadan ‘abduhū wa rasūluh."
                  />
                </div>
              </NightPracticeCard>

              <NightPracticeCard
                id="tahajud"
                title="Tahajud — 4 rakaat"
                subtitle="Target malam ini: 4 rakaat"
                checked={state.items.tahajud}
                isOpen={activeAccordion === 'tahajud'}
                onToggleOpen={() => toggleAccordion('tahajud')}
                onToggleCheck={(e) => toggleItem('tahajud', e)}
                doneLabel="Tahajud selesai"
                pendingLabel="Tandai Tahajud selesai"
              >
                <ArabicNiatBlock
                  label="Niat Sholat Tahajud"
                  arabic="أُصَلِّي سُنَّةَ التَّهَجُّدِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى"
                  latin="Ushallī sunnatat-tahajjudi rak‘ataini lillāhi ta‘ālā."
                />
                <div className="flex flex-col gap-1 text-[12px] border-t pt-2.5" style={{ borderColor: 'var(--divider-color)', color: 'var(--text-secondary)' }}>
                  <div>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Jumlah rakaat: </span>
                    2 rakaat (atau dapat dikerjakan lebih dari 2 rakaat)
                  </div>
                  <div>
                    <span className="font-bold" style={{ color: 'var(--text-accent)' }}>Target malam ini: </span>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>4 rakaat (2 salam)</span>
                  </div>
                </div>
              </NightPracticeCard>

              <NightPracticeCard
                id="hajat"
                title="Hajat — 2 rakaat"
                subtitle="2 rakaat"
                checked={state.items.hajat}
                isOpen={activeAccordion === 'hajat'}
                onToggleOpen={() => toggleAccordion('hajat')}
                onToggleCheck={(e) => toggleItem('hajat', e)}
                doneLabel="Hajat selesai"
                pendingLabel="Tandai Hajat selesai"
              >
                <ArabicNiatBlock
                  label="Niat Sholat Hajat"
                  arabic="أُصَلِّي سُنَّةَ الْحَاجَةِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى"
                  latin="Ushallī sunnatal-ḥājati rak‘ataini lillāhi ta‘ālā."
                />
                <div className="text-[12px] border-t pt-2.5" style={{ borderColor: 'var(--divider-color)', color: 'var(--text-secondary)' }}>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Jumlah rakaat: </span>
                  2 rakaat
                </div>
              </NightPracticeCard>

              <NightPracticeCard
                id="witir"
                title={`Witir — ${state.witirRakaat} rakaat`}
                subtitle={`Target: ${state.witirRakaat} rakaat`}
                checked={state.items.witir}
                isOpen={activeAccordion === 'witir'}
                onToggleOpen={() => toggleAccordion('witir')}
                onToggleCheck={(e) => toggleItem('witir', e)}
                doneLabel="Witir selesai"
                pendingLabel="Tandai Witir selesai"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.12em]" style={{ color: 'var(--text-accent)' }}>
                      Pilih Jumlah Rakaat Witir
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                      {state.witirRakaat} rakaat
                    </span>
                  </div>
                  <GlassSegmentedControl
                    options={[
                      { value: '1', label: '1 Rakaat' },
                      { value: '3', label: '3 Rakaat' },
                    ]}
                    value={String(state.witirRakaat)}
                    onChange={(v) => setWitirRakaat(v === '1' ? 1 : 3)}
                  />
                </div>

                <div className="border-t pt-2.5" style={{ borderColor: 'var(--divider-color)' }}>
                  <ArabicNiatBlock
                    label={`Niat Sholat Witir (${state.witirRakaat} rakaat)`}
                    arabic={
                      state.witirRakaat === 1
                        ? 'أُصَلِّي سُنَّةَ الْوِتْرِ رَكْعَةً لِلَّهِ تَعَالَى'
                        : 'أُصَلِّي سُنَّةَ الْوِتْرِ ثَلَاثَ رَكَعَاتٍ لِلَّهِ تَعَالَى'
                    }
                    latin={
                      state.witirRakaat === 1
                        ? 'Ushallī sunnatal-witri rak‘atan lillāhi ta‘ālā.'
                        : 'Ushallī sunnatal-witri thalātha raka‘ātin lillāhi ta‘ālā.'
                    }
                  />
                </div>

                <div className="text-[12px] border-t pt-2.5" style={{ borderColor: 'var(--divider-color)', color: 'var(--text-secondary)' }}>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Jumlah rakaat: </span>
                  rakaat ganjil (1 atau 3 rakaat)
                </div>
              </NightPracticeCard>
            </div>
          </div>

          {/* SECTION 3: Menjelang Subuh */}
          <div className="flex flex-col gap-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] px-1" style={{ color: 'var(--text-secondary)' }}>
              Menjelang Subuh
            </span>

            <NightPracticeCard
              id="qobliyahSubuh"
              title="Qobliyah Subuh"
              subtitle="2 rakaat sebelum Subuh"
              checked={state.items.qobliyahSubuh}
              isOpen={activeAccordion === 'qobliyahSubuh'}
              onToggleOpen={() => toggleAccordion('qobliyahSubuh')}
              onToggleCheck={(e) => toggleItem('qobliyahSubuh', e)}
              doneLabel="Qobliyah Subuh selesai"
              pendingLabel="Tandai Qobliyah Subuh selesai"
            >
              <ArabicNiatBlock
                label="Niat Qobliyah Subuh (Sholat Fajar)"
                arabic="أُصَلِّي سُنَّةَ الْفَجْرِ رَكْعَتَيْنِ لِلَّهِ تَعَالَى"
                latin="Ushallī sunnatal-fajri rak‘ataini lillāhi ta‘ālā."
              />
              <div className="flex flex-col gap-1 text-[12px] border-t pt-2.5" style={{ borderColor: 'var(--divider-color)', color: 'var(--text-secondary)' }}>
                <div>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Jumlah rakaat: </span>
                  2 rakaat sebelum Sholat Subuh
                </div>
                <p className="leading-relaxed mt-0.5">
                  Dua rakaat fajar (qobliyah subuh) lebih baik dari dunia dan seisinya (HR. Muslim).
                </p>
              </div>
            </NightPracticeCard>
          </div>

          {/* SECTION 4: Waktu Subuh */}
          <div className="flex flex-col gap-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] px-1" style={{ color: 'var(--text-secondary)' }}>
              Waktu Subuh
            </span>

            <div className="flex flex-col gap-2.5">
              <NightPracticeCard
                id="sholatSubuh"
                title="Sholat Subuh"
                subtitle="2 rakaat fardhu"
                checked={state.items.sholatSubuh}
                isOpen={activeAccordion === 'sholatSubuh'}
                onToggleOpen={() => toggleAccordion('sholatSubuh')}
                onToggleCheck={(e) => toggleItem('sholatSubuh', e)}
                doneLabel="Sholat Subuh selesai"
                pendingLabel="Tandai Sholat Subuh selesai"
              >
                <ArabicNiatBlock
                  label="Niat Sholat Subuh"
                  arabic="أُصَلِّي فَرْضَ الصُّبْحِ رَكْعَتَيْنِ مُسْتَقْبِلَ الْقِبْلَةِ أَدَاءً لِلَّهِ تَعَالَى"
                  latin="Ushallī fardhash-shubḥi rak‘ataini mustaqbilal-qiblati adā’an lillāhi ta‘ālā."
                />
                <div className="text-[12px] border-t pt-2.5" style={{ borderColor: 'var(--divider-color)', color: 'var(--text-secondary)' }}>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Jumlah rakaat: </span>
                  2 rakaat
                </div>
              </NightPracticeCard>

              <NightPracticeCard
                id="ayat1000Dinar"
                title="Ayat 1000 Dinar"
                subtitle="QS. At-Talaq: 2–3"
                checked={state.items.ayat1000Dinar}
                isOpen={activeAccordion === 'ayat1000Dinar'}
                onToggleOpen={() => toggleAccordion('ayat1000Dinar')}
                onToggleCheck={(e) => toggleItem('ayat1000Dinar', e)}
                doneLabel="Sudah dibaca"
                pendingLabel="Tandai sudah dibaca"
              >
                <ArabicNiatBlock
                  label="QS. At-Talaq: 2–3"
                  arabic="وَمَنْ يَّتَّقِ اللّٰهَ يَجْعَلْ لَّهٗ مَخْرَجًا ۙ وَّيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۗ وَمَنْ يَّتَوَكَّلْ عَلَى اللّٰهِ فَهُوَ حَسْبُهٗ ۗ اِنَّ اللّٰهَ بَالِغُ اَمْرِهٖ ۗ قَدْ جَعَلَ اللّٰهُ لِكُلِّ شَيْءٍ قَدْرًا"
                  latin="Wa may yattaqillāha yaj‘al lahū makhrajā(n). Wa yarzuqhu min ḥaithu lā yaḥtasib(u), wa may yatawakkal ‘alallāhi fahuwa ḥasbuh(ū), innallāha bāligu amrih(ī), qad ja‘alallāhu likulli syai'in qadrā(n)."
                  translation='"Barangsiapa bertakwa kepada Allah niscaya Dia akan membukakan jalan keluar baginya, dan Dia memberinya rezeki dari arah yang tiada disangka-sangkanya. Dan barangsiapa yang bertawakal kepada Allah niscaya Allah akan mencukupkan (keperluan)nya. Sesungguhnya Allah melaksanakan urusan yang (dikehendaki)-Nya. Sesungguhnya Allah telah mengadakan ketentuan bagi tiap-tiap sesuatu."'
                />
              </NightPracticeCard>

              <NightPracticeCard
                id="surahWaqiah"
                title="Surah Al-Waqi'ah"
                subtitle="QS. Al-Waqi'ah (56)"
                checked={state.items.surahWaqiah}
                isOpen={activeAccordion === 'surahWaqiah'}
                onToggleOpen={() => toggleAccordion('surahWaqiah')}
                onToggleCheck={(e) => toggleItem('surahWaqiah', e)}
                doneLabel="Sudah dibaca"
                pendingLabel="Tandai sudah dibaca"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.12em]" style={{ color: 'var(--text-accent)' }}>
                    QS. Al-Waqi'ah
                  </span>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    96 Ayat
                  </span>
                </div>

                <p className="text-[12px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Surah ke-56 dalam Al-Qur'an. Memiliki keutamaan agung untuk memohon kelapangan rezeki, ketenangan jiwa, dan perlindungan dari kefakiran.
                </p>

                {onOpenWaqiah && (
                  <button
                    type="button"
                    onClick={onOpenWaqiah}
                    className="w-full h-10 px-4 rounded-xl font-bold text-[12px] bg-gradient-blue-active text-white shadow-glow-blue border border-white/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" strokeWidth={2} />
                    <span>Buka Bacaan Surah Al-Waqi'ah</span>
                  </button>
                )}
              </NightPracticeCard>
            </div>
          </div>

          {/* SECTION 5: Pesan Penutup */}
          <GlassCard radius="24px" className="p-5 flex flex-col gap-3 mt-1">
            <div className="flex items-center gap-3">
              <GlassIconBadge size="sm">
                <Heart className="w-4 h-4" strokeWidth={2} />
              </GlassIconBadge>
              <h4 className="text-[14px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Assalamu'alaikum, sahabat.
              </h4>
            </div>

            <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Mari membiasakan sholat 5 waktu tepat waktu, sholat Taubat sebelum tidur, lalu bangun sekitar pukul 03.00 untuk beribadah.
            </p>

            <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Tahajud 4 rakaat, Hajat 2 rakaat, kemudian Witir dengan jumlah rakaat ganjil. Setelah itu lanjutkan dengan Qobliyah Subuh, Sholat Subuh, Ayat 1000 Dinar, dan Surah Al-Waqi'ah.
            </p>

            <div className="pt-2.5 border-t" style={{ borderColor: 'var(--divider-color)' }}>
              <p className="text-[12.5px] font-bold leading-relaxed" style={{ color: 'var(--text-accent)' }}>
                Jalani dengan istiqamah dan lihat bagaimana Allah menenangkan serta mempermudah langkahmu.
              </p>
            </div>
          </GlassCard>
        </div>
      </div>
    </motion.div>
  );
};

export default AmalanMalamView;

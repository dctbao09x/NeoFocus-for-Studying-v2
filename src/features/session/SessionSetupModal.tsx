import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Target, Zap, Clock, X, ChevronRight } from 'lucide-react';
import { useStore } from '../../store';

const SUBJECTS = ['Mathematics', 'Physics', 'AI Engineering', 'English', 'Robotics', 'Chemistry', 'History', 'Custom'];
const DIFFICULTIES = ['Bình Thường', 'Khó', 'Rất Khó'] as const;
type Difficulty = typeof DIFFICULTIES[number];

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  'Bình Thường': 'border-[var(--bronze)]/30 bg-[var(--bronze)]/10 text-[var(--gold)]',
  'Khó': 'border-[var(--ember)]/40 bg-[var(--ember)]/10 text-[var(--ember-bright)]',
  'Rất Khó': 'border-red-600/40 bg-red-600/10 text-red-500',
};

interface SessionSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStart: () => void;
}

export function SessionSetupModal({ isOpen, onClose, onStart }: SessionSetupModalProps) {
  const {
    currentSubject, setCurrentSubject,
    sessionObjective, setSessionObjective,
    config,
  } = useStore();

  const [customSubject, setCustomSubject] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Bình Thường');
  const [estimatedBlocks, setEstimatedBlocks] = useState(2);
  const [useCustom, setUseCustom] = useState(false);

  const displaySubject = useCustom ? customSubject : (currentSubject ?? '');
  const canStart = displaySubject.trim().length > 0 && (sessionObjective ?? '').trim().length > 0;

  const handleStart = () => {
    if (!canStart) return;
    if (useCustom) setCurrentSubject(customSubject.trim() || null);
    onStart();
    onClose();
  };

  const handleSubjectSelect = (s: string) => {
    if (s === 'Custom') {
      setUseCustom(true);
    } else {
      setUseCustom(false);
      setCurrentSubject(s);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center">
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className="cmd-panel relative w-full max-w-lg p-0"
            initial={{ opacity: 0, y: 60, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--bronze)]/40 px-6 py-5 bg-black/20">
              <div className="flex items-center gap-3">
                <Star size={16} className="text-[var(--bronze-bright)]" />
                <div>
                  <div className="font-pixel text-[10px] uppercase tracking-widest text-[var(--bronze-bright)]">
                    Lệnh Chiến Dịch
                  </div>
                  <div className="mt-1 text-2xl font-bold leading-none text-[var(--gold-bright)]" style={{ textShadow: '0 0 8px rgba(240,160,48,0.3)' }}>Khởi Tạo Phiên Tập Trung</div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="cmd-icon-btn z-10"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-5 p-5 relative z-10">
              {/* Subject Grid */}
              <div>
                <label className="mb-3 flex items-center gap-2 font-pixel text-[9px] uppercase tracking-widest text-[var(--gold)]/60">
                  <Target size={12} /> Môn Học <span className="text-[var(--ember)]">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {SUBJECTS.map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSubjectSelect(s)}
                      className={`border px-1 py-2 text-center font-pixel text-[8px] sm:text-[9px] uppercase tracking-wider transition-all break-words
                        ${(useCustom && s === 'Custom') || (!useCustom && currentSubject === s)
                          ? 'border-[var(--bronze-bright)] bg-[var(--bronze)]/20 text-[var(--gold-bright)] shadow-[inset_0_1px_4px_rgba(200,134,42,0.3)]'
                          : 'border-[var(--bronze)]/30 bg-black/40 text-[var(--gold)]/50 hover:border-[var(--bronze)]/70 hover:text-[var(--gold)]'
                        }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {useCustom && (
                  <motion.input
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="Nhập tên môn học…"
                    className="mt-2 w-full border-2 border-[var(--bronze)]/50 bg-black/60 px-3 py-2.5 text-xl text-[var(--gold-bright)] outline-none placeholder:text-[var(--gold)]/30 focus:border-[var(--bronze-bright)]"
                    autoFocus
                  />
                )}
              </div>

              {/* Objective */}
              <div>
                <label className="mb-3 flex items-center gap-2 font-pixel text-[9px] uppercase tracking-widest text-[var(--gold)]/60">
                  <Zap size={12} /> Mục Tiêu <span className="text-[var(--ember)]">*</span>
                </label>
                <textarea
                  value={sessionObjective ?? ''}
                  onChange={(e) => setSessionObjective(e.target.value || null)}
                  placeholder="Phiên này cần hoàn thành gì?"
                  rows={2}
                  className="w-full resize-none border border-[var(--bronze)]/30 bg-black/40 px-4 py-3 text-[18px] leading-snug text-[var(--gold)] outline-none placeholder:text-[var(--gold)]/30 focus:border-[var(--bronze-bright)] transition-colors"
                />
              </div>

              {/* Difficulty + Estimated Blocks */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block font-pixel text-[9px] uppercase tracking-widest text-[var(--gold)]/60">
                    Mức Độ
                  </label>
                  <div className="flex border border-[var(--bronze)]/30 bg-black/40">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`flex-1 border-r border-[var(--bronze)]/20 py-2 px-1 text-center font-pixel text-[7px] sm:text-[8px] uppercase tracking-wider transition-all last:border-r-0 ${
                          difficulty === d ? DIFFICULTY_COLORS[d] : 'border-transparent text-[var(--gold)]/40 hover:text-[var(--gold)]/80'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-1 font-pixel text-[9px] uppercase tracking-widest text-[var(--gold)]/60">
                    <Clock size={11} /> Ước Tính
                  </label>
                  <div className="flex h-[38px] items-center justify-between border border-[var(--bronze)]/30 bg-black/40 px-4">
                    <button
                      onClick={() => setEstimatedBlocks(Math.max(1, estimatedBlocks - 1))}
                      className="text-2xl text-[var(--gold)]/40 hover:text-[var(--bronze-bright)] transition-colors"
                    >
                      −
                    </button>
                    <span className="text-2xl font-bold text-[var(--gold-bright)]">{estimatedBlocks}</span>
                    <button
                      onClick={() => setEstimatedBlocks(estimatedBlocks + 1)}
                      className="text-2xl text-[var(--gold)]/40 hover:text-[var(--bronze-bright)] transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Estimated time */}
              <div className="border border-dashed border-[var(--bronze)]/30 bg-black/20 px-4 py-2.5 text-center text-[16px] text-[var(--gold)]/60">
                Ước tính {estimatedBlocks * Math.floor(config.pomodoro / 60)} phút tập trung
              </div>
            </div>

            {/* Start Button */}
            <div className="border-t border-[var(--bronze)]/40 p-6 bg-black/30 relative z-10">
              <motion.button
                onClick={handleStart}
                disabled={!canStart}
                className={`group flex w-full items-center justify-between border px-6 py-4 font-pixel text-[11px] uppercase tracking-widest transition-all
                  ${canStart
                    ? 'border-[var(--bronze-bright)] bg-[var(--bronze)]/20 text-[var(--gold-bright)] shadow-[0_4px_12px_rgba(200,100,20,0.15)] hover:bg-[var(--bronze)]/30'
                    : 'cursor-not-allowed border-[var(--bronze)]/20 bg-black/20 text-[var(--gold)]/30'
                  }`}
                whileTap={canStart ? { scale: 0.98 } : {}}
              >
                <span className="font-bold">
                  {canStart ? 'Bắt Đầu Chiến Dịch' : 'Cần Môn Học + Mục Tiêu'}
                </span>
                <ChevronRight size={18} className={`transition-transform ${canStart ? 'group-hover:translate-x-1' : ''}`} />
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

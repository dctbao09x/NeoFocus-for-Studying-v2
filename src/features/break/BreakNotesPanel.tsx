import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, CheckSquare, Square } from 'lucide-react';
import { useStore } from '../../store';

interface BreakNotesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Parse simple `[ ]` / `[x]` checklist lines from markdown text */
function parseChecklist(text: string): Array<{ type: 'check'; done: boolean; text: string; index: number } | { type: 'text'; text: string; index: number }> {
  return text.split('\n').map((line, i) => {
    const match = line.match(/^\[( |x)\] (.*)$/i);
    if (match) return { type: 'check' as const, done: match[1].toLowerCase() === 'x', text: match[2], index: i };
    return { type: 'text' as const, text: line, index: i };
  });
}

function toggleCheckline(text: string, lineIndex: number): string {
  const lines = text.split('\n');
  const line = lines[lineIndex];
  const match = line.match(/^\[( |x)\] (.*)$/i);
  if (match) {
    lines[lineIndex] = match[1] === ' ' ? `[x] ${match[2]}` : `[ ] ${match[2]}`;
  }
  return lines.join('\n');
}

export function BreakNotesPanel({ isOpen, onClose }: BreakNotesPanelProps) {
  const { breakNotes, setBreakNotes } = useStore();
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Autosave with debounce
  const handleChange = useCallback((value: string) => {
    setBreakNotes(value);
  }, [setBreakNotes]);

  // Focus textarea when opened in write mode
  useEffect(() => {
    if (isOpen && mode === 'write') {
      setTimeout(() => textareaRef.current?.focus(), 300);
    }
  }, [isOpen, mode]);

  const addCheckItem = () => {
    const newItem = `\n[ ] `;
    setBreakNotes(breakNotes + newItem);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.selectionStart = textareaRef.current.value.length;
        textareaRef.current.selectionEnd = textareaRef.current.value.length;
      }
    }, 50);
  };

  const toggleCheck = (lineIndex: number) => {
    setBreakNotes(toggleCheckline(breakNotes, lineIndex));
  };

  const parsed = parseChecklist(breakNotes);
  const totalChecks = parsed.filter((l) => l.type === 'check').length;
  const doneChecks = parsed.filter((l) => l.type === 'check' && l.done).length;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="pointer-events-auto fixed bottom-6 right-4 z-50 w-[min(92vw,380px)]"
          initial={{ opacity: 0, y: 40, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          drag
          dragMomentum={false}
        >
          {/* Notebook frame */}
          <div className="cmd-panel p-0 overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.8)] border-2 border-[var(--bronze-mid)]">
            {/* Notebook page */}
            <div className="relative min-h-[460px] bg-[var(--mahogany)] flex flex-col">
              {/* Header binding style */}
              <div className="flex items-center gap-3 border-b-2 border-[var(--bronze)] bg-gradient-to-r from-[var(--panel-dark)] to-[var(--panel-mid)] px-4 py-3">
                <BookOpen size={16} className="text-[var(--gold-dim)]" />
                <span className="font-pixel text-[11px] uppercase tracking-[0.2em] text-[var(--gold)]">Ghi Chú Chiến Trường</span>
              </div>

              {/* Toolbar */}
              <div className="flex items-center justify-between border-b border-[var(--deep-red)]/10 px-4 py-2">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setMode('write')}
                    className={`px-4 py-1.5 font-pixel text-[9px] uppercase tracking-wider transition-all border ${mode === 'write' ? 'bg-[var(--bronze-mid)] text-white border-[var(--bronze-bright)]' : 'text-[var(--gold-dim)] border-transparent hover:text-[var(--gold)]'}`}
                  >
                    Viết
                  </button>
                  <button
                    onClick={() => setMode('preview')}
                    className={`px-4 py-1.5 font-pixel text-[9px] uppercase tracking-wider transition-all border ${mode === 'preview' ? 'bg-[var(--bronze-mid)] text-white border-[var(--bronze-bright)]' : 'text-[var(--gold-dim)] border-transparent hover:text-[var(--gold)]'}`}
                  >
                    Xem
                  </button>
                  <button
                    onClick={addCheckItem}
                    className="flex items-center gap-2 px-4 py-1.5 font-pixel text-[9px] uppercase tracking-wider text-[var(--gold-dim)] hover:text-[var(--gold)] transition-all border border-transparent hover:border-[var(--bronze)]/30 ml-2"
                  >
                    <CheckSquare size={12} />
                    + Việc
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {totalChecks > 0 && (
                    <span className="font-pixel text-[8px] text-[var(--paper-ink)]/40">{doneChecks}/{totalChecks}</span>
                  )}
                  <button
                    onClick={onClose}
                    className="text-[var(--paper-ink)]/30 hover:text-[var(--deep-red)] transition-colors"
                    aria-label="Close notes"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Content area - Opaque Paper Aesthetic */}
              <div className="relative flex-1 bg-[#f4e7d3] shadow-[inset_0_2px_10px_rgba(0,0,0,0.15)] m-1 border border-[#d8c8a8]">
                {/* Ruled lines */}
                <div className="pointer-events-none absolute inset-0 px-6 py-4">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <div
                      key={i}
                      className="border-b border-[#d8c8a8]"
                      style={{ height: 32 }}
                    />
                  ))}
                </div>

                {mode === 'write' ? (
                  <textarea
                    ref={textareaRef}
                    value={breakNotes}
                    onChange={(e) => handleChange(e.target.value)}
                    className="relative z-10 h-full min-h-[380px] w-full resize-none bg-transparent px-6 py-4 font-serif text-[18px] leading-[32px] text-[#3b2110] outline-none placeholder:text-[#3b2110]/20"
                    placeholder={'Ghi chú suy nghĩ...\n[ ] Thêm công việc\n[ ] Uống nước'}
                    style={{ lineHeight: '32px' }}
                  />
                ) : (
                  <div className="relative z-10 min-h-[380px] px-6 py-4 space-y-0">
                    {parsed.map((line) =>
                      line.type === 'check' ? (
                        <button
                          key={line.index}
                          onClick={() => toggleCheck(line.index)}
                          className="flex w-full items-center gap-4 text-left border-b border-[#d8c8a8]/50"
                          style={{ minHeight: 32, lineHeight: '32px' }}
                        >
                          {line.done ? (
                            <CheckSquare size={18} className="shrink-0 text-[#8b2b1f]" />
                          ) : (
                            <Square size={18} className="shrink-0 text-[#3b2110]/30" />
                          )}
                          <span className={`font-serif text-[18px] ${line.done ? 'text-[#3b2110]/40 line-through' : 'text-[#3b2110]'}`}>
                            {line.text}
                          </span>
                        </button>
                      ) : (
                        <div
                          key={line.index}
                          className="font-serif text-[18px] text-[#3b2110] border-b border-[#d8c8a8]/50"
                          style={{ minHeight: 32, lineHeight: '32px' }}
                        >
                          {line.text || '\u00A0'}
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="border-t border-dashed border-[var(--deep-red)]/10 px-4 py-2 text-center font-pixel text-[8px] uppercase tracking-widest text-[var(--paper-ink)]/30">
                Lưu trữ · Kéo để di chuyển
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

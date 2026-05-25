import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import type { Task } from '../../types';

interface QuestBoardProps {
  tasks: Task[];
  currentSubject: string | null;
  sessionObjective: string | null;
  newQuest: string;
  setNewQuest: (v: string) => void;
  addQuest: () => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
}

export function QuestBoard({
  tasks, currentSubject, sessionObjective,
  newQuest, setNewQuest, addQuest, toggleTask, deleteTask,
}: QuestBoardProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');

  const filtered = tasks.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'done') return t.completed;
    return true;
  });

  const activeCount = tasks.filter((t) => !t.completed).length;
  const doneCount   = tasks.filter((t) =>  t.completed).length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <div style={{ width: '100%' }}>
      {/* ── HEADER ── */}
      <div className="cmd-section-label">◈ Nhiệm Vụ</div>

      {currentSubject && (
        <div className="mb-2 border-l-2 border-[var(--bronze-bright)] pl-3">
          <div
            className="font-pixel text-[9px] uppercase tracking-widest"
            style={{ color: 'rgba(200,134,42,0.5)' }}
          >Chiến Dịch</div>
          <div style={{ fontFamily: 'VT323', fontSize: 20, color: 'var(--gold-bright)', lineHeight: 1.2 }}>
            {currentSubject}
          </div>
          {sessionObjective && (
            <div style={{ fontSize: 14, color: 'rgba(212,168,71,0.55)', fontStyle: 'italic', marginTop: 2 }}>
              {sessionObjective}
            </div>
          )}
        </div>
      )}

      {/* ── FILTER TABS ── */}
      <div className="flex gap-1 mb-3 mt-2">
        {([['all', tasks.length, 'Tất Cả'], ['active', activeCount, 'Đang Làm'], ['done', doneCount, 'Hoàn Thành']] as const).map(([f, count, label]) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="font-pixel"
            style={{
              padding: '4px 8px',
              fontSize: 7,
              textTransform: 'uppercase',
              letterSpacing: '0.14em',
              border: `1px solid ${filter === f ? 'var(--bronze-bright)' : 'var(--bronze)'}`,
              background: filter === f ? 'rgba(200,134,42,0.1)' : 'rgba(0,0,0,0.3)',
              color: filter === f ? 'var(--gold)' : 'rgba(212,168,71,0.35)',
              transition: 'all 0.14s',
            }}
          >
            {label} {count > 0 && `(${count})`}
          </button>
        ))}
      </div>

      {/* ── ADD INPUT ── */}
      <div className="flex gap-2 mb-3">
        <input
          style={{
            flex: 1,
            background: 'rgba(0,0,0,0.35)',
            border: 'none',
            borderBottom: '1px solid var(--bronze)',
            padding: '4px 6px',
            fontSize: 18,
            color: 'var(--gold-bright)',
            outline: 'none',
          }}
          value={newQuest}
          onChange={(e) => setNewQuest(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') addQuest(); }}
          placeholder="Thêm nhiệm vụ…"
        />
        <motion.button
          className="cmd-icon-btn"
          style={{ width: 32, height: 32, flexShrink: 0 }}
          whileTap={{ scale: 0.9 }}
          onClick={addQuest}
          aria-label="Add"
        >
          <Plus size={14} />
        </motion.button>
      </div>

      {/* ── TASK LIST ── */}
      <div className="cmd-scroll" style={{ maxHeight: 240, overflowY: 'auto', paddingRight: 2 }}>
        <AnimatePresence initial={false}>
          {filtered.length === 0 ? (
            <div
              style={{
                minHeight: 80,
                display: 'grid',
                placeItems: 'center',
                border: '1px dashed rgba(107,76,26,0.3)',
                color: 'rgba(212,168,71,0.25)',
                fontSize: 14,
                fontStyle: 'italic',
              }}
            >
              {filter === 'done' ? 'Chưa hoàn thành nhiệm vụ nào.' : 'Chưa có nhiệm vụ.'}
            </div>
          ) : (
            filtered.map((task) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10, height: 0, marginBottom: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                className={`cmd-task-item group ${task.completed ? 'done' : ''}`}
              >
                <button
                  style={{ flexShrink: 0, marginTop: 2 }}
                  onClick={() => toggleTask(task.id)}
                  aria-label="Toggle"
                >
                  {task.completed
                    ? <CheckCircle2 size={16} style={{ color: 'var(--bronze-bright)' }} />
                    : <Circle size={16} style={{ color: 'rgba(212,168,71,0.35)' }} />
                  }
                </button>

                <button
                  style={{ flex: 1, textAlign: 'left' }}
                  onClick={() => toggleTask(task.id)}
                >
                  <div style={{
                    fontSize: 16,
                    lineHeight: 1.3,
                    color: task.completed ? 'rgba(212,168,71,0.3)' : 'var(--gold)',
                    textDecoration: task.completed ? 'line-through' : 'none',
                  }}>
                    {task.title}
                  </div>
                  {task.subject && (
                    <div className="font-pixel" style={{ fontSize: 7, color: 'rgba(200,134,42,0.4)', marginTop: 2 }}>
                      {task.subject} · {task.priority ?? 'medium'}
                    </div>
                  )}
                </button>

                <motion.button
                  style={{ flexShrink: 0, color: 'rgba(200,80,20,0.0)', transition: 'color 0.15s' }}
                  className="group-hover:!text-[rgba(200,80,20,0.6)]"
                  whileTap={{ scale: 0.85 }}
                  onClick={() => deleteTask(task.id)}
                  aria-label="Delete"
                >
                  <Trash2 size={13} />
                </motion.button>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* ── PROGRESS BAR ── */}
      {tasks.length > 0 && (
        <div className="mt-3">
          <div className="cmd-progress-track">
            <div className="cmd-progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="font-pixel mt-1 text-right" style={{ fontSize: 7, color: 'rgba(212,168,71,0.35)', letterSpacing: '0.1em' }}>
            {doneCount}/{tasks.length} HOÀN THÀNH
          </div>
        </div>
      )}
    </div>
  );
}

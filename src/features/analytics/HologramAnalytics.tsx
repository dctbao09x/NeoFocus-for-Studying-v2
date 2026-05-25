import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, Cell, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { SessionRecord, Task } from '../../types';
import type { SubjectStat } from '../../store';

interface HologramAnalyticsProps {
  sessions: SessionRecord[];
  tasks: Task[];
  xp: number;
  level: number;
  subjectStats: Record<string, SubjectStat>;
}

const BAR_COLORS = ['#c8862a', '#9a6a24', '#e0a838', '#8a6020', '#d4a040', '#6b4c1a'];

function buildTrend(sessions: SessionRecord[]): number[] {
  return Array.from({ length: 10 }, (_, i) => {
    const s = sessions[sessions.length - 10 + i];
    return s ? Math.max(8, Math.min(100, Math.round(s.duration / 18))) : 8 + i * 4;
  });
}

function buildHeatmap(sessions: SessionRecord[]): number[] {
  const values = new Array(35).fill(0);
  const today = new Date();
  sessions.forEach((s) => {
    const d = Math.floor((today.getTime() - new Date(s.date).getTime()) / 86_400_000);
    if (d >= 0 && d < 35) values[34 - d] += Math.max(1, Math.round(s.duration / 1500));
  });
  const max = Math.max(1, ...values);
  return values.map((v) => v / max);
}

function deriveInsights(
  subjectStats: Record<string, SubjectStat>,
  sessions: SessionRecord[],
  tasks: Task[],
): string[] {
  const entries = Object.entries(subjectStats);
  const totalSecs = entries.reduce((a, [, v]) => a + v.totalSeconds, 0);
  const insights: string[] = [];
  if (entries.length === 0) {
    insights.push('Chưa có dữ liệu. Bắt đầu phiên để theo dõi.');
    return insights;
  }
  const [topSubject, topStat] = entries.sort((a, b) => b[1].totalSeconds - a[1].totalSeconds)[0];
  const pct = totalSecs > 0 ? Math.round((topStat.totalSeconds / totalSecs) * 100) : 0;
  insights.push(`${topSubject} chiếm ${pct}% thời gian tập trung.`);
  if (sessions.length >= 5) {
    const recentDays = new Set(sessions.slice(-5).map((s) => s.date.slice(0, 10))).size;
    insights.push(recentDays >= 4 ? 'Độ kiên trì cao. Tiếp tục chiến đấu.' : 'Cần phân bổ thời gian đều hơn.');
  }
  const done = tasks.filter((t) => t.completed).length;
  if (tasks.length > 0) insights.push(`${done}/${tasks.length} nhiệm vụ hoàn thành.`);
  return insights.slice(0, 3);
}

export function HologramAnalytics({ sessions, tasks, xp, level, subjectStats }: HologramAnalyticsProps) {
  const pomodoros  = useMemo(() => sessions.filter((s) => s.mode === 'pomodoro'), [sessions]);
  const totalMins  = Math.round(pomodoros.reduce((a, s) => a + s.duration, 0) / 60);
  const avgMins    = pomodoros.length ? Math.round(totalMins / pomodoros.length) : 0;
  const completed  = tasks.filter((t) => t.completed).length;
  const trend      = useMemo(() => buildTrend(pomodoros), [pomodoros]);
  const heatmap    = useMemo(() => buildHeatmap(pomodoros), [pomodoros]);
  const insights   = useMemo(() => deriveInsights(subjectStats, sessions, tasks), [subjectStats, sessions, tasks]);
  const subjectData = useMemo(() =>
    Object.entries(subjectStats)
      .map(([name, stat], i) => ({
        name: name.length > 9 ? name.slice(0, 9) + '…' : name,
        minutes: Math.round(stat.totalSeconds / 60),
        color: BAR_COLORS[i % BAR_COLORS.length],
      }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 6),
  [subjectStats]);

  const statsGrid = [
    ['Tổng Thời Gian', `${Math.floor(totalMins / 60)}g ${totalMins % 60}p`],
    ['Số Phiên', `${pomodoros.length}`],
    ['TB/Phiên', `${avgMins}p`],
    ['Nhiệm Vụ Hoàn Thành', `${completed}/${tasks.length}`],
  ];

  return (
    <div style={{ width: '100%' }}>
      <div className="cmd-section-label">◈ Thống Kê Chiến Dịch</div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, marginBottom: 10 }}>
        {statsGrid.map(([label, value]) => (
          <div
            key={label}
            style={{
              background: 'rgba(0,0,0,0.3)',
              border: '1px solid rgba(107,76,26,0.4)',
              padding: '5px 8px',
            }}
          >
            <div className="cmd-stat-label">{label}</div>
            <div className="cmd-stat-value">{value}</div>
          </div>
        ))}
      </div>

      <div className="cmd-divider" />

      {/* Subject bars */}
      {subjectData.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div className="font-pixel" style={{ fontSize: 8, color: 'rgba(212,168,71,0.4)', letterSpacing: '0.14em', marginBottom: 4 }}>PHÂN BỔ MÔN HỌC</div>
          <div style={{ height: 90, border: '1px solid rgba(107,76,26,0.3)', background: 'rgba(0,0,0,0.25)', padding: 4 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectData} margin={{ top: 2, right: 2, bottom: 0, left: 0 }}>
                <XAxis dataKey="name"
                  tick={{ fill: 'rgba(200,134,42,0.55)', fontSize: 7, fontFamily: 'Silkscreen' }}
                  axisLine={false} tickLine={false}
                />
                <Tooltip
                  contentStyle={{ background: '#130b05', border: '1px solid var(--bronze)', color: 'var(--gold)', fontFamily: 'VT323', fontSize: 16 }}
                  itemStyle={{ color: 'var(--gold-bright)' }}
                  cursor={{ fill: 'rgba(107,76,26,0.08)' }}
                  formatter={(v) => [`${v}p`, 'Tập trung']}
                />
                <Bar dataKey="minutes" radius={0}>
                  {subjectData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Trend bars */}
      <div style={{ marginBottom: 10 }}>
        <div className="font-pixel" style={{ fontSize: 8, color: 'rgba(212,168,71,0.4)', letterSpacing: '0.14em', marginBottom: 4 }}>XU HƯỚNG PHIÊN</div>
        <div style={{ display: 'flex', height: 56, alignItems: 'flex-end', gap: 3, border: '1px solid rgba(107,76,26,0.3)', background: 'rgba(0,0,0,0.25)', padding: '4px 6px' }}>
          {trend.map((value, i) => (
            <motion.div
              key={i}
              style={{ flex: 1, background: 'linear-gradient(to top, var(--bronze-mid), var(--bronze))' }}
              initial={{ height: 0 }}
              animate={{ height: `${value}%` }}
              transition={{ delay: i * 0.03, type: 'spring', stiffness: 110, damping: 18 }}
            />
          ))}
        </div>
      </div>

      {/* Heatmap */}
      <div style={{ marginBottom: 10 }}>
        <div className="font-pixel" style={{ fontSize: 8, color: 'rgba(212,168,71,0.4)', letterSpacing: '0.14em', marginBottom: 4 }}>35 NGÀY QUA</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, border: '1px solid rgba(107,76,26,0.3)', background: 'rgba(0,0,0,0.25)', padding: 4 }}>
          {heatmap.map((v, i) => (
            <div key={i} style={{
              aspectRatio: '1',
              background: `rgba(154, 106, 36, ${0.06 + v * 0.55})`,
              border: '1px solid rgba(107,76,26,0.15)',
            }} />
          ))}
        </div>
      </div>

      {/* Insights */}
      <div className="cmd-divider" />
      <div>
        {insights.map((ins, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            style={{ display: 'flex', gap: 6, marginBottom: 4, fontSize: 15, color: 'rgba(212,168,71,0.55)', lineHeight: 1.3 }}
          >
            <span style={{ color: 'var(--bronze-bright)', flexShrink: 0 }}>›</span>
            <span>{ins}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Target, Medal, Clock, ShieldCheck } from 'lucide-react';

export function CampaignJournal({ store }: { store: any }) {
  const { sessions, xp, level, streak } = store;

  // Group sessions by date
  const groupedSessions = sessions.reduce((acc: any, s: any) => {
    const d = new Date(s.date).toLocaleDateString('vi-VN');
    if (!acc[d]) acc[d] = [];
    acc[d].push(s);
    return acc;
  }, {});

  const dates = Object.keys(groupedSessions).sort((a, b) => 
    new Date(b.split('/').reverse().join('-')).getTime() - new Date(a.split('/').reverse().join('-')).getTime()
  ).slice(0, 10); // Show last 10 days

  return (
    <div className="p-8 max-w-4xl mx-auto pb-20">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {[
          { label: 'Cấp Bậc', value: 'Chiến Sĩ', icon: ShieldCheck, color: 'text-gold' },
          { label: 'Chuỗi Ngày', value: `${streak} Ngày`, icon: Calendar, color: 'text-gold-bright' },
          { label: 'Tổng EXP', value: xp.toLocaleString(), icon: Medal, color: 'text-bronze-bright' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            className="p-4 border border-bronze/30 bg-ink/30 relative overflow-hidden group"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div className="flex items-center gap-4 relative z-10">
              <stat.icon className={`w-8 h-8 ${stat.color} opacity-80`} />
              <div>
                <div className="font-pixel text-[6px] text-gold-dim uppercase tracking-[0.2em]">{stat.label}</div>
                <div className="font-pixel text-lg text-gold-bright">{stat.value}</div>
              </div>
            </div>
            <div className="absolute -right-2 -bottom-2 opacity-5 group-hover:opacity-10 transition-opacity">
               <stat.icon size={64} />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="font-pixel text-[10px] text-gold-bright uppercase tracking-[0.4em] mb-8 flex items-center gap-4">
        <span className="w-8 h-px bg-bronze/40" />
        Sổ Ghi Chép Chiến Trình
        <span className="flex-1 h-px bg-bronze/40" />
      </div>

      {/* Timeline */}
      <div className="space-y-10 relative">
        <div className="absolute left-[27px] top-4 bottom-4 w-px bg-gradient-to-b from-bronze/40 via-bronze/10 to-transparent" />
        
        {dates.length === 0 ? (
          <div className="text-center py-20">
            <div className="font-pixel text-gold-dim/40 text-[10px] tracking-widest">CHƯA CÓ DỮ LIỆU CHIẾN DỊCH</div>
          </div>
        ) : (
          dates.map((date, dayIdx) => (
            <motion.div 
              key={date} 
              className="relative pl-16"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + dayIdx * 0.1 }}
            >
              {/* Date Marker */}
              <div className="absolute left-0 top-0 w-14 h-14 border border-bronze/30 bg-ink/60 flex flex-col items-center justify-center shadow-lg">
                <div className="font-pixel text-[6px] text-gold-dim uppercase mb-0.5">Ngày</div>
                <div className="font-pixel text-[12px] text-gold-bright">{date.split('/')[0]}</div>
              </div>

              <div className="mb-4">
                <div className="font-pixel text-[8px] text-gold tracking-widest uppercase mb-1">{date}</div>
                <div className="h-px w-full bg-bronze/20" />
              </div>

              <div className="space-y-3">
                {groupedSessions[date].map((session: any, sIdx: number) => (
                  <div 
                    key={session.id}
                    className="p-4 border border-bronze/20 bg-ink/20 flex items-center justify-between group hover:border-bronze/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-2 h-2 rounded-full bg-gold-dim group-hover:bg-gold-bright transition-colors" />
                      <div>
                        <div className="font-pixel text-[9px] text-gold group-hover:text-gold-bright">
                          {session.mode === 'pomodoro' ? 'NHIỆM VỤ TẬP TRUNG' : 'THỜI GIAN NGHỈ'}
                        </div>
                        <div className="font-pixel text-[7px] text-gold-dim uppercase tracking-wider mt-1">
                          Chủ Đề: {session.subject || 'Tổng Quát'}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-8">
                       <div className="flex flex-col items-end">
                          <div className="flex items-center gap-1.5 text-gold-dim">
                            <Clock size={10} />
                            <span className="font-pixel text-[8px]">{Math.floor(session.duration / 60)}P</span>
                          </div>
                          <div className="font-pixel text-[5px] text-gold-dim/40 uppercase mt-1">Hoàn thành</div>
                       </div>
                       
                       {session.mode === 'pomodoro' && (
                         <div className="w-10 h-10 border border-bronze/30 flex items-center justify-center opacity-40 group-hover:opacity-100 grayscale hover:grayscale-0 transition-all rotate-12">
                            <Medal className="text-gold w-6 h-6" />
                         </div>
                       )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

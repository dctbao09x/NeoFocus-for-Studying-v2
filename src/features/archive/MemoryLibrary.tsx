import React from 'react';
import { motion } from 'framer-motion';
import { Award, Star, Zap, Trophy, History } from 'lucide-react';

export function MemoryLibrary({ store }: { store: any }) {
  const { sessions, streak, xp, level } = store;

  const totalFocusHours = Math.round(sessions.filter((s: any) => s.mode === 'pomodoro').reduce((acc: number, s: any) => acc + s.duration, 0) / 3600);
  
  const memories = [
    {
      title: 'KỶ LỤC CHUỖI NGÀY',
      value: `${streak} NGÀY`,
      desc: 'Sự bền bỉ là vũ khí tối thượng của người chiến sĩ.',
      icon: History,
      unlocked: streak > 0
    },
    {
      title: 'TỔNG GIỜ TÁC CHIẾN',
      value: `${totalFocusHours} GIỜ`,
      desc: 'Mỗi giờ trôi qua là một bước tiến gần hơn tới ngày thái bình.',
      icon: Zap,
      unlocked: totalFocusHours > 0
    },
    {
      title: 'HUÂN CHƯƠNG CHIẾN CÔNG',
      value: `CẤP ${level}`,
      desc: 'Ghi nhận những đóng góp to lớn cho sự nghiệp phát triển bản thân.',
      icon: Award,
      unlocked: level >= 1
    },
    {
      title: 'DI SẢN CHIẾN DỊCH',
      value: `${sessions.length} PHIÊN`,
      desc: 'Từng bước chân nhỏ gộp lại thành một hành trình vĩ đại.',
      icon: Star,
      unlocked: sessions.length > 0
    }
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto pb-20">
      <div className="mb-12">
         <div className="font-pixel text-[6px] text-gold-dim uppercase tracking-[0.4em] mb-2">Trung Tâm Khen Thưởng</div>
         <h2 className="font-pixel text-2xl text-gold-bright tracking-wider uppercase">Thư Viện Kỷ Niệm</h2>
         <p className="font-serif text-[12px] text-gold-dim/60 leading-relaxed mt-2 italic">
           "Những chiến tích hào hùng được lưu giữ mãi mãi trong sử sách của NeoFocus."
         </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {memories.map((m, i) => (
          <motion.div
            key={m.title}
            className={`relative p-8 border ${m.unlocked ? 'border-gold/30 bg-gold/5' : 'border-bronze/10 bg-ink/20 opacity-40'} overflow-hidden group transition-all`}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
          >
            {/* Background Glow */}
            {m.unlocked && (
              <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 rounded-full blur-3xl -mr-10 -mt-10" />
            )}

            <div className="flex items-start gap-6 relative z-10">
              <div className={`p-4 border ${m.unlocked ? 'border-gold bg-gold/10 shadow-[0_0_20px_rgba(212,168,71,0.2)]' : 'border-bronze/20'} rotate-3 group-hover:rotate-0 transition-transform duration-500`}>
                 <m.icon className={m.unlocked ? 'text-gold-bright' : 'text-gold-dim/20'} size={32} />
              </div>

              <div className="flex-1">
                 <div className="font-pixel text-[7px] text-gold-dim uppercase tracking-[0.3em] mb-1">{m.title}</div>
                 <div className={`font-pixel text-3xl tracking-widest ${m.unlocked ? 'text-gold-bright' : 'text-gold-dim/40'}`}>
                    {m.value}
                 </div>
                 <p className="font-serif text-[11px] text-gold-dim/60 italic mt-4 leading-relaxed">
                    "{m.desc}"
                 </p>
              </div>
            </div>

            {/* Framing Decorations */}
            <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-gold/20" />
            <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-gold/20" />
            
            {/* Victory Stamp */}
            {m.unlocked && (
               <div className="absolute bottom-4 right-4 opacity-10 rotate-12">
                  <Trophy size={48} className="text-gold" />
               </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Narrative Section */}
      <div className="mt-20 p-12 border border-bronze/20 bg-ink/30 relative">
         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/aged-paper.png')] opacity-10 pointer-events-none" />
         <div className="max-w-2xl mx-auto text-center relative z-10">
            <h3 className="font-pixel text-gold tracking-[0.5em] uppercase mb-6">Lời Ghi Nhận</h3>
            <p className="font-serif text-[14px] text-gold-dim leading-[1.8] italic">
              "Kỷ luật không phải là hình phạt. Kỷ luật là sự tự do tuyệt đối để trở thành phiên bản tốt nhất của chính mình. Những con số trên không chỉ là dữ liệu, chúng là minh chứng cho từng giọt mồ hôi và sự nỗ lực không ngừng nghỉ của bạn trên con đường hướng tới hòa bình và tri thức."
            </p>
            <div className="mt-8 flex justify-center items-center gap-4">
               <span className="h-px w-12 bg-bronze/40" />
               <div className="w-2 h-2 rotate-45 bg-gold" />
               <span className="h-px w-12 bg-bronze/40" />
            </div>
         </div>
      </div>
    </div>
  );
}

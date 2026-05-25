import React from 'react';
import { motion } from 'framer-motion';
import { Book, Bookmark, ChevronRight, Shield, Zap, Coffee, Medal } from 'lucide-react';

export function FieldManual() {
  const sections = [
    {
      id: 'hành-quân',
      title: 'HÀNH QUÂN (FOCUS SESSION)',
      desc: 'Thời gian tập trung cao độ để hoàn thành mục tiêu chiến đấu.',
      rules: [
        'Loại bỏ mọi xao nhãng khỏi tầm mắt.',
        'Chỉ tập trung vào một nhiệm vụ duy nhất.',
        'Duy trì nhịp độ đều đặn như hơi thở.',
        'Kết thúc khi hồi còi báo hiệu vang lên.'
      ],
      icon: Zap
    },
    {
      id: 'trại-nghỉ',
      title: 'TRẠI NGHỈ (BREAKS)',
      desc: 'Thời điểm hồi phục năng lượng và tinh thần sau những giờ tác chiến.',
      rules: [
        'Rời mắt khỏi màn hình thiết bị.',
        'Uống nước hoặc thực hiện các bài tập giãn cơ.',
        'Ghi chép lại những suy nghĩ vừa nảy ra.',
        'Sẵn sàng cho đợt hành quân tiếp theo.'
      ],
      icon: Coffee
    },
    {
      id: 'huân-chương',
      title: 'HUÂN CHƯƠNG & CẤP BẬC (XP/LEVEL)',
      desc: 'Hệ thống ghi nhận sự trưởng thành và cống hiến của chiến sĩ.',
      rules: [
        'EXP nhận được qua mỗi phút tập trung.',
        'Càng nhiều kinh nghiệm, thế giới càng hồi sinh.',
        'Huy chương đại diện cho sự kiên trì bền bỉ.',
        'Cấp bậc cao mở khóa những vùng đất mới.'
      ],
      icon: Medal
    }
  ];

  return (
    <div className="p-8 max-w-4xl mx-auto pb-20">
      <div className="mb-12">
         <div className="font-pixel text-[6px] text-gold-dim uppercase tracking-[0.4em] mb-2">Cẩm Nang Chiến Dịch</div>
         <h2 className="font-pixel text-2xl text-gold-bright tracking-wider uppercase">Sổ Tay Hành Quân</h2>
         <p className="font-serif text-[12px] text-gold-dim/60 leading-relaxed mt-2 italic">
           "Để chiến thắng, người chiến sĩ không chỉ cần lòng dũng cảm, mà còn cần phương pháp tác chiến đúng đắn."
         </p>
      </div>

      <div className="space-y-12">
        {sections.map((s, i) => (
          <motion.div
            key={s.id}
            className="relative flex flex-col md:flex-row gap-8 items-start p-8 border border-bronze/20 bg-ink/30"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.15 }}
          >
            <div className="flex-shrink-0 w-16 h-16 border border-gold/40 flex items-center justify-center bg-gold/5">
               <s.icon className="text-gold-bright" size={28} />
            </div>

            <div className="flex-1">
               <h3 className="font-pixel text-lg text-gold tracking-widest mb-2">{s.title}</h3>
               <p className="font-serif text-[13px] text-gold-bright/80 italic mb-6">
                 "{s.desc}"
               </p>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {s.rules.map((rule, idx) => (
                    <div key={idx} className="flex gap-3 items-start group">
                       <ChevronRight size={12} className="text-bronze mt-1 group-hover:text-gold transition-colors" />
                       <span className="font-serif text-[12px] text-gold-dim leading-relaxed">
                          {rule}
                       </span>
                    </div>
                  ))}
               </div>
            </div>

            {/* Decorative Binder Ring effect */}
            <div className="absolute -left-2 top-0 bottom-0 w-4 flex flex-col justify-around py-4 opacity-30">
               {[1,2,3,4].map(n => <div key={n} className="w-4 h-1 bg-bronze/40 rounded-full" />)}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Philosophy Footnote */}
      <div className="mt-16 flex items-center gap-6 p-6 border-t border-b border-bronze/10">
         <Shield className="text-gold-dim" size={32} />
         <div className="font-pixel text-[8px] text-gold-dim/60 leading-relaxed uppercase tracking-widest">
            TUÂN THỦ KỶ LUẬT — CHIẾN THẮNG BẢN THÂN — XÂY DỰNG TƯƠNG LAI
         </div>
      </div>
    </div>
  );
}

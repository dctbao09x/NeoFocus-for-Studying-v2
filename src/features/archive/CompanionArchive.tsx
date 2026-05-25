import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Shield, Activity, Award, MessageSquare } from 'lucide-react';

const COMPANIONS = [
  {
    id: 'commander',
    name: 'CHỈ HUY',
    role: 'Tư lệnh Chiến dịch',
    img: 'assets/characters/commander.png',
    morale: 95,
    status: 'Bản lĩnh',
    record: 'Đã dẫn dắt hàng ngàn phiên tập trung thắng lợi.',
    flavor: 'Người giữ ngọn lửa kỷ luật cho toàn đội. Luôn nhắc nhở chúng ta về ý nghĩa của sự kiên trì.',
  },
  {
    id: 'medic',
    name: 'QUÂN Y',
    role: 'Hỗ trợ Phục hồi',
    img: 'assets/characters/medic.png',
    morale: 88,
    status: 'Tận tụy',
    record: 'Đảm bảo sức khỏe tinh thần trong các đợt nghỉ giải lao.',
    flavor: 'Biết khi nào cần tiến và khi nào cần nghỉ. Sự thăng bằng là chìa khóa của cuộc chiến trường kỳ.',
  },
  {
    id: 'logistics',
    name: 'HẬU CẦN',
    role: 'Cung ứng Năng lượng',
    img: 'assets/characters/logistics.png',
    morale: 92,
    status: 'Vững chãi',
    record: 'Quản lý kho tàng tri thức và vật phẩm chiến dịch.',
    flavor: 'Không có hậu phương vững chắc, tiền tuyến không thể vững tâm. Mỗi trang sách là một viên đạn.',
  }
];

export function CompanionArchive() {
  return (
    <div className="p-8 max-w-6xl mx-auto pb-20">
      <div className="mb-12">
         <div className="font-pixel text-[6px] text-gold-dim uppercase tracking-[0.4em] mb-2">Hồ Sơ Nhân Sự</div>
         <h2 className="font-pixel text-2xl text-gold-bright tracking-wider uppercase">Đồng Đội Sát Cánh</h2>
         <p className="font-serif text-[12px] text-gold-dim/60 leading-relaxed mt-2 italic">
           "Hành trình vạn dặm không thể đi một mình. Đây là những người đã cùng bạn đi qua lửa đạn."
         </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {COMPANIONS.map((c, i) => (
          <motion.div
            key={c.id}
            className="group relative flex flex-col bg-ink/40 border border-bronze/20 overflow-hidden hover:border-gold/30 transition-all"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.15 }}
          >
            {/* Portrait Area */}
            <div className="relative aspect-[3/4] overflow-hidden border-b border-bronze/20">
               <motion.img 
                 src={c.img} 
                 alt={c.name}
                 className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                 animate={{ y: [0, -4, 0] }}
                 transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: i * 0.5 }}
               />
               <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent opacity-60" />
               
               {/* Morale Badge */}
               <div className="absolute bottom-4 left-4 flex items-center gap-2 px-2 py-1 bg-ink/80 border border-bronze/40 rounded-sm">
                  <Activity size={10} className="text-gold animate-pulse" />
                  <span className="font-pixel text-[6px] text-gold tracking-widest">TINH THẦN: {c.morale}%</span>
               </div>
            </div>

            {/* Dossier Content */}
            <div className="p-6 flex flex-col flex-1 relative">
               <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-pixel text-lg text-gold-bright tracking-widest">{c.name}</h3>
                    <div className="font-pixel text-[6px] text-gold-dim uppercase mt-1">{c.role}</div>
                  </div>
                  <div className="w-8 h-8 border border-bronze/30 flex items-center justify-center rotate-45">
                     <Shield className="text-bronze/40 -rotate-45" size={14} />
                  </div>
               </div>

               <div className="space-y-4">
                  <div className="bg-bronze/5 p-3 border-l-2 border-bronze/30">
                     <div className="font-pixel text-[5px] text-gold-dim uppercase tracking-widest mb-1">Trạng thái</div>
                     <div className="font-pixel text-[8px] text-gold uppercase">{c.status}</div>
                  </div>

                  <div>
                     <div className="font-pixel text-[5px] text-gold-dim/40 uppercase tracking-widest mb-1">Thành tích phục vụ</div>
                     <p className="font-serif text-[11px] text-gold-dim leading-relaxed italic">
                        "{c.record}"
                     </p>
                  </div>

                  <div className="mt-auto pt-4 border-t border-bronze/10 opacity-60 group-hover:opacity-100 transition-opacity">
                     <p className="font-serif text-[10px] text-gold-dim/80 leading-relaxed italic">
                        {c.flavor}
                     </p>
                  </div>
               </div>

               {/* Stamp Effect */}
               <div className="absolute bottom-2 right-2 opacity-10 pointer-events-none grayscale">
                  <Award size={48} />
               </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

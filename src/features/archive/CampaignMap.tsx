import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Flag, Navigation, Lock } from 'lucide-react';

export function CampaignMap({ store }: { store: any }) {
  const { level, xp } = store;

  // Define campaign regions based on focus levels/XP
  const regions = [
    { id: 'start', label: 'Căn Cứ Khởi Đầu', xpRequired: 0, x: 20, y: 80, flag: true },
    { id: 'foundations', label: 'Vùng Đất Cơ Bản', xpRequired: 500, x: 40, y: 60, flag: true },
    { id: 'application', label: 'Tiền Tuyến Ứng Dụng', xpRequired: 1500, x: 55, y: 40, flag: false },
    { id: 'mastery', label: 'Cao Điểm Làm Chủ', xpRequired: 3500, x: 75, y: 25, flag: false },
    { id: 'peace', label: 'Vùng Trời Hòa Bình', xpRequired: 7000, x: 90, y: 15, flag: true },
  ];

  return (
    <div className="h-full w-full relative bg-[#120a05] overflow-hidden flex flex-col">
      {/* Strategic Header */}
      <div className="absolute top-8 left-8 z-20">
         <div className="font-pixel text-[6px] text-gold-dim uppercase tracking-[0.4em] mb-1">Bản Đồ Chiến Lược</div>
         <h2 className="font-pixel text-2xl text-gold-bright tracking-wider uppercase">Lộ Trình Chinh Phục</h2>
         <div className="flex items-center gap-3 mt-4 p-2 border border-gold/20 bg-gold/5">
            <div className="font-pixel text-[7px] text-gold uppercase">Lực Lượng Hiện Tại:</div>
            <div className="font-pixel text-[10px] text-gold-bright uppercase tracking-widest">Sư Đoàn 1 - NeoFocus</div>
         </div>
      </div>

      {/* Map Content Area */}
      <div className="flex-1 relative cursor-grab active:cursor-grabbing">
        {/* Background Map Grid/Grain */}
        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]" />
        
        {/* Connection Lines (SVG) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
           <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
           </defs>
           <motion.path 
             d="M 200 640 L 400 480 L 550 320 L 750 200 L 900 120" // Hardcoded for demo, would be dynamic
             fill="none"
             stroke="rgba(212,168,71,0.2)"
             strokeWidth="2"
             strokeDasharray="8 4"
             initial={{ pathLength: 0 }}
             animate={{ pathLength: xp / 7000 }}
             transition={{ duration: 2, ease: "easeInOut" }}
           />
           <motion.path 
             d="M 200 640 L 400 480 L 550 320 L 750 200 L 900 120"
             fill="none"
             stroke="var(--gold-bright)"
             strokeWidth="1.5"
             filter="url(#glow)"
             initial={{ pathLength: 0 }}
             animate={{ pathLength: xp / 7000 }}
             transition={{ duration: 2, ease: "easeInOut" }}
           />
        </svg>

        {/* Nodes */}
        {regions.map((region, i) => {
          const isUnlocked = xp >= region.xpRequired;
          const isNext = !isUnlocked && (i === 0 || xp >= regions[i-1].xpRequired);

          return (
            <motion.div
              key={region.id}
              className="absolute group z-10"
              style={{ left: `${region.x}%`, top: `${region.y}%` }}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + i * 0.2 }}
            >
              <div className="relative flex flex-col items-center">
                 {/* Label */}
                 <div className={`absolute -top-10 whitespace-nowrap font-pixel text-[8px] tracking-widest transition-all ${isUnlocked ? 'text-gold' : 'text-gold-dim/40'}`}>
                    {region.label}
                 </div>

                 {/* Icon/Marker */}
                 <div className={`w-12 h-12 flex items-center justify-center transition-all duration-500 rounded-full border-2 ${isUnlocked ? 'border-gold bg-gold/10 shadow-[0_0_15px_rgba(212,168,71,0.3)]' : isNext ? 'border-bronze border-dashed bg-bronze/5' : 'border-bronze/20 bg-transparent'}`}>
                    {isUnlocked ? (
                      region.flag ? <Flag className="text-gold" size={16} /> : <MapPin className="text-gold" size={16} />
                    ) : (
                      <Lock className="text-gold-dim/20" size={14} />
                    )}
                 </div>

                 {/* Pulsing indicator for current position/next target */}
                 {isNext && (
                   <div className="absolute inset-0 rounded-full border-2 border-gold animate-ping opacity-30" />
                 )}

                 {/* Hover Intel */}
                 <div className="absolute top-14 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30">
                    <div className="p-3 bg-ink/90 border border-gold/40 shadow-2xl min-w-[140px]">
                       <div className="font-pixel text-[6px] text-gold-dim uppercase mb-1">Mục Tiêu</div>
                       <div className="font-pixel text-[8px] text-gold tracking-widest">{region.label}</div>
                       <div className="h-px bg-gold/20 my-2" />
                       <div className="font-pixel text-[6px] text-gold-dim uppercase flex justify-between">
                          <span>Yêu cầu:</span>
                          <span className="text-gold">{region.xpRequired} XP</span>
                       </div>
                       {isUnlocked ? (
                         <div className="font-pixel text-[5px] text-green-500 uppercase mt-1 tracking-widest">ĐÃ CHIẾM LĨNH</div>
                       ) : (
                         <div className="font-pixel text-[5px] text-red-400 uppercase mt-1 tracking-widest">CHƯA KHAI PHÁ</div>
                       )}
                    </div>
                 </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Footer Legend */}
      <div className="p-6 border-t border-bronze/20 bg-ink/40 flex justify-between items-center relative z-20">
         <div className="flex gap-6">
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-gold shadow-[0_0_5px_var(--gold)]" />
               <span className="font-pixel text-[6px] text-gold-dim uppercase tracking-widest">Đã hoàn thành</span>
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full border border-bronze border-dashed" />
               <span className="font-pixel text-[6px] text-gold-dim uppercase tracking-widest">Đang tiến tới</span>
            </div>
         </div>
         
         <div className="font-pixel text-[8px] text-gold-dim tracking-widest">
            KHU VỰC: <span className="text-gold">NAM TRUNG BỘ — TIỀN TUYẾN</span>
         </div>
      </div>
    </div>
  );
}

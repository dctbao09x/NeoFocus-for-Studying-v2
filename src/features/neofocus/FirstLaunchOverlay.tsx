import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Volume2, Target, Zap, Flag } from 'lucide-react';

interface FirstLaunchOverlayProps {
  onStart: (hidePermanently: boolean) => void;
  onDismiss: () => void;
}

export function FirstLaunchOverlay({ onStart, onDismiss }: FirstLaunchOverlayProps) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { duration: 0.8, when: "beforeChildren", staggerChildren: 0.2 }
    },
    exit: { opacity: 0, transition: { duration: 0.5 } }
  };

  const panelVariants = {
    hidden: { y: 40, opacity: 0, scale: 0.95 },
    visible: { 
      y: 0, opacity: 1, scale: 1,
      transition: { type: 'spring', stiffness: 100, damping: 20 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  const sections = [
    {
      id: 'start',
      title: 'KHỞI ĐỘNG',
      icon: <Flag className="text-ember" size={16} />,
      desc: 'Nhấn "BẮT ĐẦU" để thiết lập phiên. Chọn chế độ: Tập Trung, Nghỉ Ngắn hoặc Nghỉ Dài tùy theo chiến thuật của bạn.'
    },
    {
      id: 'target',
      title: 'MỤC TIÊU',
      icon: <Target className="text-gold" size={16} />,
      desc: 'Nhập môn học và mục tiêu cụ thể. Hệ thống sẽ ghi nhận và theo dõi tiến trình hành quân của bạn từng giây.'
    },
    {
      id: 'journey',
      title: 'HÀNH TRÌNH',
      icon: <Zap className="text-ember-bright" size={16} />,
      desc: 'Hoàn thành các phiên để chuyển hóa thế giới từ "Chiến Tranh" sang "Hòa Bình". Mỗi nỗ lực đều để lại dấu ấn.'
    },
    {
      id: 'audio',
      title: 'ÂM THANH',
      icon: <Volume2 className="text-gold-bright" size={16} />,
      desc: 'Bật âm thanh để cảm nhận bầu không khí chiến trường chân thực. Khuyến nghị sử dụng tai nghe để đạt hiệu quả cao nhất.'
    }
  ];

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 backdrop-blur-md"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      {/* Ember Particles Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-ember-bright rounded-full opacity-40"
            initial={{ 
              x: Math.random() * window.innerWidth, 
              y: window.innerHeight + 20,
              scale: Math.random() * 2
            }}
            animate={{ 
              y: -20,
              x: (Math.random() - 0.5) * 200 + (Math.random() * window.innerWidth),
              opacity: [0, 0.6, 0]
            }}
            transition={{ 
              duration: 5 + Math.random() * 5, 
              repeat: Infinity, 
              delay: Math.random() * 5 
            }}
          />
        ))}
      </div>

      <motion.div
        className="relative max-w-2xl w-full mx-4"
        variants={panelVariants}
      >
        {/* The Briefing Board */}
        <div className="cmd-panel relative overflow-hidden" style={{ 
          padding: '48px 40px',
          background: 'linear-gradient(160deg, #1c1007 0%, #0d0906 100%)',
          border: '2px solid var(--bronze)',
          boxShadow: '0 0 60px rgba(0,0,0,0.8), inset 0 0 40px rgba(200,80,20,0.1)'
        }}>
          {/* Decorative Corner Brackets */}
          <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-bronze-bright/40" />
          <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-bronze-bright/40" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-bronze-bright/40" />
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-bronze-bright/40" />

          {/* Top Star */}
          <div className="flex justify-center mb-6">
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.4, type: 'spring' }}
            >
              <div className="relative">
                <span className="text-gold-bright text-5xl leading-none" style={{ 
                  filter: 'drop-shadow(0 0 15px rgba(240,200,96,0.8))',
                  textShadow: '0 0 20px rgba(240,200,96,0.6)'
                }}>★</span>
                <motion.div 
                  className="absolute inset-0 bg-white/20 blur-xl rounded-full"
                  animate={{ opacity: [0.2, 0.5, 0.2] }}
                  transition={{ duration: 3, repeat: Infinity }}
                />
              </div>
            </motion.div>
          </div>

          {/* Title Section */}
          <div className="text-center mb-10">
            <motion.h1 
              className="font-pixel text-4xl text-gold-bright tracking-[0.25em] mb-3"
              variants={itemVariants}
            >
              TỔ QUỐC GHI CÔNG
            </motion.h1>
            <motion.p 
              className="font-pixel text-[10px] text-gold-dim tracking-[0.4em] uppercase"
              variants={itemVariants}
            >
              Hệ thống tập trung & hành trình vượt khó
            </motion.p>
            <div className="h-px w-32 bg-gradient-to-r from-transparent via-bronze to-transparent mx-auto mt-4" />
          </div>

          {/* Briefing Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {sections.map((section) => (
              <motion.div 
                key={section.id} 
                className="flex gap-4"
                variants={itemVariants}
              >
                <div className="mt-1 w-8 h-8 rounded-sm bg-ink border border-bronze flex items-center justify-center shrink-0 shadow-lg">
                  {section.icon}
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-pixel text-[10px] text-gold tracking-widest">{section.title}</h3>
                  <p className="font-serif italic text-[11px] text-gold-dim/80 leading-relaxed">
                    {section.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-6 border-t border-bronze/30">
            <button 
              onClick={onDismiss}
              className="font-pixel text-[8px] text-gold-dim hover:text-gold transition-colors tracking-widest uppercase"
            >
              BỎ QUA
            </button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onStart(dontShowAgain)}
              className="px-10 py-4 bg-gradient-to-b from-bronze-bright to-bronze text-ink font-pixel text-xs tracking-[0.2em] shadow-2xl relative overflow-hidden group"
              style={{ clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)' }}
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />
              BẮT ĐẦU HÀNH TRÌNH
            </motion.button>

            <div 
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => setDontShowAgain(!dontShowAgain)}
            >
              <div className={`w-4 h-4 border border-bronze flex items-center justify-center transition-colors ${dontShowAgain ? 'bg-gold' : 'bg-ink group-hover:border-gold'}`}>
                {dontShowAgain && <Check size={12} className="text-ink" />}
              </div>
              <span className="font-pixel text-[8px] text-gold-dim group-hover:text-gold transition-colors uppercase tracking-widest">
                Không hiển thị lại
              </span>
            </div>
          </div>
        </div>

        {/* Ambient Glow */}
        <div className="absolute -inset-4 bg-gold/5 blur-3xl -z-10 rounded-full" />
      </motion.div>
    </motion.div>
  );
}

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Map, Book, Users, ScrollText, Award, HelpCircle,
  Shield, Activity, Compass, Flame, PenTool
} from 'lucide-react';
import { useStore } from '@/store';

// Sub-components (to be implemented)
import { CampaignJournal } from './CampaignJournal';
import { PhilosophyArchive } from './PhilosophyArchive';
import { CampaignMap } from './CampaignMap';
import { CompanionArchive } from './CompanionArchive';
import { MemoryLibrary } from './MemoryLibrary';
import { FieldManual } from './FieldManual';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  era: string;
}

type CategoryKey = 'journal' | 'philosophy' | 'map' | 'companions' | 'memories' | 'manual';

const CATEGORIES = [
  { id: 'journal', label: 'Nhật Ký Chiến Dịch', Icon: ScrollText, status: 'Đang cập nhật' },
  { id: 'philosophy', label: 'Kho Tư Tưởng', Icon: Flame, status: 'Kinh điển' },
  { id: 'map', label: 'Bản Đồ Hành Trình', Icon: Map, status: 'Chiến sự' },
  { id: 'companions', label: 'Hồ Sơ Đồng Đội', Icon: Users, status: 'Tin cậy' },
  { id: 'memories', label: 'Thư Viện Kỷ Niệm', Icon: Award, status: 'Kỷ vật' },
  { id: 'manual', label: 'Sổ Tay Hành Quân', Icon: HelpCircle, status: 'Cẩm nang' },
] as const;

export function ArchiveLayout({ isOpen, onClose, era }: Props) {
  const [activeTab, setActiveTab] = useState<CategoryKey>('journal');
  const store = useStore();

  if (!isOpen) return null;

  return (
    <motion.div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 md:p-12 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Cinematic Background Backdrop */}
      <div 
        className="absolute inset-0 bg-ink/80 backdrop-blur-[8px]" 
        onClick={onClose}
      />

      {/* Main Archive Container (The "Dossier") */}
      <motion.div
        className="relative w-full max-w-6xl h-full max-h-[800px] flex overflow-hidden shadow-2xl"
        style={{
          background: 'linear-gradient(135deg, #1a0f05 0%, #120902 100%)',
          border: '2px solid var(--bronze)',
          boxShadow: '0 0 40px rgba(0,0,0,0.9), inset 0 0 20px rgba(200,134,42,0.1)',
        }}
        initial={{ y: 50, scale: 0.95, rotateX: 5 }}
        animate={{ y: 0, scale: 1, rotateX: 0 }}
        transition={{ type: 'spring', stiffness: 100, damping: 20, mass: 1.2 }}
      >
        {/* Ember/Dust Overlay */}
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] mix-blend-overlay" />
        
        {/* LEFT SIDEBAR: Archive Index */}
        <aside className="w-64 border-r border-bronze/30 flex flex-col bg-ink/40 relative z-10">
          <div className="p-6 border-b border-bronze/20">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-bronze/20 flex items-center justify-center border border-bronze/40">
                <Compass className="text-gold w-5 h-5" />
              </div>
              <h2 className="font-pixel text-[10px] text-gold-bright tracking-[0.2em] uppercase">Phòng Lưu Trữ</h2>
            </div>
            <div className="h-1 w-full bg-bronze/20 overflow-hidden">
               <motion.div className="h-full bg-gold" initial={{ x: '-100%' }} animate={{ x: '0%' }} transition={{ duration: 1.5 }} />
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto cmd-scroll p-4 flex flex-col gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id as CategoryKey)}
                className={`flex flex-col p-3 transition-all relative group overflow-hidden ${activeTab === cat.id ? 'bg-bronze/15 border border-bronze/40' : 'hover:bg-bronze/5 border border-transparent'}`}
              >
                <div className="flex items-center gap-3">
                  <cat.Icon className={`w-4 h-4 ${activeTab === cat.id ? 'text-gold-bright' : 'text-gold-dim'}`} />
                  <span className={`font-pixel text-[8px] tracking-wider ${activeTab === cat.id ? 'text-gold' : 'text-gold-dim group-hover:text-gold'}`}>
                    {cat.label}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 pl-7">
                   <span className="font-pixel text-[5px] text-gold-dim/40 uppercase tracking-[0.2em]">{cat.status}</span>
                   {activeTab === cat.id && <motion.div layoutId="active-indicator" className="w-1.5 h-1.5 bg-gold-bright shadow-[0_0_8px_#d4a847]" />}
                </div>
              </button>
            ))}
          </nav>

          <div className="p-6 mt-auto border-t border-bronze/20 opacity-40">
            <div className="font-pixel text-[6px] text-gold-dim uppercase tracking-[0.3em]">Hệ Thống Phục Chế v2.0</div>
            <div className="font-pixel text-[5px] text-gold-dim/50 mt-1 uppercase">Mã Hồ Sơ: NF-ARK-1975</div>
          </div>
        </aside>

        {/* CENTER CONTENT: Immersive Viewport */}
        <main className="flex-1 flex flex-col relative z-10 bg-[url('https://www.transparenttextures.com/patterns/aged-paper.png')] overflow-hidden">
          {/* Header */}
          <header className="h-20 border-b border-bronze/20 flex items-center justify-between px-8 bg-ink/20">
            <div className="flex flex-col">
              <h1 className="font-pixel text-xl text-gold-bright tracking-[0.1em] uppercase drop-shadow-lg">
                {CATEGORIES.find(c => c.id === activeTab)?.label}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                 <span className="font-pixel text-[7px] text-gold-dim uppercase tracking-widest">Lưu trữ chiến dịch</span>
                 <span className="w-1 h-1 bg-bronze/40 rounded-full" />
                 <span className="font-pixel text-[7px] text-gold-dim uppercase tracking-widest">{era.toUpperCase()}</span>
              </div>
            </div>

            <button 
              onClick={onClose}
              className="p-3 border border-bronze/20 rounded hover:border-gold hover:text-gold transition-all text-gold-dim group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
            </button>
          </header>

          {/* Content Area with heavy transition */}
          <section className="flex-1 overflow-y-auto cmd-scroll relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="h-full"
              >
                {activeTab === 'journal' && <CampaignJournal store={store} />}
                {activeTab === 'philosophy' && <PhilosophyArchive />}
                {activeTab === 'map' && <CampaignMap store={store} />}
                {activeTab === 'companions' && <CompanionArchive />}
                {activeTab === 'memories' && <MemoryLibrary store={store} />}
                {activeTab === 'manual' && <FieldManual />}
              </motion.div>
            </AnimatePresence>
          </section>

          {/* Corner Decorations */}
          <div className="absolute top-0 right-0 w-24 h-24 pointer-events-none border-t-2 border-r-2 border-bronze/10" />
          <div className="absolute bottom-0 left-0 w-24 h-24 pointer-events-none border-b-2 border-l-2 border-bronze/10" />
        </main>
      </motion.div>
    </motion.div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VIETNAMESE_QUOTES, type VietnameseQuote } from '@/core/quotes';
import { Flame, Quote as QuoteIcon, Search } from 'lucide-react';

export function PhilosophyArchive() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const categories = ['all', 'perseverance', 'discipline', 'patriotism', 'learning', 'resilience'];

  const filteredQuotes = selectedCategory === 'all' 
    ? VIETNAMESE_QUOTES 
    : VIETNAMESE_QUOTES.filter(q => q.category === selectedCategory);

  return (
    <div className="p-8 max-w-5xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
        <div className="max-w-xl">
           <div className="font-pixel text-[6px] text-gold-dim uppercase tracking-[0.4em] mb-2">Trung Tâm Lưu Trữ</div>
           <h2 className="font-pixel text-2xl text-gold-bright tracking-wider uppercase">Kho Tư Tưởng & Ý Chí</h2>
           <p className="font-serif text-[12px] text-gold-dim/60 leading-relaxed mt-2 italic">
             "Kỷ luật là sức mạnh, kiên trì là con đường duy nhất dẫn đến ngày toàn thắng."
           </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 font-pixel text-[7px] uppercase tracking-widest border transition-all ${selectedCategory === cat ? 'bg-gold text-ink border-gold' : 'border-bronze/40 text-gold-dim hover:border-gold/60'}`}
            >
              {cat === 'all' ? 'Tất cả' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <AnimatePresence mode="popLayout">
          {filteredQuotes.map((q, i) => (
            <motion.div
              key={q.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="relative p-8 border border-bronze/20 bg-ink/40 group hover:border-gold/30 transition-all cursor-default"
              style={{
                backgroundImage: 'url("https://www.transparenttextures.com/patterns/aged-paper.png")',
              }}
            >
              {/* Rarity Stamp */}
              {q.rarity === 'legendary' && (
                <div className="absolute -top-3 -right-3 w-16 h-16 border-2 border-gold/40 rounded-full flex items-center justify-center rotate-12 opacity-40 group-hover:opacity-80 transition-opacity">
                  <div className="font-pixel text-[6px] text-gold uppercase tracking-tighter text-center leading-none">
                    TÀI LIỆU<br/>TỐI MẬT
                  </div>
                </div>
              )}

              <QuoteIcon className="text-bronze/30 mb-4 group-hover:text-gold/40 transition-colors" size={24} />
              
              <div className="font-serif text-[15px] text-gold-bright leading-relaxed mb-6 italic min-h-[60px]">
                "{q.text}"
              </div>

              <div className="flex items-center justify-between mt-auto pt-4 border-t border-bronze/10">
                <div className="flex flex-col">
                  <span className="font-pixel text-[8px] text-gold tracking-wider">{q.author.toUpperCase()}</span>
                  <span className="font-pixel text-[5px] text-gold-dim/50 uppercase mt-1">
                    {q.category} {q.year ? `— ${q.year}` : ''}
                  </span>
                </div>
                
                <div className="opacity-20 group-hover:opacity-100 transition-opacity">
                  <Flame size={14} className="text-gold" />
                </div>
              </div>

              {/* Decorative corners */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-bronze/30" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-bronze/30" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

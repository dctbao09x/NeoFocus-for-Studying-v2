export type QuoteCategory = 'patriotism' | 'discipline' | 'perseverance' | 'unity' | 'learning' | 'peace' | 'resilience';
export type QuoteRarity = 'common' | 'rare' | 'legendary';

export interface VietnameseQuote {
  id: string;
  text: string;
  author: string;
  category: QuoteCategory;
  rarity?: QuoteRarity;
  year?: string;
  source?: string;
}

export const VIETNAMESE_QUOTES: VietnameseQuote[] = [
  // --- PERSEVERANCE (Kiên Trì) ---
  {
    id: 'pers-001',
    text: `Có công mài sắt,
có ngày nên kim.`,
    author: 'Tục ngữ Việt Nam',
    category: 'perseverance',
    rarity: 'common'
  },
  {
    id: 'pers-002',
    text: `Không có việc gì khó,
Chỉ sợ lòng không bền,
Đào núi và lấp biển,
Quyết chí ắt làm nên.`,
    author: 'Hồ Chí Minh',
    category: 'perseverance',
    rarity: 'legendary',
    year: '1950'
  },
  {
    id: 'pers-003',
    text: `Lửa thử vàng,
gian nan thử sức.`,
    author: 'Tục ngữ Việt Nam',
    category: 'perseverance',
    rarity: 'common'
  },
  {
    id: 'pers-004',
    text: `Thất bại là mẹ
của thành công.`,
    author: 'Tục ngữ Việt Nam',
    category: 'perseverance',
    rarity: 'common'
  },
  {
    id: 'pers-005',
    text: `Nước chảy đá mòn.`,
    author: 'Tục ngữ Việt Nam',
    category: 'perseverance',
    rarity: 'common'
  },

  // --- DISCIPLINE (Kỷ Luật) ---
  {
    id: 'disc-001',
    text: `Kỷ luật là sức mạnh
của quân đội.`,
    author: 'Hồ Chí Minh',
    category: 'discipline',
    rarity: 'rare'
  },
  {
    id: 'disc-002',
    text: `Việc hôm nay chớ để
đến ngày mai.`,
    author: 'Tục ngữ Việt Nam',
    category: 'discipline',
    rarity: 'common'
  },
  {
    id: 'disc-003',
    text: `Quân lệnh như sơn.`,
    author: 'Thành ngữ Việt Nam',
    category: 'discipline',
    rarity: 'rare'
  },

  // --- PATRIOTISM (Lòng Yêu Nước) ---
  {
    id: 'pat-001',
    text: `Các Vua Hùng đã có công dựng nước,
Bác cháu ta phải cùng nhau giữ lấy nước.`,
    author: 'Hồ Chí Minh',
    category: 'patriotism',
    rarity: 'legendary',
    year: '1954'
  },
  {
    id: 'pat-002',
    text: `Không có gì quý hơn
Độc lập, Tự do.`,
    author: 'Hồ Chí Minh',
    category: 'patriotism',
    rarity: 'legendary',
    year: '1966'
  },
  {
    id: 'pat-003',
    text: `Sông núi nước Nam vua Nam ở,
Rành rành định phận tại sách trời.`,
    author: 'Lý Thường Kiệt',
    category: 'patriotism',
    rarity: 'legendary',
    source: 'Nam Quốc Sơn Hà'
  },
  {
    id: 'pat-004',
    text: `Yêu Tổ quốc, yêu đồng bào.
Học tập tốt, lao động tốt.`,
    author: 'Hồ Chí Minh',
    category: 'patriotism',
    rarity: 'rare'
  },

  // --- UNITY (Đoàn Kết) ---
  {
    id: 'uni-001',
    text: `Đoàn kết, đoàn kết, đại đoàn kết,
Thành công, thành công, đại thành công.`,
    author: 'Hồ Chí Minh',
    category: 'unity',
    rarity: 'legendary'
  },
  {
    id: 'uni-002',
    text: `Một cây làm chẳng nên non,
Ba cây chụm lại nên hòn núi cao.`,
    author: 'Tục ngữ Việt Nam',
    category: 'unity',
    rarity: 'common'
  },
  {
    id: 'uni-003',
    text: `Bầu ơi thương lấy bí cùng,
Tuy rằng khác giống nhưng chung một giàn.`,
    author: 'Ca dao Việt Nam',
    category: 'unity',
    rarity: 'common'
  },
  {
    id: 'uni-004',
    text: `Lá lành đùm lá rách.`,
    author: 'Tục ngữ Việt Nam',
    category: 'unity',
    rarity: 'common'
  },

  // --- LEARNING & SELF-IMPROVEMENT ---
  {
    id: 'learn-001',
    text: `Học, học nữa, học mãi.`,
    author: 'V.I. Lênin',
    category: 'learning',
    rarity: 'rare'
  },
  {
    id: 'learn-002',
    text: `Đi một ngày đàng,
học một sàng khôn.`,
    author: 'Tục ngữ Việt Nam',
    category: 'learning',
    rarity: 'common'
  },
  {
    id: 'learn-003',
    text: `Học thầy không tày học bạn.`,
    author: 'Tục ngữ Việt Nam',
    category: 'learning',
    rarity: 'common'
  },
  {
    id: 'learn-004',
    text: `Dốt đến đâu,
học lâu cũng biết.`,
    author: 'Tục ngữ Việt Nam',
    category: 'learning',
    rarity: 'common'
  },
  {
    id: 'learn-005',
    text: `Muốn biết phải hỏi,
muốn giỏi phải học.`,
    author: 'Tục ngữ Việt Nam',
    category: 'learning',
    rarity: 'common'
  },

  // --- PEACE & RESILIENCE ---
  {
    id: 'peace-001',
    text: `Gian nan rèn luyện
thành công huy hoàng.`,
    author: 'Khuyết danh',
    category: 'resilience',
    rarity: 'rare'
  },
  {
    id: 'peace-002',
    text: `Sau cơn mưa,
trời lại sáng.`,
    author: 'Tục ngữ Việt Nam',
    category: 'peace',
    rarity: 'common'
  },
  {
    id: 'peace-003',
    text: `Bàn tay ta làm nên tất cả,
Có sức người sỏi đá cũng thành cơm.`,
    author: 'Hoàng Trung Thông',
    category: 'resilience',
    rarity: 'rare'
  }
];

/** Utility: Get daily quote (stable based on date) */
export function getDailyQuote(): VietnameseQuote {
  const today = new Date();
  const seed = today.getFullYear() * 1000 + (today.getMonth() + 1) * 100 + today.getDate();
  return VIETNAMESE_QUOTES[seed % VIETNAMESE_QUOTES.length];
}

/** Utility: Get random quote from pool */
export function getRandomQuote(): VietnameseQuote {
  const index = Math.floor(Math.random() * VIETNAMESE_QUOTES.length);
  return VIETNAMESE_QUOTES[index];
}

/** Utility: Filtered random quote */
export function getRandomQuoteByCategory(category: QuoteCategory): VietnameseQuote {
  const filtered = VIETNAMESE_QUOTES.filter(q => q.category === category);
  if (filtered.length === 0) return getRandomQuote();
  return filtered[Math.floor(Math.random() * filtered.length)];
}

/** Utility: State-aware random quote selection */
export function getContextualQuote(appState: 'war' | 'focus' | 'break' | 'achievement'): VietnameseQuote {
  switch (appState) {
    case 'war': return getRandomQuoteByCategory('patriotism');
    case 'focus': return getRandomQuoteByCategory('perseverance');
    case 'break': return getRandomQuoteByCategory('learning');
    case 'achievement': return getRandomQuoteByCategory('unity');
    default: return getRandomQuote();
  }
}

/** Utility: Shuffle (for batch display if needed) */
export function shuffleQuotes(quotes: VietnameseQuote[]): VietnameseQuote[] {
  return [...quotes].sort(() => Math.random() - 0.5);
}

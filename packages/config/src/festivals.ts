/**
 * Festival calendar for ParentAssist.
 * Dates are approximate and shift each year by the Hindu/Sikh lunisolar calendar.
 * The app fetches authoritative dates from the backend; this file is for
 * static config and category metadata only.
 */

export type FestivalId =
  | 'diwali'
  | 'holi'
  | 'navratri'
  | 'dussehra'
  | 'ganesh_chaturthi'
  | 'raksha_bandhan'
  | 'janmashtami'
  | 'baisakhi'
  | 'makar_sankranti'
  | 'gudi_padwa'
  | 'durga_puja'
  | 'ugadi'
  | 'onam'
  | 'pongal'
  | 'eid_al_fitr'
  | 'eid_al_adha'
  | 'christmas'
  | 'good_friday'
  | 'easter'
  | 'lunar_new_year'
  | 'halloween'
  | 'new_years_eve'
  | 'new_year';

export interface FestivalMeta {
  id: FestivalId;
  name: string;
  emoji: string;
  primaryColor: string;
  accentColor: string;
  approximate_month: number;
  description: string;
  tags: string[];
  group: 'indian' | 'multicultural';
}

export const FESTIVALS: Record<FestivalId, FestivalMeta> = {
  // ── Indian festivals ────────────────────────────────────────────────────
  diwali: {
    id: 'diwali', name: 'Diwali', emoji: '🪔',
    primaryColor: '#FF8200', accentColor: '#FFC940',
    approximate_month: 10, group: 'indian',
    description: 'Festival of lights — sweets, diyas, fireworks and family.',
    tags: ['lights', 'sweets', 'family', 'prayer'],
  },
  holi: {
    id: 'holi', name: 'Holi', emoji: '🎨',
    primaryColor: '#E91E63', accentColor: '#FF9800',
    approximate_month: 3, group: 'indian',
    description: 'Festival of colours — spring celebration of love and renewal.',
    tags: ['colours', 'spring', 'outdoor', 'family'],
  },
  navratri: {
    id: 'navratri', name: 'Navratri', emoji: '💃',
    primaryColor: '#9C27B0', accentColor: '#FF8200',
    approximate_month: 10, group: 'indian',
    description: 'Nine nights of the goddess — garba, fasting, and colour dressing.',
    tags: ['dance', 'fasting', 'music', 'prayer'],
  },
  dussehra: {
    id: 'dussehra', name: 'Dussehra', emoji: '🏹',
    primaryColor: '#FF5722', accentColor: '#FFC107',
    approximate_month: 10, group: 'indian',
    description: 'Triumph of good over evil — Ramlila, effigies, and celebration.',
    tags: ['mythology', 'crafts', 'storytelling'],
  },
  ganesh_chaturthi: {
    id: 'ganesh_chaturthi', name: 'Ganesh Chaturthi', emoji: '🐘',
    primaryColor: '#FF9800', accentColor: '#4CAF50',
    approximate_month: 8, group: 'indian',
    description: 'Birthday of Lord Ganesha — modaks, processions, and prayer.',
    tags: ['sweets', 'crafts', 'prayer', 'family'],
  },
  raksha_bandhan: {
    id: 'raksha_bandhan', name: 'Raksha Bandhan', emoji: '🧵',
    primaryColor: '#E91E63', accentColor: '#FFC940',
    approximate_month: 8, group: 'indian',
    description: 'Bond between siblings — rakhi tying and sweets.',
    tags: ['family', 'crafts', 'sweets', 'siblings'],
  },
  janmashtami: {
    id: 'janmashtami', name: 'Janmashtami', emoji: '🦚',
    primaryColor: '#3F51B5', accentColor: '#FFC940',
    approximate_month: 8, group: 'indian',
    description: "Krishna's birthday — fasting, bhajans, dahi handi.",
    tags: ['devotion', 'fasting', 'music', 'storytelling'],
  },
  baisakhi: {
    id: 'baisakhi', name: 'Baisakhi', emoji: '🌾',
    primaryColor: '#FFEB3B', accentColor: '#FF9800',
    approximate_month: 4, group: 'indian',
    description: 'Punjabi harvest festival — bhangra, langar, and gratitude.',
    tags: ['harvest', 'dance', 'food', 'community'],
  },
  makar_sankranti: {
    id: 'makar_sankranti', name: 'Makar Sankranti', emoji: '🪁',
    primaryColor: '#FFA000', accentColor: '#4CAF50',
    approximate_month: 1, group: 'indian',
    description: 'Harvest festival — kite flying, til-gul sweets, and bonfires.',
    tags: ['harvest', 'kites', 'sweets', 'family'],
  },
  gudi_padwa: {
    id: 'gudi_padwa', name: 'Gudi Padwa', emoji: '🏳️',
    primaryColor: '#FF9800', accentColor: '#9C27B0',
    approximate_month: 3, group: 'indian',
    description: 'Maharashtrian New Year — gudi hoisting, rangoli, and puran poli.',
    tags: ['new-year', 'cooking', 'decor', 'maharashtrian'],
  },
  durga_puja: {
    id: 'durga_puja', name: 'Durga Puja', emoji: '🌺',
    primaryColor: '#D32F2F', accentColor: '#FFC107',
    approximate_month: 10, group: 'indian',
    description: 'Bengali celebration of Goddess Durga — pandal hopping, feasting, and sindoor khela.',
    tags: ['prayer', 'art', 'family', 'bengali'],
  },
  ugadi: {
    id: 'ugadi', name: 'Ugadi', emoji: '🥭',
    primaryColor: '#8BC34A', accentColor: '#FF9800',
    approximate_month: 3, group: 'indian',
    description: 'Telugu/Kannada New Year — pachadi (six-taste chutney) and new beginnings.',
    tags: ['new-year', 'cooking', 'south-indian'],
  },
  onam: {
    id: 'onam', name: 'Onam', emoji: '🌸',
    primaryColor: '#FF9800', accentColor: '#4CAF50',
    approximate_month: 8, group: 'indian',
    description: 'Kerala harvest festival — sadya feast, pookalam flower art, boat races.',
    tags: ['harvest', 'cooking', 'art', 'kerala'],
  },
  pongal: {
    id: 'pongal', name: 'Pongal', emoji: '🍚',
    primaryColor: '#FF8F00', accentColor: '#4CAF50',
    approximate_month: 1, group: 'indian',
    description: 'South Indian harvest festival — sweet rice, kolam, and gratitude.',
    tags: ['harvest', 'cooking', 'family', 'south-indian'],
  },
  eid_al_fitr: {
    id: 'eid_al_fitr', name: 'Eid al-Fitr', emoji: '🌙',
    primaryColor: '#4CAF50', accentColor: '#FFC940',
    approximate_month: 4, group: 'indian',
    description: 'End of Ramadan — feasting, gifts, and family visits.',
    tags: ['prayer', 'food', 'family', 'gifts'],
  },
  // ── Multicultural festivals ─────────────────────────────────────────────
  eid_al_adha: {
    id: 'eid_al_adha', name: 'Eid al-Adha', emoji: '🕌',
    primaryColor: '#009688', accentColor: '#FFC940',
    approximate_month: 6, group: 'multicultural',
    description: 'Festival of sacrifice — prayer, feasting, charity.',
    tags: ['prayer', 'family', 'charity', 'food'],
  },
  christmas: {
    id: 'christmas', name: 'Christmas', emoji: '🎄',
    primaryColor: '#C62828', accentColor: '#388E3C',
    approximate_month: 12, group: 'multicultural',
    description: 'Celebrated by many Indian families — carols, gifts, and cake.',
    tags: ['family', 'gifts', 'crafts', 'baking'],
  },
  good_friday: {
    id: 'good_friday', name: 'Good Friday', emoji: '✝️',
    primaryColor: '#5D4037', accentColor: '#9E9E9E',
    approximate_month: 4, group: 'multicultural',
    description: 'Christian observance — reflection, hot cross buns, and family time.',
    tags: ['reflection', 'family', 'baking'],
  },
  easter: {
    id: 'easter', name: 'Easter', emoji: '🐣',
    primaryColor: '#7B1FA2', accentColor: '#FFD54F',
    approximate_month: 4, group: 'multicultural',
    description: 'Spring celebration — egg hunts, chocolate, and family gatherings.',
    tags: ['family', 'crafts', 'baking', 'kids'],
  },
  lunar_new_year: {
    id: 'lunar_new_year', name: 'Lunar New Year', emoji: '🏮',
    primaryColor: '#C62828', accentColor: '#FDD835',
    approximate_month: 2, group: 'multicultural',
    description: 'Celebrated across Asia — dumplings, red envelopes, dragon dances.',
    tags: ['new-year', 'food', 'family', 'community'],
  },
  halloween: {
    id: 'halloween', name: 'Halloween', emoji: '🎃',
    primaryColor: '#E65100', accentColor: '#212121',
    approximate_month: 10, group: 'multicultural',
    description: 'Costumes, trick-or-treating, and spooky fun for kids.',
    tags: ['kids', 'crafts', 'outdoor', 'fun'],
  },
  new_years_eve: {
    id: 'new_years_eve', name: "New Year's Eve", emoji: '🎆',
    primaryColor: '#1A237E', accentColor: '#FFC940',
    approximate_month: 12, group: 'multicultural',
    description: 'Ring in the new year with fireworks, feasting, and family.',
    tags: ['family', 'celebration', 'food'],
  },
  new_year: {
    id: 'new_year', name: "New Year's Day", emoji: '🎆',
    primaryColor: '#1A237E', accentColor: '#FFC940',
    approximate_month: 1, group: 'multicultural',
    description: "Rang in with fireworks, resolutions, and family gatherings.",
    tags: ['family', 'celebration', 'reflection'],
  },
}

export const FESTIVAL_IDS = Object.keys(FESTIVALS) as FestivalId[]

// ── Authoritative festival dates (approximate, lunisolar — update annually) ──

const FESTIVAL_DATES: Partial<Record<FestivalId, string>> = {
  diwali:           '2025-10-20',
  navratri:         '2025-10-02',
  dussehra:         '2025-10-02',
  ganesh_chaturthi: '2025-08-27',
  raksha_bandhan:   '2025-08-09',
  janmashtami:      '2025-08-16',
  onam:             '2025-08-26',
  durga_puja:       '2025-10-02',
  eid_al_adha:      '2025-06-07',
  holi:             '2026-03-14',
  eid_al_fitr:      '2026-03-30',
  gudi_padwa:       '2026-03-19',
  ugadi:            '2026-03-19',
  baisakhi:         '2026-04-13',
  good_friday:      '2026-04-03',
  easter:           '2026-04-05',
  makar_sankranti:  '2026-01-14',
  pongal:           '2026-01-14',
  lunar_new_year:   '2026-02-17',
  christmas:        '2025-12-25',
  new_years_eve:    '2025-12-31',
  new_year:         '2026-01-01',
  halloween:        '2025-10-31',
}

export interface UpcomingFestivalInfo {
  key: FestivalId;
  name: string;
  emoji: string;
  primaryColor: string;
  accentColor: string;
  date: string;
  daysAway: number;
  group: 'indian' | 'multicultural';
}

/**
 * Returns festivals from enabledKeys sorted by daysAway ascending.
 * Only includes festivals that are today or in the future (within 365 days).
 */
export function getUpcomingFestivals(enabledKeys: FestivalId[]): UpcomingFestivalInfo[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const results: UpcomingFestivalInfo[] = [];

  for (const key of enabledKeys) {
    const meta = FESTIVALS[key];
    if (!meta) continue;

    let festDate: Date;
    const authoritative = FESTIVAL_DATES[key];

    if (authoritative) {
      festDate = new Date(authoritative);
      if (festDate < today) {
        festDate.setFullYear(festDate.getFullYear() + 1);
      }
    } else {
      const year =
        today.getMonth() + 1 > meta.approximate_month ||
        (today.getMonth() + 1 === meta.approximate_month && today.getDate() > 20)
          ? today.getFullYear() + 1
          : today.getFullYear();
      festDate = new Date(year, meta.approximate_month - 1, 15);
    }

    const daysAway = Math.round(
      (festDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysAway >= 0 && daysAway <= 365) {
      results.push({
        key,
        name: meta.name,
        emoji: meta.emoji,
        primaryColor: meta.primaryColor,
        accentColor: meta.accentColor,
        date: festDate.toISOString().slice(0, 10),
        daysAway,
        group: meta.group,
      });
    }
  }

  return results.sort((a, b) => a.daysAway - b.daysAway);
}

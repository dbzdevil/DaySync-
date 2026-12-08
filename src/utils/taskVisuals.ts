import type { Task, TaskAccent, TaskVisualThemeId } from '../types/task';

export interface TaskVisualDefinition {
  id: TaskVisualThemeId;
  label: string;
  subtitle: string;
  kind: 'photo' | 'poster';
  imageSrc?: string;
  recommendedAccent: TaskAccent;
  accentHex: string;
  secondaryHex: string;
  keywords: string[];
  fuzzyTokens?: string[];
  wikiFallbackQuery?: string;
}

export const TASK_VISUAL_THEMES: Record<TaskVisualThemeId, TaskVisualDefinition> = {
  bangladesh: {
    id: 'bangladesh',
    label: 'Bangladesh',
    subtitle: 'Dhaka · National Parliament',
    kind: 'photo',
    imageSrc: '/src/assets/images/task_bangladesh_dhaka_1796297065168.jpg',
    recommendedAccent: 'emerald',
    accentHex: '#10B981',
    secondaryHex: '#F43F5E',
    keywords: [
      'bangladesh',
      'bangla',
      'dhaka',
      'daka',
      'sheikh hasina',
      'shekh hasina',
      'shekh hasnia',
      'sheikh hasnia',
      'hasina',
      'hasnia',
      'awami',
      'yunus',
      'muhammad yunus',
      'chittagong',
      'chattogram',
      'sylhet',
      'padma',
      'sangsad',
      'bdt',
      'taka',
      'sundarban',
      'cox bazar',
      'mirpur',
      'khulna',
      'rajshahi',
    ],
    fuzzyTokens: ['hasina', 'bangladesh', 'dhaka', 'sheikh'],
    wikiFallbackQuery: 'Bangladesh Dhaka Jatiya Sangsad',
  },
  exam: {
    id: 'exam',
    label: 'Exam & Study',
    subtitle: 'Deep focus · Preparation',
    kind: 'photo',
    imageSrc: '/src/assets/images/task_exam_study_1796297065717.jpg',
    recommendedAccent: 'amber',
    accentHex: '#60A5FA',
    secondaryHex: '#F59E0B',
    keywords: [
      'exam',
      'exams',
      'exm',
      'test',
      'quiz',
      'study',
      'pariksha',
      'padhai',
      'padhna',
      'upsc',
      'jee',
      'neet',
      'ssc',
      'gate',
      'ielts',
      'toefl',
      'board',
      'college',
      'school',
      'university',
      'homework',
      'assignment',
      'syllabus',
      'revision',
      'revise',
      'notes',
      'lecture',
      'class',
      'paper',
      'marks',
      'result',
      'viva',
      'thesis',
      'book',
      'read',
      'reading',
      'learn',
      'course',
      'math',
      'maths',
      'physics',
      'chemistry',
      'biology',
      'science',
      'history',
      'geography',
      'chapter',
    ],
    fuzzyTokens: ['exam', 'study', 'pariksha', 'syllabus', 'revision'],
    wikiFallbackQuery: 'University study desk books',
  },
  india: {
    id: 'india',
    label: 'India',
    subtitle: 'Bharat · Heritage & News',
    kind: 'poster',
    recommendedAccent: 'coral',
    accentHex: '#FB923C',
    secondaryHex: '#34D399',
    keywords: [
      'india',
      'indian',
      'bharat',
      'hindustan',
      'modi',
      'narendra modi',
      'delhi',
      'new delhi',
      'mumbai',
      'bangalore',
      'bengaluru',
      'kolkata',
      'chennai',
      'hyderabad',
      'pune',
      'jaipur',
      'taj mahal',
      'isro',
      'lok sabha',
      'sansad',
      'bjp',
      'congress',
      'kashmir',
      'ayodhya',
      'varanasi',
      'lucknow',
      'patna',
      'gujarat',
      'maharashtra',
      'rbi',
      'aadhaar',
      'pan card',
    ],
    fuzzyTokens: ['india', 'bharat', 'mumbai', 'delhi', 'narendra'],
    wikiFallbackQuery: 'India Gate New Delhi',
  },
  video: {
    id: 'video',
    label: 'Video & Creative',
    subtitle: 'Studio · Cinema & Design',
    kind: 'photo',
    imageSrc: '/src/assets/images/task_creative_video_1796297066100.jpg',
    recommendedAccent: 'violet',
    accentHex: '#A78BFA',
    secondaryHex: '#F59E0B',
    keywords: [
      'video',
      'youtube',
      'yt',
      'reel',
      'reels',
      'insta',
      'instagram',
      'shorts',
      'tiktok',
      'edit',
      'editing',
      'premiere',
      'davinci',
      'after effects',
      'camera',
      'shoot',
      'vlog',
      'thumbnail',
      'design',
      'figma',
      'photoshop',
      'poster',
      'logo',
      'banner',
      'cinema',
      'movie',
      'film',
      'anime',
      'netflix',
      'podcast',
      'stream',
      'content',
      'script',
      'photo',
      'render',
    ],
    fuzzyTokens: ['video', 'youtube', 'thumbnail', 'design', 'camera'],
    wikiFallbackQuery: 'Cinema camera lens studio',
  },
  coding: {
    id: 'coding',
    label: 'Code & Tech',
    subtitle: 'Engineering · Ship & Build',
    kind: 'poster',
    recommendedAccent: 'indigo',
    accentHex: '#38BDF8',
    secondaryHex: '#818CF8',
    keywords: [
      'code',
      'coding',
      'program',
      'programming',
      'react',
      'javascript',
      'typescript',
      'python',
      'java',
      'html',
      'css',
      'api',
      'server',
      'deploy',
      'github',
      'git',
      'bug',
      'debug',
      'fix',
      'app',
      'website',
      'software',
      'ai',
      'ml',
      'database',
      'sql',
      'docker',
      'linux',
      'node',
      'nextjs',
      'dev',
      'frontend',
      'backend',
      'build',
      'leetcode',
      'dsa',
    ],
    fuzzyTokens: ['coding', 'python', 'javascript', 'github', 'deploy'],
    wikiFallbackQuery: 'Software engineering code',
  },
  cricket: {
    id: 'cricket',
    label: 'Cricket & Sports',
    subtitle: 'Matchday · Stadium Lights',
    kind: 'poster',
    recommendedAccent: 'lime',
    accentHex: '#34D399',
    secondaryHex: '#F43F5E',
    keywords: [
      'cricket',
      'ipl',
      'kohli',
      'virat',
      'rohit',
      'dhoni',
      'csk',
      'rcb',
      'wicket',
      'stadium',
      'world cup',
      't20',
      'odi',
      'football',
      'fifa',
      'messi',
      'ronaldo',
      'soccer',
      'badminton',
      'tennis',
      'chess',
      'match',
      'tournament',
      'sport',
      'sports',
      'gaming',
      'bgmi',
      'valorant',
    ],
    fuzzyTokens: ['cricket', 'football', 'kohli', 'stadium'],
    wikiFallbackQuery: 'Cricket stadium match',
  },
  fitness: {
    id: 'fitness',
    label: 'Fitness & Gym',
    subtitle: 'Strength · Active Energy',
    kind: 'photo',
    imageSrc: '/src/assets/images/task_fitness_wellness_1796297069091.jpg',
    recommendedAccent: 'teal',
    accentHex: '#22D3EE',
    secondaryHex: '#34D399',
    keywords: [
      'gym',
      'workout',
      'exercise',
      'run',
      'running',
      'jog',
      'walk',
      'yoga',
      'meditate',
      'meditation',
      'fitness',
      'cardio',
      'weights',
      'protein',
      'diet',
      'stretch',
      'swim',
      'cycle',
      'cycling',
      'pushup',
      'abs',
      'chest',
      'leg day',
      'sleep',
      'water',
      'hydrate',
      'morning walk',
    ],
    fuzzyTokens: ['workout', 'exercise', 'fitness', 'yoga'],
    wikiFallbackQuery: 'Gym workout dumbbell',
  },
  finance: {
    id: 'finance',
    label: 'Finance & Money',
    subtitle: 'Payments · Growth & Bills',
    kind: 'poster',
    recommendedAccent: 'amber',
    accentHex: '#FBBF24',
    secondaryHex: '#34D399',
    keywords: [
      'money',
      'bank',
      'salary',
      'rent',
      'bill',
      'bills',
      'emi',
      'loan',
      'tax',
      'gst',
      'itr',
      'upi',
      'pay',
      'payment',
      'invoice',
      'budget',
      'invest',
      'stock',
      'stocks',
      'nifty',
      'sensex',
      'crypto',
      'bitcoin',
      'btc',
      'sip',
      'mutual fund',
      'insurance',
      'credit card',
      'paise',
      'kharcha',
      'fee',
      'fees',
      'recharge',
    ],
    fuzzyTokens: ['salary', 'payment', 'invoice', 'bitcoin', 'finance'],
    wikiFallbackQuery: 'Finance stock market',
  },
  medical: {
    id: 'medical',
    label: 'Health & Care',
    subtitle: 'Clinic · Care & Checkup',
    kind: 'poster',
    recommendedAccent: 'ruby',
    accentHex: '#FB7185',
    secondaryHex: '#38BDF8',
    keywords: [
      'doctor',
      'hospital',
      'clinic',
      'medicine',
      'tablet',
      'pill',
      'dawai',
      'checkup',
      'blood test',
      'dentist',
      'pharmacy',
      'health',
      'prescription',
      'therapy',
      'vaccine',
      'eye test',
      'skin',
      'medical',
    ],
    fuzzyTokens: ['doctor', 'hospital', 'medicine', 'dentist'],
    wikiFallbackQuery: 'Medical stethoscope clinic',
  },
  food: {
    id: 'food',
    label: 'Food & Cafe',
    subtitle: 'Dining · Taste & Grocery',
    kind: 'poster',
    recommendedAccent: 'coral',
    accentHex: '#F59E0B',
    secondaryHex: '#FB7185',
    keywords: [
      'food',
      'dinner',
      'lunch',
      'breakfast',
      'coffee',
      'chai',
      'tea',
      'cafe',
      'restaurant',
      'zomato',
      'swiggy',
      'pizza',
      'biryani',
      'cook',
      'cooking',
      'recipe',
      'grocery',
      'groceries',
      'sabzi',
      'milk',
      'kitchen',
      'cake',
      'snack',
      'meal',
      'buy vegetables',
      'market',
    ],
    fuzzyTokens: ['dinner', 'grocery', 'coffee', 'biryani', 'restaurant'],
    wikiFallbackQuery: 'Espresso coffee gourmet meal',
  },
  celebration: {
    id: 'celebration',
    label: 'Events & Family',
    subtitle: 'Moments · Celebration',
    kind: 'poster',
    recommendedAccent: 'fuchsia',
    accentHex: '#F472B6',
    secondaryHex: '#FBBF24',
    keywords: [
      'birthday',
      'bday',
      'party',
      'wedding',
      'shaadi',
      'anniversary',
      'festival',
      'diwali',
      'eid',
      'holi',
      'christmas',
      'new year',
      'gift',
      'present',
      'celebrate',
      'family',
      'friends',
      'puja',
      'temple',
      'mandir',
      'masjid',
      'mom',
      'dad',
      'parents',
      'call home',
    ],
    fuzzyTokens: ['birthday', 'wedding', 'anniversary', 'festival'],
    wikiFallbackQuery: 'Fireworks celebration night',
  },
  music: {
    id: 'music',
    label: 'Music & Audio',
    subtitle: 'Sound · Rhythm & Vibes',
    kind: 'poster',
    recommendedAccent: 'pink',
    accentHex: '#C084FC',
    secondaryHex: '#38BDF8',
    keywords: [
      'music',
      'song',
      'songs',
      'gaana',
      'spotify',
      'guitar',
      'piano',
      'sing',
      'concert',
      'album',
      'beat',
      'audio',
      'track',
      'dj',
      'playlist',
      'violin',
      'flute',
      'lyrics',
    ],
    fuzzyTokens: ['music', 'guitar', 'concert', 'spotify'],
    wikiFallbackQuery: 'Vinyl record music studio',
  },
  travel: {
    id: 'travel',
    label: 'Travel & World',
    subtitle: 'Skyline · Journey & Places',
    kind: 'photo',
    imageSrc: '/src/assets/images/task_travel_world_1796297067819.jpg',
    recommendedAccent: 'cyan',
    accentHex: '#F59E0B',
    secondaryHex: '#60A5FA',
    keywords: [
      'travel',
      'trip',
      'flight',
      'airport',
      'train',
      'irctc',
      'ticket',
      'hotel',
      'vacation',
      'holiday',
      'tour',
      'passport',
      'visa',
      'luggage',
      'pack',
      'drive',
      'roadtrip',
      'uber',
      'cab',
      'metro',
      'bus',
      'dubai',
      'london',
      'paris',
      'tokyo',
      'japan',
      'singapore',
      'europe',
      'new york',
      'usa',
      'america',
      'trump',
      'uk',
      'russia',
      'china',
      'pakistan',
      'nepal',
      'sri lanka',
      'world',
      'global',
      'city',
      'goa',
      'manali',
      'ladakh',
      'eiffel',
    ],
    fuzzyTokens: ['travel', 'flight', 'airport', 'dubai', 'london', 'america'],
    wikiFallbackQuery: 'City skyline twilight travel',
  },
  work: {
    id: 'work',
    label: 'Work & Inbox',
    subtitle: 'Workspace · Focus & Mail',
    kind: 'photo',
    imageSrc: '/src/assets/images/task_work_workspace_1796297068839.jpg',
    recommendedAccent: 'sapphire',
    accentHex: '#818CF8',
    secondaryHex: '#38BDF8',
    keywords: [
      'email',
      'emails',
      'mail',
      'gmail',
      'inbox',
      'reply',
      'urgent',
      'client',
      'meeting',
      'meet',
      'call',
      'zoom',
      'office',
      'work',
      'report',
      'update',
      'progress',
      'priority',
      'priorities',
      'boss',
      'team',
      'standup',
      'deck',
      'slide',
      'presentation',
      'resume',
      'interview',
      'job',
      'hr',
      'manager',
      'deadline',
      'project',
      'proposal',
      'contract',
      'follow up',
      'followup',
      'review',
    ],
    fuzzyTokens: ['email', 'meeting', 'client', 'office', 'report', 'interview'],
    wikiFallbackQuery: 'Modern minimalist workspace desk',
  },
  doodle: {
    id: 'doodle',
    label: 'Text Art',
    subtitle: 'Typography · Made from task text',
    kind: 'poster',
    recommendedAccent: 'cyan',
    accentHex: '#38BDF8',
    secondaryHex: '#C084FC',
    keywords: [],
  },
  default: {
    id: 'default',
    label: 'Daily Focus',
    subtitle: 'Signature · Titanium Flow',
    kind: 'photo',
    imageSrc: '/src/assets/images/apple_titanium_ribbons_1796230580821.jpg',
    recommendedAccent: 'violet',
    accentHex: '#818CF8',
    secondaryHex: '#38BDF8',
    keywords: [],
  },
};

export const TASK_VISUAL_THEME_LIST: TaskVisualDefinition[] = [
  TASK_VISUAL_THEMES.doodle,
  TASK_VISUAL_THEMES.exam,
  TASK_VISUAL_THEMES.bangladesh,
  TASK_VISUAL_THEMES.india,
  TASK_VISUAL_THEMES.work,
  TASK_VISUAL_THEMES.video,
  TASK_VISUAL_THEMES.coding,
  TASK_VISUAL_THEMES.fitness,
  TASK_VISUAL_THEMES.travel,
  TASK_VISUAL_THEMES.cricket,
  TASK_VISUAL_THEMES.finance,
  TASK_VISUAL_THEMES.medical,
  TASK_VISUAL_THEMES.food,
  TASK_VISUAL_THEMES.celebration,
  TASK_VISUAL_THEMES.music,
  TASK_VISUAL_THEMES.default,
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

// Specific domain order: geographic / iconic topics take priority over generic words like "review" or "update"
const MATCH_PRIORITY_ORDER: TaskVisualThemeId[] = [
  'bangladesh',
  'india',
  'exam',
  'cricket',
  'video',
  'coding',
  'finance',
  'medical',
  'fitness',
  'food',
  'celebration',
  'music',
  'travel',
  'work',
];

export function matchTaskVisualTheme(title: string, notes = ''): TaskVisualThemeId {
  const combined = normalizeText(`${title} ${notes}`);
  if (!combined) return 'default';

  const padded = ` ${combined} `;
  const words = combined.split(' ').filter(Boolean);

  let bestTheme: TaskVisualThemeId = 'default';
  let bestScore = 0;

  for (let idx = 0; idx < MATCH_PRIORITY_ORDER.length; idx++) {
    const themeId = MATCH_PRIORITY_ORDER[idx];
    const def = TASK_VISUAL_THEMES[themeId];
    let score = 0;

    for (const kw of def.keywords) {
      if (kw.includes(' ')) {
        if (padded.includes(` ${kw} `)) {
          score += 12;
        }
      } else {
        if (padded.includes(` ${kw} `)) {
          score += kw.length >= 5 ? 8 : 6;
        } else if (kw.length >= 4 && combined.includes(kw)) {
          score += 4;
        }
      }
    }

    // Typo tolerance for key entity words (e.g. "shekh hasnia" -> "hasina", "exm" -> "exam")
    if (score === 0 && def.fuzzyTokens) {
      for (const word of words) {
        if (word.length < 4) continue;
        for (const target of def.fuzzyTokens) {
          const maxDist = target.length >= 6 ? 2 : 1;
          if (Math.abs(word.length - target.length) <= maxDist) {
            if (levenshtein(word, target) <= maxDist) {
              score += 7;
            }
          }
        }
      }
    }

    // Specific subject domains (bangladesh, exam, video, etc.) take precedence over generic work words ("review", "client", "update")
    if (score > 0) {
      const domainMultiplier = themeId === 'work' ? 0.35 : 1;
      const specificityBonus = (MATCH_PRIORITY_ORDER.length - idx) * 0.15;
      const totalScore = score * domainMultiplier + specificityBonus;
      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestTheme = themeId;
      }
    }
  }

  return bestTheme;
}

export function resolveTaskVisual(
  task: Pick<Task, 'title' | 'notes' | 'visualTheme' | 'customImageUrl'>
): {
  theme: TaskVisualDefinition;
  customImageUrl?: string;
} {
  let themeId: TaskVisualThemeId;
  if (task.visualTheme && TASK_VISUAL_THEMES[task.visualTheme]) {
    themeId = task.visualTheme;
  } else {
    const matched = matchTaskVisualTheme(task.title, task.notes);
    themeId = matched === 'default' && task.title.trim().length > 0 ? 'doodle' : matched;
  }

  return {
    theme: TASK_VISUAL_THEMES[themeId],
    customImageUrl: task.customImageUrl?.trim() || undefined,
  };
}

/**
 * Builds a clean search query for optional free keyless Wikipedia photo lookup,
 * normalizing common typos/aliases like "shekh hasnia" -> "Sheikh Hasina Bangladesh".
 */
export function buildFreePhotoSearchQuery(title: string): string {
  const cleaned = title.trim();
  if (!cleaned) return '';

  const norm = normalizeText(cleaned);
  if (norm.includes('hasnia') || norm.includes('shekh hasina') || norm.includes('sheikh hasina')) {
    return 'Sheikh Hasina Bangladesh';
  }
  if (norm === 'exam' || norm === 'exams' || norm === 'pariksha') {
    return 'Examination study';
  }
  if (norm.includes('modi') && !norm.includes('narendra')) {
    return 'Narendra Modi India';
  }

  // Strip common task-action filler words so Wikipedia finds the core subject cleanly
  const filler = new Set([
    'task',
    'todo',
    'reminder',
    'remind',
    'check',
    'review',
    'send',
    'daily',
    'today',
    'tomorrow',
    'urgent',
    'important',
    'complete',
    'finish',
    'make',
    'do',
    'for',
    'the',
    'and',
    'my',
    'to',
    'of',
    'in',
    'on',
    'ka',
    'ki',
    'ke',
    'hai',
    'krna',
    'karna',
  ]);

  const meaningful = cleaned
    .split(/\s+/)
    .filter((w) => !filler.has(w.toLowerCase().replace(/[^a-z0-9]/g, '')));

  return (meaningful.length > 0 ? meaningful.join(' ') : cleaned).slice(0, 72);
}

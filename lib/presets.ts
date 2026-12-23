import {
  AtmospherePreset,
  ContentCategory,
  DesignSettings,
  StoryContent,
  StoryProject,
  StyleTheme,
  ThemeId,
  TopScenePreset,
} from './types';

export const DEFAULT_WATERMARK = '@hilalfurqan';

export const TOP_SCENE_PRESETS: TopScenePreset[] = [
  {
    id: 'tangisan-fajar',
    label: 'Tangisan Fajar',
    subtitle: 'Sepertiga malam bersama Bilal',
    imagePath: '/assets/scenes/tangisan-fajar.jpg',
    focusY: 0.44,
  },
  {
    id: 'majelis-cahaya',
    label: 'Majelis Sahabat',
    subtitle: 'Sahabat dalam cahaya hangat',
    imagePath: '/assets/scenes/majelis-cahaya.jpg',
    focusY: 0.42,
  },
  {
    id: 'masjid-fajar',
    label: 'Masjid Fajar',
    subtitle: 'Lengkungan batu saat subuh',
    imagePath: '/assets/scenes/masjid-fajar.jpg',
    focusY: 0.48,
  },
  {
    id: 'malam-lentera',
    label: 'Malam Lentera',
    subtitle: 'Lentera, mushaf & bintang',
    imagePath: '/assets/scenes/malam-lentera.jpg',
    focusY: 0.45,
  },
  {
    id: 'oase-gurun',
    label: 'Oase Gurun',
    subtitle: 'Senja hangat di lembah pasir',
    imagePath: '/assets/scenes/oase-gurun.jpg',
    focusY: 0.56,
  },
];

export const CATEGORY_OPTIONS: Array<{ id: ContentCategory; label: string }> = [
  { id: 'doa-syafaat', label: 'Doa & Syafaat' },
  { id: 'hadits-pilihan', label: 'Hadits Pilihan' },
  { id: 'kisah-sahabat', label: 'Kisah Sahabat' },
  { id: 'nasihat-hidup', label: 'Nasihat Kehidupan' },
  { id: 'tadabbur-ayat', label: 'Tadabbur Ayat' },
  { id: 'sejarah-islam', label: 'Sejarah Islam' },
];

export const STYLE_THEMES: Record<ThemeId, StyleTheme> = {
  'emas-klasik': {
    id: 'emas-klasik',
    label: 'Emas Klasik',
    description: 'Identik dengan format viral Reels & Shorts: banner kuning emas dan kartu putih kontras.',
    bannerBg: '#F6DC2E',
    bannerText: '#141414',
    bannerBorder: '#E5C61B',
    cardBg: '#FFFFFF',
    cardText: '#1A1A1A',
    cardSubText: '#333333',
    bridgeText: '#FFFFFF',
    bridgeShadow: 'rgba(0, 0, 0, 0.85)',
    watermarkText: 'rgba(255, 255, 255, 0.92)',
    progressColor: '#F6DC2E',
    particleColor: 'rgba(255, 232, 130, 0.72)',
    swatchPrimary: '#F6DC2E',
    swatchSecondary: '#FFFFFF',
  },
  'malam-zamrud': {
    id: 'malam-zamrud',
    label: 'Malam Zamrud',
    description: 'Nuansa hijau zamrud tenang dengan aksen krem keemasan untuk tema malam dan doa.',
    bannerBg: '#0F5132',
    bannerText: '#FEF9E7',
    bannerBorder: '#1E6E47',
    cardBg: '#FAF8F2',
    cardText: '#14231C',
    cardSubText: '#2F4A3C',
    bridgeText: '#FDE68A',
    bridgeShadow: 'rgba(0, 0, 0, 0.88)',
    watermarkText: 'rgba(254, 249, 231, 0.9)',
    progressColor: '#D4AF37',
    particleColor: 'rgba(253, 230, 138, 0.65)',
    swatchPrimary: '#0F5132',
    swatchSecondary: '#FAF8F2',
  },
  'krem-hangat': {
    id: 'krem-hangat',
    label: 'Krem Hangat',
    description: 'Gaya editorial lembut berwarna pasir hangat untuk kisah penuh haru dan refleksi.',
    bannerBg: '#D9A441',
    bannerText: '#1C140A',
    bannerBorder: '#C18F2D',
    cardBg: '#FFFDF7',
    cardText: '#241C13',
    cardSubText: '#4F3E2C',
    bridgeText: '#FFF8E6',
    bridgeShadow: 'rgba(20, 12, 4, 0.86)',
    watermarkText: 'rgba(255, 248, 230, 0.9)',
    progressColor: '#E6B85C',
    particleColor: 'rgba(255, 224, 150, 0.7)',
    swatchPrimary: '#D9A441',
    swatchSecondary: '#FFFDF7',
  },
  'fajar-biru': {
    id: 'fajar-biru',
    label: 'Fajar Teduh',
    description: 'Kontras sejuk biru tua dan putih bersih untuk tadabbur subuh dan nasihat harian.',
    bannerBg: '#1D4E89',
    bannerText: '#FFFFFF',
    bannerBorder: '#2A63A8',
    cardBg: '#F8FAFC',
    cardText: '#0F172A',
    cardSubText: '#334155',
    bridgeText: '#F1F5F9',
    bridgeShadow: 'rgba(5, 12, 26, 0.88)',
    watermarkText: 'rgba(241, 245, 249, 0.9)',
    progressColor: '#93C5FD',
    particleColor: 'rgba(186, 230, 253, 0.65)',
    swatchPrimary: '#1D4E89',
    swatchSecondary: '#F8FAFC',
  },
};

export const ATMOSPHERE_PRESETS: AtmospherePreset[] = [
  {
    id: 'cahaya-senja',
    label: 'Cahaya Senja',
    description: 'Sinar hangat menembus jendela masjid berdebu lembut.',
    skyTop: '#2E1F14',
    skyMid: '#7A512D',
    skyBottom: '#1F150E',
    sunColor: '#FFE8A3',
    sunX: 0.74,
    sunY: 0.16,
    silhouetteColor: '#22160E',
    accentGlow: '#F5C453',
  },
  {
    id: 'fajar-masjid',
    label: 'Fajar Masjid',
    description: 'Langit keemasan fajar di siluet kubah dan menara.',
    skyTop: '#24415C',
    skyMid: '#5E7C94',
    skyBottom: '#1F3042',
    sunColor: '#FFE8B6',
    sunX: 0.5,
    sunY: 0.56,
    silhouetteColor: '#162535',
    accentGlow: '#F6C97D',
  },
  {
    id: 'malam-tenang',
    label: 'Malam Tenang',
    description: 'Suasana malam biru kehijauan dengan sabit lembut.',
    skyTop: '#0A161A',
    skyMid: '#123035',
    skyBottom: '#070F12',
    sunColor: '#E5F2EA',
    sunX: 0.76,
    sunY: 0.14,
    silhouetteColor: '#060C0E',
    accentGlow: '#82C0A4',
  },
  {
    id: 'oase-hangat',
    label: 'Oase Gurun',
    description: 'Bukit pasir keemasan dan siluet kurma di cahaya sore.',
    skyTop: '#402617',
    skyMid: '#9B6535',
    skyBottom: '#2B190E',
    sunColor: '#FFE08A',
    sunX: 0.26,
    sunY: 0.2,
    silhouetteColor: '#28170D',
    accentGlow: '#F0B44A',
  },
];

export const DEFAULT_DESIGN: DesignSettings = {
  themeId: 'emas-klasik',
  atmosphereId: 'fajar-masjid',
  topSceneId: 'tangisan-fajar',
  topSceneHeightPercent: 35,
  topSceneBlendPercent: 22,
  topSceneOpacity: 1.0,
  animationStyle: 'langsung',
  topOffsetPercent: 30,
  fontScale: 1,
  cardOpacity: 0.97,
  scrimOpacity: 0.06,
  showParticles: true,
  showProgressBar: false,
  showQuoteMarks: true,
  showSafeZone: false,
  kenBurnsMotion: true,
};

export const STORY_PRESETS: Array<{
  id: string;
  label: string;
  category: ContentCategory;
  content: StoryContent;
  recommendedTheme?: ThemeId;
  recommendedAtmosphere?: AtmospherePreset['id'];
  recommendedTopScene?: TopScenePreset['id'];
}> = [
  {
    id: 'tangisan-sepertiga-malam',
    label: 'Tangisan Rasulullah di Sepertiga Malam',
    category: 'tadabbur-ayat',
    recommendedTheme: 'emas-klasik',
    recommendedAtmosphere: 'fajar-masjid',
    recommendedTopScene: 'tangisan-fajar',
    content: {
      titleLine1: 'TANGISAN RASULULLAH ﷺ',
      titleLine2: 'DI SEPERTIGA MALAM',
      openingCard:
        'Saat fajar hendak tiba, Bilal datang untuk memanggil shalat Subuh. Namun ia mendapati Rasulullah ﷺ sedang duduk menangis hingga air matanya membasahi tempat sujud. Bilal pun bertanya dengan penuh iba, mengapa beliau menangis padahal Allah telah mengampuni segala dosanya.',
      bridgeText: 'Dengan suara lembut penuh haru,\nRasulullah ﷺ menjawab:',
      quoteCard:
        'Sungguh malam ini telah turun kepadaku ayat-ayat. Celaka bagi siapa yang membacanya, namun tidak merenungkannya.',
      quoteSource: '(QS. Ali Imran: 190–191 · HR. Ibnu Hibban)',
      closingCard:
        'Terkadang hati terasa keras bukan karena kurang ilmu, tetapi karena kita jarang berhenti sejenak untuk merenungi kebesaran Allah di keheningan malam.',
      watermark: DEFAULT_WATERMARK,
      youtubeTitle: 'Mengapa Rasulullah ﷺ Menangis di Sepertiga Malam? #shorts',
      caption:
        'Betapa lembutnya hati Rasulullah ﷺ. Bahkan saat malam hampir berganti fajar, beliau tetap menangis merenungi ayat tentang penciptaan langit dan bumi (QS. Ali Imran: 190–191).\n\nSemoga Allah melembutkan hati kita untuk mudah tersentuh oleh ayat-ayat-Nya. Aamiin 🤲',
      hashtags: [
        '#hilalfurqan',
        '#Rasulullah',
        '#KisahNabi',
        '#Tahajjud',
        '#AliImran',
        '#HaditsShahih',
        '#DakwahIslam',
        '#ReelsIslami',
        '#Shorts',
      ],
      tags: [
        'hilalfurqan',
        'tangisan rasulullah di sepertiga malam',
        'kisah nabi muhammad saw',
        'bilal bin rabah',
        'surat ali imran 190 191',
        'shalat tahajjud',
        'hadits ibnu hibban',
        'kisah islami menyentuh hati',
        'renungan fajar',
        'dakwah pendek',
        'reels islami',
        'youtube shorts islam',
      ],
    },
  },
  {
    id: 'doa-disimpan',
    label: 'Doa Rasulullah yang Disimpan',
    category: 'doa-syafaat',
    recommendedTheme: 'emas-klasik',
    recommendedAtmosphere: 'cahaya-senja',
    recommendedTopScene: 'majelis-cahaya',
    content: {
      titleLine1: 'DOA RASULULLAH ﷺ',
      titleLine2: 'YANG DISIMPAN UNTUK UMAT',
      openingCard:
        'Suatu ketika Rasulullah Saw menjelaskan kepada sahabat, termasuk Abu Hurairah R.A, bahwa setiap Nabi diberi satu doa yang pasti dikabulkan oleh Allah, umumnya para Nabi menggunakannya saat hidup, memohon kemenangan, keselamatan, atau kebinasaan musuh.',
      bridgeText: 'Namun Rasulullah Saw memilih berbeda,\nbeliau bersabda:',
      quoteCard:
        'Setiap Nabi memiliki doa yang dikabulkan, aku sengaja simpan doaku itu sebagai syafaat dan keselamatan umatku di hari kiamat, bagi yang tidak menyekutukan Allah.',
      quoteSource: '(HR. Bukhari no 6305 & Muslim no 199)',
      closingCard:
        'Maka jagalah keimanan, tetaplah bertauhid, dan perbaiki amal, agar kelak kita termasuk orang yang beruntung, mendapat syafaat beliau dan selamat dari siksa Allah.',
      watermark: DEFAULT_WATERMARK,
      youtubeTitle: 'Doa Rasulullah ﷺ yang Sengaja Disimpan untuk Umatnya #shorts',
      caption:
        'Begitu besar cinta Rasulullah ﷺ kepada umatnya hingga satu doa mustajab beliau simpan untuk hari kiamat. Semoga kita semua termasuk penerima syafaat beliau. Aamiin.',
      hashtags: [
        '#hilalfurqan',
        '#Rasulullah',
        '#HaditsShahih',
        '#Syafaat',
        '#DakwahIslam',
        '#ReelsIslami',
        '#Shorts',
      ],
      tags: [
        'hilalfurqan',
        'doa rasulullah untuk umat',
        'syafaat rasulullah',
        'hadits bukhari muslim',
        'kisah islami singkat',
        'dakwah pendek',
        'reels islami',
        'youtube shorts islam',
      ],
    },
  },
  {
    id: 'amalan-terputus',
    label: 'Tiga Amalan yang Terus Mengalir',
    category: 'hadits-pilihan',
    recommendedTheme: 'malam-zamrud',
    recommendedAtmosphere: 'malam-tenang',
    recommendedTopScene: 'malam-lentera',
    content: {
      titleLine1: 'TIGA AMALAN ABADI',
      titleLine2: 'YANG TAK TERPUTUS PAHALANYA',
      openingCard:
        'Ketika usia berakhir, seluruh aktivitas dunia akan terhenti seketika. Harta ditinggalkan, jabatan dilepaskan, dan tidak semua kenangan mampu menemani kita di alam kubur.',
      bridgeText: 'Namun Rasulullah Saw memberi kabar gembira,\nbeliau bersabda:',
      quoteCard:
        'Apabila anak Adam meninggal dunia, maka terputuslah amalnya kecuali tiga perkara: sedekah jariyah, ilmu yang bermanfaat, dan anak saleh yang mendoakannya.',
      quoteSource: '(HR. Muslim no 1631)',
      closingCard:
        'Selagi napas masih diberi, sisihkan sebagian rezeki untuk kebaikan yang mengalir lama, ajarkan ilmu meski sedikit, dan didik keluarga dalam ketaatan kepada Allah.',
      watermark: DEFAULT_WATERMARK,
      youtubeTitle: '3 Amalan yang Pahalanya Terus Mengalir Meski Sudah Wafat #shorts',
      caption:
        'Tiga investasi akhirat yang tidak pernah rugi. Mana amalan yang ingin kita rutinkan mulai hari ini?',
      hashtags: ['#hilalfurqan', '#SedekahJariyah', '#HaditsMuslim', '#AmalanAbadi', '#Muhasabah', '#Shorts'],
      tags: ['hilalfurqan', 'amalan tak terputus', 'sedekah jariyah', 'hadits muslim', 'dakwah singkat'],
    },
  },
  {
    id: 'bersama-kesulitan',
    label: 'Kelapangan Bersama Kesulitan',
    category: 'tadabbur-ayat',
    recommendedTheme: 'krem-hangat',
    recommendedAtmosphere: 'oase-hangat',
    recommendedTopScene: 'oase-gurun',
    content: {
      titleLine1: 'JANJI ALLAH ﷻ',
      titleLine2: 'DI BALIK SETIAP UJIAN BERAT',
      openingCard:
        'Ada hari ketika langkah terasa sangat berat dan doa seakan belum terlihat jawabannya. Pada saat itulah hati manusia mudah merasa sendiri dan kehilangan harapan.',
      bridgeText: 'Allah Ta’ala mengulang janji-Nya\ndalam Al-Qur’an:',
      quoteCard:
        'Maka sesungguhnya bersama kesulitan ada kemudahan. Sesungguhnya bersama kesulitan ada kemudahan.',
      quoteSource: '(QS. Al-Insyirah: 5–6)',
      closingCard:
        'Perhatikan bahwa kemudahan bukan hanya datang setelahnya, melainkan sudah berjalan bersamanya. Teruslah bersabar dan berbaik sangka, karena pertolongan Allah selalu tepat waktu.',
      watermark: DEFAULT_WATERMARK,
      youtubeTitle: 'Pesan Tenang dari QS. Al-Insyirah Saat Ujian Terasa Berat #shorts',
      caption:
        'Satu kesulitan tidak akan pernah mengalahkan dua kemudahan yang Allah janjikan. Simpan dan bagikan untuk saudara yang sedang berjuang hari ini.',
      hashtags: ['#hilalfurqan', '#AlInsyirah', '#TadabburQuran', '#SelfReminder', '#Sabar', '#Shorts'],
      tags: ['hilalfurqan', 'qs al insyirah', 'janji allah', 'tadabbur quran', 'nasihat islami'],
    },
  },
  {
    id: 'menahan-marah',
    label: 'Orang Kuat Menurut Nabi',
    category: 'nasihat-hidup',
    recommendedTheme: 'fajar-biru',
    recommendedAtmosphere: 'fajar-masjid',
    recommendedTopScene: 'masjid-fajar',
    content: {
      titleLine1: 'UKURAN KEKUATAN',
      titleLine2: 'MENURUT RASULULLAH ﷺ',
      openingCard:
        'Banyak orang mengira kekuatan sejati terlihat dari seberapa keras ia membalas atau seberapa hebat ia mengalahkan lawan dalam perdebatan.',
      bridgeText: 'Padahal Rasulullah Saw meluruskan makna itu,\nbeliau bersabda:',
      quoteCard:
        'Bukanlah orang yang kuat itu yang pandai bergulat. Sesungguhnya orang yang kuat adalah yang mampu mengendalikan dirinya ketika sedang marah.',
      quoteSource: '(HR. Bukhari no 6114 & Muslim no 2609)',
      closingCard:
        'Diam sesaat saat emosi memuncak adalah kemenangan besar. Ia menjaga hubungan, menyelamatkan lisan dari penyesalan, dan mendatangkan ketenangan di dalam dada.',
      watermark: DEFAULT_WATERMARK,
      youtubeTitle: 'Siapa Orang yang Paling Kuat Menurut Rasulullah ﷺ? #shorts',
      caption:
        'Latihan paling berat dalam hidup sering kali bukan mengangkat beban, melainkan menahan amarah saat kita sebenarnya mampu membalas.',
      hashtags: ['#hilalfurqan', '#AkhlakMulia', '#NasihatIslami', '#MenahanMarah', '#HaditsBukhari', '#Shorts'],
      tags: ['hilalfurqan', 'menahan marah', 'hadits bukhari', 'akhlak rasulullah', 'reels dakwah'],
    },
  },
];

export function createInitialProject(): StoryProject {
  const first = STORY_PRESETS[0];
  return {
    id: 'project-tangisan-fajar',
    name: first.label,
    category: first.category,
    durationSec: 15,
    content: { ...first.content },
    design: { ...DEFAULT_DESIGN },
    audio: {
      mode: 'ambient',
      volume: 0.45,
      trackLabel: 'Melodi Syahdu (Bawaan)',
      ambientMood: 'syahdu',
    },
    updatedAt: new Date().toISOString(),
  };
}

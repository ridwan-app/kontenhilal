export type ThemeId =
  | 'emas-klasik'
  | 'malam-zamrud'
  | 'krem-hangat'
  | 'fajar-biru';

export type AtmosphereId =
  | 'cahaya-senja'
  | 'fajar-masjid'
  | 'malam-tenang'
  | 'oase-hangat';

export type TopSceneId =
  | 'tangisan-fajar'
  | 'majelis-cahaya'
  | 'masjid-fajar'
  | 'malam-lentera'
  | 'oase-gurun'
  | 'custom'
  | 'none';

export type AnimationStyle = 'langsung' | 'halus' | 'bertahap';

export type AudioMode = 'ambient' | 'video' | 'upload' | 'mute';

export type ExportResolution = '720p' | '1080p';

export type ContentCategory =
  | 'kisah-sahabat'
  | 'hadits-pilihan'
  | 'doa-syafaat'
  | 'nasihat-hidup'
  | 'tadabbur-ayat'
  | 'sejarah-islam';

export type StudioTab = 'media' | 'naskah' | 'desain' | 'ekspor';

export interface StoryContent {
  titleLine1: string;
  titleLine2: string;
  openingCard: string;
  bridgeText: string;
  quoteCard: string;
  quoteSource: string;
  closingCard: string;
  watermark: string;
  youtubeTitle: string;
  caption: string;
  hashtags: string[];
  tags: string[];
  sceneImagePrompt?: string;
}

export interface DesignSettings {
  themeId: ThemeId;
  atmosphereId: AtmosphereId;
  topSceneId: TopSceneId;
  topSceneHeightPercent: number; // 28 - 52
  topSceneBlendPercent: number; // 15 - 60 (soft bottom feather)
  topSceneOpacity: number; // 0.5 - 1.0
  animationStyle: AnimationStyle;
  topOffsetPercent: number; // Where the yellow title banner starts (18 - 44)
  fontScale: number; // 0.85 - 1.15
  cardOpacity: number; // 0.82 - 1.0
  scrimOpacity: number; // 0.15 - 0.78
  showParticles: boolean;
  showProgressBar: boolean;
  showQuoteMarks: boolean;
  showSafeZone: boolean; // Preview-only guide overlay
  kenBurnsMotion: boolean;
}

export interface TopScenePreset {
  id: Exclude<TopSceneId, 'custom' | 'none'>;
  label: string;
  subtitle: string;
  imagePath: string;
  focusY: number; // 0..1 vertical focal point
}

export interface AudioSettings {
  mode: AudioMode;
  volume: number; // 0 - 1
  trackLabel: string;
  ambientMood: 'syahdu' | 'hening' | 'senja';
}

export interface MediaSourceState {
  kind: 'atmosphere' | 'video' | 'image';
  objectUrl: string | null;
  fileName: string | null;
  durationSec: number | null;
  width: number | null;
  height: number | null;
  analysisSummary: string | null;
}

export interface StoryProject {
  id: string;
  name: string;
  category: ContentCategory;
  durationSec: number;
  content: StoryContent;
  design: DesignSettings;
  audio: AudioSettings;
  updatedAt: string;
}

export interface StyleTheme {
  id: ThemeId;
  label: string;
  description: string;
  bannerBg: string;
  bannerText: string;
  bannerBorder: string;
  cardBg: string;
  cardText: string;
  cardSubText: string;
  bridgeText: string;
  bridgeShadow: string;
  watermarkText: string;
  progressColor: string;
  particleColor: string;
  swatchPrimary: string;
  swatchSecondary: string;
}

export interface AtmospherePreset {
  id: AtmosphereId;
  label: string;
  description: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunX: number;
  sunY: number;
  silhouetteColor: string;
  accentGlow: string;
}

export interface SavedDraft {
  id: string;
  project: StoryProject;
  savedAt: string;
}

export interface AiGeneratedPayload {
  titleLine1: string;
  titleLine2: string;
  openingCard: string;
  bridgeText: string;
  quoteCard: string;
  quoteSource: string;
  closingCard: string;
  youtubeTitle: string;
  caption: string;
  hashtags: string[];
  tags?: string[];
  recommendedThemeId?: ThemeId;
  recommendedTopSceneId?: Exclude<TopSceneId, 'custom' | 'none'>;
  recommendedScrim?: number;
  visualMood?: string;
  sceneImagePrompt?: string;
}

export interface TopicIdea {
  title: string;
  hook: string;
  category: ContentCategory;
  whyViral: string;
}

export interface TopicSource {
  url: string;
  title?: string;
}

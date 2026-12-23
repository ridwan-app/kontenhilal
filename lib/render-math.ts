import { AnimationStyle, StoryContent } from './types';

export interface MeasureTextFn {
  (text: string): number;
}

export interface CardLayoutBlock {
  kind: 'banner' | 'opening' | 'bridge' | 'quote' | 'closing';
  y: number;
  height: number;
  lines: string[];
  sourceLines?: string[];
  fontSize: number;
  lineHeight: number;
  padX: number;
  padY: number;
  width: number;
  x: number;
  radius: number;
}

export interface StoryLayoutResult {
  blocks: CardLayoutBlock[];
  totalContentHeight: number;
  effectiveScale: number;
  watermarkY: number;
}

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1920;

/**
 * Word-wraps multi-paragraph text while honoring explicit newline breaks.
 * Works deterministically with any measureText callback so it is 100% unit-testable.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureText: MeasureTextFn
): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const paragraphs = cleaned.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureText(candidate) <= maxWidth || !currentLine) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

/**
 * Returns opacity (0..1) and vertical offset (px) for each story block
 * according to the selected animation style and playback progress.
 */
export function computeBlockMotion(
  index: number,
  animationStyle: AnimationStyle,
  elapsedSec: number,
  durationSec: number
): { alpha: number; offsetY: number } {
  if (animationStyle === 'langsung') {
    return { alpha: 1, offsetY: 0 };
  }

  const safeDuration = Math.max(durationSec, 4);
  const clampedElapsed = Math.max(0, Math.min(elapsedSec, safeDuration));

  if (animationStyle === 'halus') {
    const t = Math.min(1, clampedElapsed / 0.75);
    const eased = easeOutCubic(t);
    return { alpha: eased, offsetY: (1 - eased) * 18 };
  }

  // 'bertahap': staggered entrance so cards appear smoothly in sequence
  const stagger = 0.42;
  const start = index * stagger;
  const enterDuration = 0.55;
  const t = Math.max(0, Math.min(1, (clampedElapsed - start) / enterDuration));
  const eased = easeOutCubic(t);
  return { alpha: eased, offsetY: (1 - eased) * 28 };
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Computes responsive vertical stacking for the reference-matched Reels layout.
 * Automatically shrinks typography slightly if text is unusually long so cards
 * never clip below the watermark safe zone.
 */
export function computeStoryLayout(
  content: StoryContent,
  options: {
    canvasWidth?: number;
    canvasHeight?: number;
    topOffsetPercent: number;
    fontScale: number;
    showQuoteMarks: boolean;
  },
  measureForFont: (fontSpec: 'banner' | 'body' | 'bridge' | 'source', fontSize: number) => MeasureTextFn
): StoryLayoutResult {
  const W = options.canvasWidth ?? CANVAS_WIDTH;
  const H = options.canvasHeight ?? CANVAS_HEIGHT;
  const watermarkY = H * 0.945;
  const maxBottomY = H * 0.905;
  const topY = H * (Math.max(18, Math.min(44, options.topOffsetPercent)) / 100);

  const sideMargin = W * 0.062;
  const cardWidth = W - sideMargin * 2;
  const bannerWidth = W * 0.876;

  let scale = Math.max(0.75, Math.min(1.2, options.fontScale));
  let bestResult: StoryLayoutResult | null = null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const blocks: CardLayoutBlock[] = [];
    let cursorY = topY;

    // 1. Title Banner (golden yellow box matching the reference)
    const bannerFontSize = Math.round(58 * scale);
    const bannerLineH = Math.round(bannerFontSize * 1.16);
    const bannerMeasure = measureForFont('banner', bannerFontSize);
    const rawTitleLines = [content.titleLine1.trim(), content.titleLine2.trim()].filter(Boolean);
    const bannerLines: string[] = [];
    for (const line of rawTitleLines) {
      bannerLines.push(...wrapTextLines(line.toUpperCase(), bannerWidth - 64, bannerMeasure));
    }
    if (bannerLines.length > 0) {
      const padX = Math.round(32 * scale);
      const padY = Math.round(24 * scale);
      const height = bannerLines.length * bannerLineH + padY * 2;
      blocks.push({
        kind: 'banner',
        x: (W - bannerWidth) / 2,
        y: cursorY,
        width: bannerWidth,
        height,
        lines: bannerLines,
        fontSize: bannerFontSize,
        lineHeight: bannerLineH,
        padX,
        padY,
        radius: 26,
      });
      cursorY += height + Math.round(26 * scale);
    }

    // 2. Opening Narrative Card
    const bodyFontSize = Math.round(32 * scale);
    const bodyLineH = Math.round(bodyFontSize * 1.42);
    const bodyPadX = Math.round(36 * scale);
    const bodyPadY = Math.round(28 * scale);
    const bodyMeasure = measureForFont('body', bodyFontSize);

    const openingLines = wrapTextLines(content.openingCard, cardWidth - bodyPadX * 2, bodyMeasure);
    if (openingLines.length > 0) {
      const height = openingLines.length * bodyLineH + bodyPadY * 2;
      blocks.push({
        kind: 'opening',
        x: sideMargin,
        y: cursorY,
        width: cardWidth,
        height,
        lines: openingLines,
        fontSize: bodyFontSize,
        lineHeight: bodyLineH,
        padX: bodyPadX,
        padY: bodyPadY,
        radius: 26,
      });
      cursorY += height + Math.round(24 * scale);
    }

    // 3. Bridge Text (Unboxed directly on background video)
    const bridgeFontSize = Math.round(33 * scale);
    const bridgeLineH = Math.round(bridgeFontSize * 1.3);
    const bridgeMeasure = measureForFont('bridge', bridgeFontSize);
    const bridgeLines = wrapTextLines(content.bridgeText, cardWidth - 20, bridgeMeasure);
    if (bridgeLines.length > 0) {
      const height = bridgeLines.length * bridgeLineH;
      blocks.push({
        kind: 'bridge',
        x: sideMargin,
        y: cursorY,
        width: cardWidth,
        height,
        lines: bridgeLines,
        fontSize: bridgeFontSize,
        lineHeight: bridgeLineH,
        padX: 10,
        padY: 0,
        radius: 0,
      });
      cursorY += height + Math.round(24 * scale);
    }

    // 4. Quote / Dalil Card
    const quoteRaw = content.quoteCard.trim();
    const formattedQuote = quoteRaw
      ? options.showQuoteMarks
        ? `"${quoteRaw.replace(/^["“]|["”]$/g, '')}"`
        : quoteRaw
      : '';
    const quoteLines = wrapTextLines(formattedQuote, cardWidth - bodyPadX * 2, bodyMeasure);
    const sourceFontSize = Math.round(28 * scale);
    const sourceMeasure = measureForFont('source', sourceFontSize);
    const sourceLines = content.quoteSource.trim()
      ? wrapTextLines(content.quoteSource.trim(), cardWidth - bodyPadX * 2, sourceMeasure)
      : [];

    if (quoteLines.length > 0 || sourceLines.length > 0) {
      const sourceGap = sourceLines.length > 0 && quoteLines.length > 0 ? Math.round(12 * scale) : 0;
      const sourceHeight = sourceLines.length * Math.round(sourceFontSize * 1.32);
      const height = quoteLines.length * bodyLineH + sourceGap + sourceHeight + bodyPadY * 2;
      blocks.push({
        kind: 'quote',
        x: sideMargin,
        y: cursorY,
        width: cardWidth,
        height,
        lines: quoteLines,
        sourceLines,
        fontSize: bodyFontSize,
        lineHeight: bodyLineH,
        padX: bodyPadX,
        padY: bodyPadY,
        radius: 26,
      });
      cursorY += height + Math.round(26 * scale);
    }

    // 5. Closing Hikmah Card
    const closingLines = wrapTextLines(content.closingCard, cardWidth - bodyPadX * 2, bodyMeasure);
    if (closingLines.length > 0) {
      const height = closingLines.length * bodyLineH + bodyPadY * 2;
      blocks.push({
        kind: 'closing',
        x: sideMargin,
        y: cursorY,
        width: cardWidth,
        height,
        lines: closingLines,
        fontSize: bodyFontSize,
        lineHeight: bodyLineH,
        padX: bodyPadX,
        padY: bodyPadY,
        radius: 26,
      });
      cursorY += height;
    }

    const totalContentHeight = cursorY - topY;
    bestResult = {
      blocks,
      totalContentHeight,
      effectiveScale: scale,
      watermarkY,
    };

    if (cursorY <= maxBottomY || scale <= 0.66) {
      break;
    }

    // Shrink smoothly to keep all cards comfortably above watermark
    scale = Math.max(0.65, scale - 0.055);
  }

  return bestResult!;
}

/**
 * Formats full social caption combining caption body and hashtags cleanly.
 */
export function buildFullCaption(caption: string, hashtags: string[]): string {
  const cleanCaption = caption.trim();
  const cleanTags = hashtags
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`));

  if (cleanTags.length === 0) return cleanCaption;
  if (!cleanCaption) return cleanTags.join(' ');
  return `${cleanCaption}\n\n${cleanTags.join(' ')}`;
}

/**
 * Formats YouTube Studio SEO tags as a clean, de-duplicated comma-separated string.
 */
export function formatTagsCsv(tags: string[]): string {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of tags) {
    const tag = raw.replace(/^#+/, '').trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(tag);
  }
  return cleaned.join(', ');
}

/**
 * Creates a filesystem-safe Indonesian slug for exported video downloads.
 */
export function makeExportFileName(titleLine1: string, titleLine2: string, ext: string): string {
  const combined = `${titleLine1} ${titleLine2}`
    .replace(/[\uFDFA\uFDFB\uFDFD]/g, '') // Strip Arabic ligature symbols
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48);

  const safeBase = combined || 'naskah-reels';
  const cleanExt = ext.replace(/^\./, '').toLowerCase() || 'webm';
  return `${safeBase}.${cleanExt}`;
}

export function formatTimeMMSS(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function validateTopicInput(topic: string): string | null {
  const trimmed = topic.trim();
  if (!trimmed) {
    return 'Masukkan topik kisah, tema hadits, atau nasihat terlebih dahulu.';
  }
  if (trimmed.length < 4) {
    return 'Topik terlalu singkat. Tulis minimal 4 karakter agar AI memahami konteksnya.';
  }
  return null;
}

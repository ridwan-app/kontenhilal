import { ATMOSPHERE_PRESETS, STYLE_THEMES } from './presets';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  computeBlockMotion,
  computeStoryLayout,
} from './render-math';
import { AtmospherePreset, StoryProject, StyleTheme } from './types';

let cachedCrescentMoon: HTMLCanvasElement | null = null;

function getCachedCrescentMoon(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedCrescentMoon) return cachedCrescentMoon;
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const mctx = c.getContext('2d');
  if (!mctx) return null;
  mctx.fillStyle = '#F3FAF6';
  mctx.beginPath();
  mctx.arc(size / 2, size / 2, 34, 0, Math.PI * 2);
  mctx.fill();
  mctx.globalCompositeOperation = 'destination-out';
  mctx.beginPath();
  mctx.arc(size / 2 + 14, size / 2 - 8, 29, 0, Math.PI * 2);
  mctx.fill();
  cachedCrescentMoon = c;
  return c;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftPhase: number;
  driftAmp: number;
  alpha: number;
}

const PARTICLES: Particle[] = Array.from({ length: 34 }, (_, idx) => {
  const seed = (idx * 9301 + 49297) % 233280;
  const r1 = seed / 233280;
  const r2 = ((idx * 4391 + 17389) % 233280) / 233280;
  const r3 = ((idx * 7127 + 9119) % 233280) / 233280;
  return {
    x: r1,
    y: r2,
    size: 2.2 + r3 * 4.5,
    speedY: 0.012 + r1 * 0.022,
    driftPhase: r2 * Math.PI * 2,
    driftAmp: 0.008 + r3 * 0.014,
    alpha: 0.28 + r3 * 0.55,
  };
});

export interface RenderFrameOptions {
  ctx: CanvasRenderingContext2D;
  project: StoryProject;
  elapsedSec: number;
  videoEl?: HTMLVideoElement | null;
  fallbackBackgroundCanvas?: HTMLCanvasElement | null;
  imageEl?: HTMLImageElement | null;
  topSceneImageEl?: HTMLImageElement | null;
  topSceneFocusY?: number;
  includeSafeZoneOverlay?: boolean;
  displayScale?: number;
  skipBackground?: boolean;
  skipProgressBar?: boolean;
  skipParticles?: boolean;
}

let topBlendCanvas: HTMLCanvasElement | null = null;

function getTopBlendBuffer(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!topBlendCanvas) {
    topBlendCanvas = document.createElement('canvas');
  }
  if (topBlendCanvas.width !== width || topBlendCanvas.height !== height) {
    topBlendCanvas.width = width;
    topBlendCanvas.height = height;
  }
  return topBlendCanvas;
}

/**
 * Composites a photorealistic cinematic scene across the upper portion of the 9:16 frame
 * using an offscreen vertical destination-in feather mask so the uploaded moving background
 * video below shows through cleanly without any hard edge.
 */
function drawTopCinematicScene(
  ctx: CanvasRenderingContext2D,
  sceneImg: HTMLImageElement,
  heightPercent: number,
  blendPercent: number,
  opacity: number,
  focusY: number,
  kenBurnsFactor: number,
  displayScale: number
) {
  if (!sceneImg.complete || sceneImg.naturalWidth === 0) return;

  // Center the feathered meeting seam right around heightPercent (e.g. 35% photo / 65% video)
  const seamRatio = Math.max(0.22, Math.min(0.55, heightPercent / 100));
  const halfBlendRatio = Math.max(0.03, Math.min(0.14, (blendPercent / 100) * 0.42));
  const fadeEndRatio = Math.min(0.75, seamRatio + halfBlendRatio);
  const fadeStartRatioInCanvas = Math.max(0.1, seamRatio - halfBlendRatio);

  const targetH = Math.round(CANVAS_HEIGHT * fadeEndRatio);
  const bufW = Math.max(1, Math.round(CANVAS_WIDTH * displayScale));
  const bufH = Math.max(1, Math.round(targetH * displayScale));
  const buffer = getTopBlendBuffer(bufW, bufH);
  if (!buffer) return;
  const bctx = buffer.getContext('2d');
  if (!bctx) return;

  bctx.save();
  bctx.setTransform(displayScale, 0, 0, displayScale, 0, 0);
  bctx.globalCompositeOperation = 'source-over';
  bctx.clearRect(0, 0, CANVAS_WIDTH, targetH);

  // Cover crop with adjustable vertical focal point and subtle Ken Burns zoom
  const imgAspect = sceneImg.naturalWidth / sceneImg.naturalHeight;
  const boxAspect = CANVAS_WIDTH / targetH;
  let drawW = CANVAS_WIDTH * kenBurnsFactor;
  let drawH = targetH * kenBurnsFactor;
  if (imgAspect > boxAspect) {
    drawH = targetH * kenBurnsFactor;
    drawW = drawH * imgAspect;
  } else {
    drawW = CANVAS_WIDTH * kenBurnsFactor;
    drawH = drawW / imgAspect;
  }
  const dx = (CANVAS_WIDTH - drawW) / 2;
  const overflowY = drawH - targetH;
  const dy = -overflowY * Math.max(0, Math.min(1, focusY));
  // Draw photo at full crisp natural brightness (no dark vignette overlay)
  bctx.drawImage(sceneImg, dx, dy, drawW, drawH);

  // Smooth multi-stop alpha feather centered on the upper-third seam
  const startStop = Math.max(0, Math.min(0.9, fadeStartRatioInCanvas / fadeEndRatio));
  const midStop = Math.max(startStop + 0.02, Math.min(0.96, seamRatio / fadeEndRatio));
  bctx.globalCompositeOperation = 'destination-in';
  const alphaMask = bctx.createLinearGradient(0, 0, 0, targetH);
  alphaMask.addColorStop(0, 'rgba(255,255,255,1)');
  alphaMask.addColorStop(startStop, 'rgba(255,255,255,1)');
  alphaMask.addColorStop(midStop, 'rgba(255,255,255,0.52)');
  alphaMask.addColorStop(1, 'rgba(255,255,255,0)');
  bctx.fillStyle = alphaMask;
  bctx.fillRect(0, 0, CANVAS_WIDTH, targetH);
  bctx.restore();

  ctx.save();
  ctx.globalAlpha = Math.max(0.25, Math.min(1, opacity));
  ctx.drawImage(buffer, 0, 0, CANVAS_WIDTH, targetH);
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  sourceWidth: number,
  sourceHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  kenBurnsFactor: number
) {
  if (!sourceWidth || !sourceHeight) return;
  const sourceAspect = sourceWidth / sourceHeight;
  const canvasAspect = canvasWidth / canvasHeight;

  let drawW = canvasWidth;
  let drawH = canvasHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (sourceAspect > canvasAspect) {
    drawH = canvasHeight * kenBurnsFactor;
    drawW = drawH * sourceAspect;
    offsetX = (canvasWidth - drawW) / 2;
    offsetY = (canvasHeight - drawH) / 2;
  } else {
    drawW = canvasWidth * kenBurnsFactor;
    drawH = drawW / sourceAspect;
    offsetX = (canvasWidth - drawW) / 2;
    offsetY = (canvasHeight - drawH) / 2;
  }

  ctx.drawImage(source, offsetX, offsetY, drawW, drawH);
}

function drawAtmosphericBackdrop(
  ctx: CanvasRenderingContext2D,
  preset: AtmospherePreset,
  elapsedSec: number,
  kenBurns: boolean
) {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  // Base vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, preset.skyTop);
  grad.addColorStop(0.45, preset.skyMid);
  grad.addColorStop(1, preset.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle moving radiant light source in upper third (matching warm glowing video feel)
  const driftX = kenBurns ? Math.sin(elapsedSec * 0.28) * 24 : 0;
  const driftY = kenBurns ? Math.cos(elapsedSec * 0.22) * 14 : 0;
  const sx = W * preset.sunX + driftX;
  const sy = H * preset.sunY + driftY;

  const glow = ctx.createRadialGradient(sx, sy, 20, sx, sy, W * 0.88);
  glow.addColorStop(0, preset.sunColor);
  glow.addColorStop(0.24, hexWithAlpha(preset.accentGlow, 0.56));
  glow.addColorStop(0.62, hexWithAlpha(preset.accentGlow, 0.14));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle diagonal volumetric light shafts
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = preset.sunColor;
  for (let i = 0; i < 4; i++) {
    const rayShift = kenBurns ? Math.sin(elapsedSec * 0.35 + i) * 22 : 0;
    const baseX = sx - 160 + i * 110 + rayShift;
    ctx.beginPath();
    ctx.moveTo(baseX, 0);
    ctx.lineTo(baseX + 95, 0);
    ctx.lineTo(baseX - 280, H * 0.72);
    ctx.lineTo(baseX - 420, H * 0.72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Architectural / serene landscape silhouette tailored to atmosphere
  ctx.save();
  ctx.fillStyle = preset.silhouetteColor;

  if (preset.id === 'fajar-masjid' || preset.id === 'malam-tenang') {
    // Distant serene mosque domes & twin minarets across upper-middle horizon
    const horizonY = H * 0.33;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, horizonY);
    ctx.quadraticCurveTo(W * 0.25, horizonY - 26, W * 0.5, horizonY - 8);
    ctx.quadraticCurveTo(W * 0.75, horizonY + 14, W, horizonY - 12);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.85;
    // Central grand dome
    const domeX = W * 0.5;
    ctx.beginPath();
    ctx.arc(domeX, horizonY - 6, 128, Math.PI, 0, false);
    ctx.lineTo(domeX + 128, horizonY + 14);
    ctx.lineTo(domeX - 128, horizonY + 14);
    ctx.closePath();
    ctx.fill();

    // Small spire
    ctx.fillRect(domeX - 4, horizonY - 168, 8, 38);
    // Side domes
    ctx.beginPath();
    ctx.arc(domeX - 185, horizonY + 6, 66, Math.PI, 0, false);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(domeX + 185, horizonY + 6, 66, Math.PI, 0, false);
    ctx.fill();

    // Twin minarets
    const drawMinaret = (mx: number, mh: number) => {
      ctx.fillRect(mx - 14, horizonY - mh, 28, mh + 20);
      ctx.fillRect(mx - 22, horizonY - mh + 34, 44, 12);
      ctx.beginPath();
      ctx.moveTo(mx - 16, horizonY - mh);
      ctx.lineTo(mx, horizonY - mh - 42);
      ctx.lineTo(mx + 16, horizonY - mh);
      ctx.closePath();
      ctx.fill();
    };
    drawMinaret(W * 0.2, 230);
    drawMinaret(W * 0.8, 230);

    // Subtle luminous crescent moon & stars in night theme
    if (preset.id === 'malam-tenang') {
      ctx.save();
      // Gentle distant stars
      const starCoords = [
        [0.14, 0.08, 1.8],
        [0.29, 0.06, 2.2],
        [0.42, 0.11, 1.6],
        [0.61, 0.07, 2.0],
        [0.88, 0.09, 1.8],
        [0.91, 0.19, 1.5],
        [0.18, 0.18, 1.4],
        [0.36, 0.16, 1.3],
      ];
      ctx.fillStyle = '#EAF7F1';
      for (const [sx, sy, sr] of starCoords) {
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(elapsedSec * 1.4 + sx * 12);
        ctx.beginPath();
        ctx.arc(W * sx, H * sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // True transparent-cutout crescent moon cached once offscreen
      const moonCanvas = getCachedCrescentMoon();
      if (moonCanvas) {
        ctx.globalAlpha = 0.94;
        ctx.drawImage(moonCanvas, W * 0.77 - moonCanvas.width / 2, H * 0.135 - moonCanvas.height / 2);
      }
      ctx.restore();
    }
  } else {
    // Warm sunlit arched colonnade / desert silhouette evoking classic gathering scene
    ctx.globalAlpha = 0.52;
    const archTopY = H * 0.04;
    const archBaseY = H * 0.42;

    // Soft distant dunes/walls
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.31);
    ctx.quadraticCurveTo(W * 0.3, H * 0.25, W * 0.62, H * 0.32);
    ctx.quadraticCurveTo(W * 0.84, H * 0.36, W, H * 0.27);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Soft decorative sunlit interior arch framing left & right edges
    ctx.globalAlpha = 0.34;
    ctx.fillRect(0, archTopY, 82, archBaseY);
    ctx.fillRect(W - 82, archTopY, 82, archBaseY);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H * 0.15);
    ctx.quadraticCurveTo(W * 0.5, H * 0.02, 0, H * 0.15);
    ctx.closePath();
    ctx.fill();

    // Warm arched window glow in the upper right
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = preset.sunColor;
    ctx.beginPath();
    ctx.arc(W * 0.74, H * 0.15, 118, Math.PI, 0, false);
    ctx.lineTo(W * 0.74 + 118, H * 0.31);
    ctx.lineTo(W * 0.74 - 118, H * 0.31);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawGoldenParticles(
  ctx: CanvasRenderingContext2D,
  theme: StyleTheme,
  elapsedSec: number
) {
  ctx.save();
  for (const p of PARTICLES) {
    const py = ((p.y - elapsedSec * p.speedY) % 1 + 1) % 1;
    const px = p.x + Math.sin(elapsedSec * 0.7 + p.driftPhase) * p.driftAmp;
    const twinkle = 0.65 + 0.35 * Math.sin(elapsedSec * 1.9 + p.driftPhase * 2);
    ctx.globalAlpha = p.alpha * twinkle;
    ctx.fillStyle = theme.particleColor;
    ctx.beginPath();
    ctx.arc(px * CANVAS_WIDTH, py * CANVAS_HEIGHT, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 240;
  const g = parseInt(clean.slice(2, 4), 16) || 190;
  const b = parseInt(clean.slice(4, 6), 16) || 80;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Draws a line containing optional Arabic ligatures (like ﷺ) with the Amiri font
 * so it stays sharp and centered inline alongside Latin Oswald/Plus Jakarta Sans text.
 */
function drawMixedCenteredLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  centerX: number,
  baselineY: number,
  latinFont: string,
  arabicFont: string
) {
  const ligatureRegex = /([\uFDFA\uFDFB\uFDFD]+)/g;
  const parts = line.split(ligatureRegex).filter(Boolean);

  if (parts.length <= 1 && !ligatureRegex.test(line)) {
    ctx.font = latinFont;
    ctx.textAlign = 'center';
    ctx.fillText(line, centerX, baselineY);
    return;
  }

  let totalWidth = 0;
  const segments = parts.map((part) => {
    const isLigature = /[\uFDFA\uFDFB\uFDFD]/.test(part);
    ctx.font = isLigature ? arabicFont : latinFont;
    const w = ctx.measureText(part).width;
    totalWidth += w;
    return { text: part, isLigature, width: w };
  });

  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  for (const seg of segments) {
    ctx.font = seg.isLigature ? arabicFont : latinFont;
    ctx.fillText(seg.text, cursorX, baselineY + (seg.isLigature ? 2 : 0));
    cursorX += seg.width;
  }
  ctx.textAlign = 'center';
}

const layoutCache = new Map<string, ReturnType<typeof computeStoryLayout>>();

export function clearLayoutCache() {
  layoutCache.clear();
}

function makeLayoutCacheKey(project: StoryProject): string {
  const c = project.content;
  const d = project.design;
  return [
    c.titleLine1,
    c.titleLine2,
    c.openingCard,
    c.bridgeText,
    c.quoteCard,
    c.quoteSource,
    c.closingCard,
    d.topOffsetPercent,
    d.fontScale,
    d.showQuoteMarks ? 1 : 0,
  ].join('\x1f');
}

export function renderStoryFrame({
  ctx,
  project,
  elapsedSec,
  videoEl,
  fallbackBackgroundCanvas,
  imageEl,
  topSceneImageEl,
  topSceneFocusY = 0.45,
  includeSafeZoneOverlay = false,
  displayScale = 1,
  skipBackground = false,
  skipProgressBar = false,
  skipParticles = false,
}: RenderFrameOptions) {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;
  const theme = STYLE_THEMES[project.design.themeId] ?? STYLE_THEMES['emas-klasik'];
  const atmosphere =
    ATMOSPHERE_PRESETS.find((a) => a.id === project.design.atmosphereId) ??
    ATMOSPHERE_PRESETS[0];

  ctx.save();
  ctx.setTransform(displayScale, 0, 0, displayScale, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // Gentle Ken Burns zoom oscillation
  const safeDur = Math.max(project.durationSec, 4);
  const progress = (elapsedSec % safeDur) / safeDur;
  const kenBurnsFactor = project.design.kenBurnsMotion
    ? 1.0 + Math.sin(progress * Math.PI) * 0.045
    : 1.0;

  // 1. Draw Background (Video > Fallback Last Video Frame > Image > Procedural Atmospheric Scene)
  if (!skipBackground) {
    if (videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
      drawCoverMedia(ctx, videoEl, videoEl.videoWidth, videoEl.videoHeight, W, H, kenBurnsFactor);
    } else if (
      fallbackBackgroundCanvas &&
      fallbackBackgroundCanvas.width > 0 &&
      fallbackBackgroundCanvas.height > 0
    ) {
      drawCoverMedia(
        ctx,
        fallbackBackgroundCanvas,
        fallbackBackgroundCanvas.width,
        fallbackBackgroundCanvas.height,
        W,
        H,
        kenBurnsFactor
      );
    } else if (imageEl && imageEl.complete && imageEl.naturalWidth > 0) {
      drawCoverMedia(ctx, imageEl, imageEl.naturalWidth, imageEl.naturalHeight, W, H, kenBurnsFactor);
    } else {
      drawAtmosphericBackdrop(ctx, atmosphere, elapsedSec, project.design.kenBurnsMotion);
    }
  }

  // 1b. Draw Realistic Cinematic Top Scene blended smoothly over the moving background video
  if (
    project.design.topSceneId !== 'none' &&
    topSceneImageEl &&
    topSceneImageEl.complete &&
    topSceneImageEl.naturalWidth > 0
  ) {
    drawTopCinematicScene(
      ctx,
      topSceneImageEl,
      project.design.topSceneHeightPercent,
      project.design.topSceneBlendPercent,
      project.design.topSceneOpacity,
      topSceneFocusY,
      project.design.kenBurnsMotion ? 1.0 + Math.sin(progress * Math.PI) * 0.032 : 1.0,
      displayScale
    );
  }

  // 2. Optional light scrim (defaults very light so uploaded video stays bright & vivid)
  const scrimAlpha = Math.max(0, Math.min(0.78, project.design.scrimOpacity));
  if (scrimAlpha > 0.005) {
    const scrimGrad = ctx.createLinearGradient(0, 0, 0, H);
    scrimGrad.addColorStop(0, `rgba(0, 0, 0, ${(scrimAlpha * 0.1).toFixed(3)})`);
    scrimGrad.addColorStop(0.35, `rgba(0, 0, 0, ${(scrimAlpha * 0.18).toFixed(3)})`);
    scrimGrad.addColorStop(0.7, `rgba(0, 0, 0, ${(scrimAlpha * 0.72).toFixed(3)})`);
    scrimGrad.addColorStop(1, `rgba(0, 0, 0, ${Math.min(0.78, scrimAlpha * 0.95).toFixed(3)})`);
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, 0, W, H);
  }

  // 3. Subtle Floating Dust Motes / Golden Shimmer
  if (project.design.showParticles && !skipParticles) {
    drawGoldenParticles(ctx, theme, elapsedSec);
  }

  // Font helpers aligned with Google Fonts loaded in app/layout.tsx
  const fontFamilyDisplay = '"Oswald", "Arial Narrow", sans-serif';
  const fontFamilyBody = '"Plus Jakarta Sans", system-ui, sans-serif';
  const fontFamilyArabic = '"Amiri", Georgia, serif';

  const makeMeasureFn = (
    spec: 'banner' | 'body' | 'bridge' | 'source',
    fontSize: number
  ) => {
    const fontStr =
      spec === 'banner'
        ? `700 ${fontSize}px ${fontFamilyDisplay}`
        : spec === 'bridge'
        ? `600 ${fontSize}px ${fontFamilyBody}`
        : spec === 'source'
        ? `500 ${fontSize}px ${fontFamilyBody}`
        : `500 ${fontSize}px ${fontFamilyBody}`;

    return (text: string) => {
      ctx.font = fontStr;
      return ctx.measureText(text).width;
    };
  };

  // 4. Compute (or reuse cached) stacked card layout
  const cacheKey = makeLayoutCacheKey(project);
  let layout = layoutCache.get(cacheKey);
  if (!layout) {
    layout = computeStoryLayout(
      project.content,
      {
        canvasWidth: W,
        canvasHeight: H,
        topOffsetPercent: project.design.topOffsetPercent,
        fontScale: project.design.fontScale,
        showQuoteMarks: project.design.showQuoteMarks,
      },
      makeMeasureFn
    );
    if (layoutCache.size > 24) layoutCache.clear();
    layoutCache.set(cacheKey, layout);
  }

  // 5. Render each block with clean motion, shadows, and typography
  layout.blocks.forEach((block, index) => {
    const motion = computeBlockMotion(
      index,
      project.design.animationStyle,
      elapsedSec,
      project.durationSec
    );
    if (motion.alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = motion.alpha;
    ctx.translate(0, motion.offsetY);

    if (block.kind === 'banner') {
      // Soft drop shadow
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = theme.bannerBg;
      drawRoundedRect(ctx, block.x, block.y, block.width, block.height, block.radius);
      ctx.fill();
      ctx.restore();

      // Subtle hairline inner border for crisp edge on bright footage
      ctx.strokeStyle = theme.bannerBorder;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, block.x, block.y, block.width, block.height, block.radius);
      ctx.stroke();

      ctx.fillStyle = theme.bannerText;
      ctx.textBaseline = 'middle';
      const latinFont = `700 ${block.fontSize}px ${fontFamilyDisplay}`;
      const arabicFont = `700 ${Math.round(block.fontSize * 1.12)}px ${fontFamilyArabic}`;

      block.lines.forEach((line, li) => {
        const ly = block.y + block.padY + li * block.lineHeight + block.lineHeight / 2;
        drawMixedCenteredLine(ctx, line, W / 2, ly, latinFont, arabicFont);
      });
    } else if (block.kind === 'bridge') {
      ctx.save();
      ctx.fillStyle = theme.bridgeText;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = `700 ${block.fontSize}px ${fontFamilyBody}`;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 3;

      block.lines.forEach((line, li) => {
        const ly = block.y + li * block.lineHeight + block.lineHeight / 2;
        ctx.strokeText(line, W / 2, ly);
        ctx.fillText(line, W / 2, ly);
      });
      ctx.restore();
    } else {
      // Solid White/Themed Rounded Story Card
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      ctx.globalAlpha = motion.alpha * Math.max(0.7, Math.min(1, project.design.cardOpacity));
      ctx.fillStyle = theme.cardBg;
      drawRoundedRect(ctx, block.x, block.y, block.width, block.height, block.radius);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = theme.cardText;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = `500 ${block.fontSize}px ${fontFamilyBody}`;

      let textY = block.y + block.padY;
      block.lines.forEach((line) => {
        ctx.fillText(line, W / 2, textY + block.lineHeight / 2);
        textY += block.lineHeight;
      });

      if (block.sourceLines && block.sourceLines.length > 0) {
        const sourceFontSize = Math.round(block.fontSize * 0.9);
        const sourceLineH = Math.round(sourceFontSize * 1.32);
        textY += block.lines.length > 0 ? Math.round(12 * layout.effectiveScale) : 0;
        ctx.fillStyle = theme.cardSubText;
        ctx.font = `600 ${sourceFontSize}px ${fontFamilyBody}`;
        block.sourceLines.forEach((sLine) => {
          ctx.fillText(sLine, W / 2, textY + sourceLineH / 2);
          textY += sourceLineH;
        });
      }
    }

    ctx.restore();
  });

  // 6. Signature Watermark at Bottom Center
  const watermark = project.content.watermark.trim();
  if (watermark) {
    ctx.save();
    ctx.fillStyle = theme.watermarkText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.font = `italic 600 32px ${fontFamilyArabic}`;
    ctx.fillText(watermark, W / 2, layout.watermarkY);

    // Subtle thin underline accent matching the reference signature
    const wWidth = Math.min(260, ctx.measureText(watermark).width + 24);
    ctx.strokeStyle = hexWithAlpha(theme.bannerBg, 0.72);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - wWidth / 2, layout.watermarkY + 22);
    ctx.lineTo(W / 2 + wWidth / 2, layout.watermarkY + 22);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Optional subtle playback progress bar at very bottom
  if (project.design.showProgressBar && !skipProgressBar) {
    const barH = 8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = theme.progressColor;
    ctx.fillRect(0, H - barH, W * Math.min(1, progress), barH);
  }

  // 8. Preview-only Reels / Shorts Safe-Zone Guide
  if (includeSafeZoneOverlay) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);

    // Right UI rail (like/comment/share buttons)
    ctx.strokeRect(W - 148, H * 0.44, 128, H * 0.44);
    // Bottom caption zone
    ctx.strokeRect(24, H * 0.85, W - 188, H * 0.12);

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(24, 24, 340, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 22px ${fontFamilyBody}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Panduan Area Aman Reels / Shorts', 42, 48);
    ctx.restore();
  }

  ctx.restore();
}

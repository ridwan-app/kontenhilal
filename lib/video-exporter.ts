import { AmbientAudioEngine, renderAmbientWavBlob } from './audio-engine';
import { renderStoryFrame } from './canvas-renderer';
import { STYLE_THEMES } from './presets';
import { CANVAS_HEIGHT, CANVAS_WIDTH, makeExportFileName } from './render-math';
import { ExportResolution, StoryProject } from './types';

export interface ExportResult {
  blob: Blob;
  url: string;
  fileName: string;
  mimeType: string;
  extension: string;
  durationSec: number;
}

export function pickSupportedMimeType(hasAudio = true): { mimeType: string; extension: string } {
  // For browser Canvas MediaRecorder fallback, WebM VP8/VP9 is far more reliable in Chromium
  // than experimental MP4 muxing (primary server ffmpeg export always outputs universal H.264 MP4).
  const candidates = hasAudio
    ? [
        { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
        { mimeType: 'video/mp4', extension: 'mp4' },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1', extension: 'mp4' },
        { mimeType: 'video/mp4', extension: 'mp4' },
      ];

  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', extension: 'webm' };
  }

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' };
}

/**
 * Extracts a compact JPEG keyframe from an uploaded video file so Gemini Vision
 * can inspect the mood, lighting, and setting to auto-generate matching copy.
 */
export async function extractVideoKeyframe(
  videoUrl: string
): Promise<{ dataUrl: string; base64: string; durationSec: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.preload = 'metadata';
    video.src = videoUrl;

    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Gagal membaca file video. Pastikan format MP4, WebM, atau MOV.'));
    };

    video.onloadedmetadata = () => {
      const targetTime = Math.min(Math.max(0.4, video.duration * 0.25), Math.max(0.4, video.duration - 0.1));
      video.currentTime = Number.isFinite(targetTime) ? targetTime : 0;
    };

    video.onseeked = () => {
      const maxDim = 640;
      const vw = video.videoWidth || 720;
      const vh = video.videoHeight || 1280;
      const scale = Math.min(1, maxDim / Math.max(vw, vh));
      const cw = Math.round(vw * scale);
      const ch = Math.round(vh * scale);

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        cleanup();
        reject(new Error('Browser tidak mendukung canvas untuk mengambil cuplikan video.'));
        return;
      }

      ctx.drawImage(video, 0, 0, cw, ch);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      const base64 = dataUrl.split(',')[1] ?? '';
      const info = {
        dataUrl,
        base64,
        durationSec: Number.isFinite(video.duration) ? video.duration : 12,
        width: vw,
        height: vh,
      };
      cleanup();
      resolve(info);
    };
  });
}

export async function compressImageToBase64(imageUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Gagal memproses gambar.'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      resolve(dataUrl.split(',')[1] ?? '');
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar latar.'));
    img.src = imageUrl;
  });
}

export interface ExportVideoParams {
  project: StoryProject;
  resolution: ExportResolution;
  videoFile?: File | null;
  videoUrl?: string | null;
  videoEl: HTMLVideoElement | null;
  imageEl: HTMLImageElement | null;
  topSceneImageEl: HTMLImageElement | null;
  topSceneFocusY: number;
  customAudioFile?: File | null;
  customAudioUrl: string | null;
  onProgress: (percent: number) => void;
  signal: AbortSignal;
}

function renderOverlayCanvas(params: {
  project: StoryProject;
  targetW: number;
  targetH: number;
  topSceneImageEl: HTMLImageElement | null;
  topSceneFocusY: number;
  skipParticles?: boolean;
  skipProgressBar?: boolean;
}): HTMLCanvasElement {
  const { project, targetW, targetH, topSceneImageEl, topSceneFocusY } = params;
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = targetW;
  overlayCanvas.height = targetH;
  const octx = overlayCanvas.getContext('2d');
  if (octx) {
    renderStoryFrame({
      ctx: octx,
      project: {
        ...project,
        design: {
          ...project.design,
          kenBurnsMotion: false,
          animationStyle: 'langsung',
        },
      },
      elapsedSec: Math.max(0.5, project.durationSec * 0.5),
      videoEl: null,
      imageEl: null,
      topSceneImageEl,
      topSceneFocusY,
      includeSafeZoneOverlay: false,
      displayScale: targetW / CANVAS_WIDTH,
      skipBackground: true,
      skipParticles: params.skipParticles ?? true,
      skipProgressBar: params.skipProgressBar ?? true,
    });
  }
  return overlayCanvas;
}

function drawCoverVideoFast(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  targetW: number,
  targetH: number
) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return;
  const srcAspect = vw / vh;
  const dstAspect = targetW / targetH;
  let dw = targetW;
  let dh = targetH;
  let dx = 0;
  let dy = 0;
  if (srcAspect > dstAspect) {
    dh = targetH;
    dw = dh * srcAspect;
    dx = (targetW - dw) / 2;
  } else {
    dw = targetW;
    dh = dw / srcAspect;
    dy = (targetH - dh) / 2;
  }
  ctx.drawImage(video, dx, dy, dw, dh);
}

/**
 * Primary fast path for uploaded videos: sends original video file + pixel-exact
 * transparent PNG overlay rendered with the browser's real Google Fonts to ffmpeg
 * so the output MP4 preserves 100% original video speed, smoothness, and quality.
 */
async function tryServerFfmpegExport({
  project,
  resolution,
  videoFile,
  topSceneImageEl,
  topSceneFocusY,
  customAudioFile,
  onProgress,
  signal,
}: {
  project: StoryProject;
  resolution: ExportResolution;
  videoFile: File;
  topSceneImageEl: HTMLImageElement | null;
  topSceneFocusY: number;
  customAudioFile?: File | null;
  onProgress: (percent: number) => void;
  signal: AbortSignal;
}): Promise<ExportResult | null> {
  const targetW = resolution === '1080p' ? 1080 : 720;
  const targetH = resolution === '1080p' ? 1920 : 1280;

  onProgress(10);

  const overlayCanvas = renderOverlayCanvas({
    project,
    targetW,
    targetH,
    topSceneImageEl,
    topSceneFocusY,
    skipParticles: true,
    skipProgressBar: true,
  });

  const overlayBlob = await new Promise<Blob | null>((res) =>
    overlayCanvas.toBlob((b) => res(b), 'image/png')
  );
  if (!overlayBlob) return null;

  onProgress(22);

  const form = new FormData();
  form.append('video', videoFile, videoFile.name || 'background.mp4');
  form.append('overlay', overlayBlob, 'overlay.png');
  form.append('durationSec', String(Math.max(4, Math.min(60, project.durationSec))));
  form.append('resolution', resolution);
  form.append('audioMode', project.audio.mode);
  form.append('audioVolume', String(project.audio.volume));
  form.append('showProgressBar', project.design.showProgressBar ? '1' : '0');
  const theme = STYLE_THEMES[project.design.themeId] ?? STYLE_THEMES['emas-klasik'];
  form.append('progressColor', theme.progressColor);

  if (project.audio.mode === 'upload' && customAudioFile) {
    form.append('audio', customAudioFile, customAudioFile.name || 'audio.mp3');
  } else if (project.audio.mode === 'ambient') {
    const ambientWav = await renderAmbientWavBlob(
      project.audio.ambientMood,
      project.audio.volume,
      project.durationSec
    );
    if (ambientWav) {
      form.append('audio', ambientWav, 'ambient.wav');
    }
  }

  onProgress(38);

  // Smooth simulated progress indicator while ffmpeg encodes on the server
  let simPct = 38;
  const progressTimer = window.setInterval(() => {
    simPct = Math.min(92, simPct + (simPct < 70 ? 6 : 2));
    onProgress(simPct);
  }, 500);

  try {
    const res = await fetch('/api/export-video', {
      method: 'POST',
      body: form,
      signal,
    });

    if (!res.ok) {
      if (signal.aborted) {
        throw new Error('Ekspor dibatalkan oleh pengguna.');
      }
      const errText = await res.text().catch(() => '');
      console.warn('[export-video] server export returned', res.status, errText.slice(0, 240));
      return null;
    }

    const rawBlob = await res.blob();
    if (!rawBlob || rawBlob.size < 1024) {
      console.warn('[export-video] server export returned empty blob');
      return null;
    }

    const blob =
      rawBlob.type === 'video/mp4'
        ? rawBlob
        : new Blob([rawBlob], { type: 'video/mp4' });
    const url = URL.createObjectURL(blob);
    const fileName = makeExportFileName(
      project.content.titleLine1,
      project.content.titleLine2,
      'mp4'
    );
    onProgress(100);
    return {
      blob,
      url,
      fileName,
      mimeType: 'video/mp4',
      extension: 'mp4',
      durationSec: project.durationSec,
    };
  } catch (err) {
    if (signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw new Error('Ekspor dibatalkan oleh pengguna.');
    }
    console.warn('[export-video] server export failed, using fallback:', err);
    return null;
  } finally {
    window.clearInterval(progressTimer);
  }
}

/**
 * Renders the exact 9:16 composition to a downloadable video file.
 * Uses exact-speed server ffmpeg compositing when an uploaded video File is available,
 * and falls back seamlessly to a fast cached-overlay browser Canvas recorder otherwise.
 */
export async function exportProjectToVideo({
  project,
  resolution,
  videoFile,
  videoUrl,
  videoEl,
  imageEl,
  topSceneImageEl,
  topSceneFocusY,
  customAudioFile,
  customAudioUrl,
  onProgress,
  signal,
}: ExportVideoParams): Promise<ExportResult> {
  await document.fonts.ready;

  // Primary path: exact-speed original video compositing via ffmpeg (zero slow-mo / stutter!)
  if (videoFile && videoFile.size > 0 && videoFile.size <= 80 * 1024 * 1024) {
    const serverResult = await tryServerFfmpegExport({
      project,
      resolution,
      videoFile,
      topSceneImageEl,
      topSceneFocusY,
      customAudioFile,
      onProgress,
      signal,
    });
    if (serverResult) return serverResult;
    if (signal.aborted) {
      throw new Error('Ekspor dibatalkan oleh pengguna.');
    }
    onProgress(0);
  }

  // Fallback path: ultra-fast client-side Canvas captureStream + MediaRecorder
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Browser ini belum mendukung perekaman video otomatis. Gunakan Chrome atau Edge terbaru.');
  }

  const targetW = resolution === '1080p' ? 1080 : 720;
  const targetH = resolution === '1080p' ? 1920 : 1280;
  const fps = 30;
  const durationMs = Math.max(4, project.durationSec) * 1000;

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = targetW;
  exportCanvas.height = targetH;
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal menyiapkan kanvas ekspor video.');
  }

  // Pre-render the heavy static overlay (feathered photo + shadows + cards + fonts) ONCE
  // so every frame during real-time recording is just 2 fast GPU blits instead of 100ms of shadowBlur!
  const useStaticOverlayCache = project.design.animationStyle === 'langsung';
  const cachedOverlay = useStaticOverlayCache
    ? renderOverlayCanvas({
        project,
        targetW,
        targetH,
        topSceneImageEl,
        topSceneFocusY,
        skipParticles: true,
        skipProgressBar: true,
      })
    : null;

  const theme = STYLE_THEMES[project.design.themeId] ?? STYLE_THEMES['emas-klasik'];
  const progressBarH = Math.round(8 * (targetH / CANVAS_HEIGHT));

  // Dedicated compositor-active <video> placed above modal backdrop (imperceptible alpha)
  let activeVideoEl: HTMLVideoElement | null = videoEl;
  let ownsVideoEl = false;
  let prevMuted = false;
  let prevVol = 1;
  let handleEnded: (() => void) | null = null;

  const effectiveVideoUrl = videoUrl || videoEl?.currentSrc || videoEl?.src || null;
  if (effectiveVideoUrl) {
    const dedicated = document.createElement('video');
    dedicated.src = effectiveVideoUrl;
    dedicated.loop = true;
    dedicated.playsInline = true;
    dedicated.preload = 'auto';
    dedicated.playbackRate = 1;
    dedicated.muted = project.audio.mode !== 'video';
    dedicated.volume = project.audio.mode === 'video' ? project.audio.volume : 0;
    dedicated.setAttribute('aria-hidden', 'true');
    dedicated.style.position = 'fixed';
    dedicated.style.right = '0';
    dedicated.style.bottom = '0';
    dedicated.style.width = '64px';
    dedicated.style.height = '64px';
    dedicated.style.zIndex = '60';
    dedicated.style.opacity = '0.01';
    dedicated.style.pointerEvents = 'none';
    document.body.appendChild(dedicated);
    activeVideoEl = dedicated;
    ownsVideoEl = true;

    await new Promise<void>((res) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        dedicated.removeEventListener('loadeddata', done);
        dedicated.removeEventListener('canplay', done);
        dedicated.removeEventListener('error', done);
        res();
      };
      const timer = window.setTimeout(done, 5000);
      if (dedicated.readyState >= 2) {
        done();
        return;
      }
      dedicated.addEventListener('loadeddata', done);
      dedicated.addEventListener('canplay', done);
      dedicated.addEventListener('error', done);
      dedicated.load();
    });

    handleEnded = () => {
      dedicated.currentTime = 0;
      dedicated.play().catch(() => {});
    };
    dedicated.addEventListener('ended', handleEnded);

    try {
      await dedicated.play();
    } catch {
      dedicated.muted = true;
      await dedicated.play().catch(() => {});
    }

    await new Promise<void>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res())));
  } else if (activeVideoEl) {
    prevMuted = activeVideoEl.muted;
    prevVol = activeVideoEl.volume;
    activeVideoEl.loop = true;
    activeVideoEl.currentTime = 0;
    activeVideoEl.muted = project.audio.mode !== 'video';
    activeVideoEl.volume = project.audio.mode === 'video' ? project.audio.volume : 0;
    try {
      await activeVideoEl.play();
    } catch {
      activeVideoEl.muted = true;
      await activeVideoEl.play().catch(() => {});
    }
  }

  const disposeActiveVideo = () => {
    if (!activeVideoEl) return;
    if (handleEnded) activeVideoEl.removeEventListener('ended', handleEnded);
    if (ownsVideoEl) {
      activeVideoEl.pause();
      activeVideoEl.removeAttribute('src');
      activeVideoEl.load();
      activeVideoEl.remove();
    } else {
      activeVideoEl.muted = prevMuted;
      activeVideoEl.volume = prevVol;
    }
  };

  // Use captureStream(fps) cleanly without manual requestFrame() mixing
  const stream = exportCanvas.captureStream(fps);
  const audioEngine = new AmbientAudioEngine();
  const tracks: MediaStreamTrack[] = [...stream.getVideoTracks()];

  if (project.audio.mode === 'ambient') {
    const track = audioEngine.getStreamTrack();
    if (track && track.readyState === 'live') tracks.push(track);
  } else if (project.audio.mode === 'upload' && customAudioUrl) {
    const track = audioEngine.getStreamTrack();
    if (track && track.readyState === 'live') tracks.push(track);
  } else if (project.audio.mode === 'video' && activeVideoEl) {
    try {
      const vidStream = (
        activeVideoEl as HTMLVideoElement & { captureStream?: () => MediaStream }
      ).captureStream?.();
      const vidAudioTrack = vidStream?.getAudioTracks()[0];
      if (vidAudioTrack && vidAudioTrack.readyState === 'live') {
        tracks.push(vidAudioTrack);
      }
    } catch {
      // ignore if browser blocks video audio capture
    }
  }

  const hasAudioTrack = tracks.some((t) => t.kind === 'audio');
  const combinedStream = new MediaStream(tracks);
  const { mimeType, extension } = pickSupportedMimeType(hasAudioTrack);
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: resolution === '1080p' ? 5_500_000 : 3_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const scaleX = targetW / CANVAS_WIDTH;

  if (project.audio.mode === 'ambient') {
    audioEngine.startAmbient(project.audio);
  } else if (project.audio.mode === 'upload' && customAudioUrl) {
    audioEngine.startCustomAudio(customAudioUrl, project.audio.volume);
  }

  return new Promise((resolve, reject) => {
    let rafId = 0;
    let finished = false;
    let lastReportedPct = -1;
    let startTime: number | null = null;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      audioEngine.dispose();
      disposeActiveVideo();
      signal.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      if (finished) return;
      finished = true;
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      cleanup();
      reject(new Error('Ekspor dibatalkan oleh pengguna.'));
    };

    signal.addEventListener('abort', handleAbort);

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error('Terjadi kesalahan saat merekam video.'));
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      cleanup();
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const fileName = makeExportFileName(
        project.content.titleLine1,
        project.content.titleLine2,
        extension
      );
      onProgress(100);
      resolve({
        blob,
        url,
        fileName,
        mimeType,
        extension,
        durationSec: project.durationSec,
      });
    };

    recorder.start(250);

    const drawLoop = (now: number) => {
      if (finished) return;
      if (startTime === null) {
        startTime = now;
      }

      const elapsedMs = now - startTime;
      const elapsedSec = elapsedMs / 1000;

      if (activeVideoEl && (activeVideoEl.paused || activeVideoEl.ended)) {
        if (activeVideoEl.ended) {
          try {
            activeVideoEl.currentTime = 0;
          } catch {
            // ignore
          }
        }
        activeVideoEl.play().catch(() => {});
      }

      if (cachedOverlay && activeVideoEl && activeVideoEl.readyState >= 2 && activeVideoEl.videoWidth > 0) {
        // Fast path: 2 direct GPU blits only!
        drawCoverVideoFast(ctx, activeVideoEl, targetW, targetH);
        ctx.drawImage(cachedOverlay, 0, 0);
        if (project.design.showProgressBar) {
          const pctProg = Math.min(1, elapsedMs / durationMs);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.fillRect(0, targetH - progressBarH, targetW, progressBarH);
          ctx.fillStyle = theme.progressColor;
          ctx.fillRect(0, targetH - progressBarH, targetW * pctProg, progressBarH);
        }
      } else {
        renderStoryFrame({
          ctx,
          project,
          elapsedSec,
          videoEl: activeVideoEl,
          imageEl,
          topSceneImageEl,
          topSceneFocusY,
          includeSafeZoneOverlay: false,
          displayScale: scaleX,
        });
      }

      const pct = Math.min(99, Math.round((elapsedMs / durationMs) * 100));
      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        onProgress(pct);
      }

      if (elapsedMs >= durationMs) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }
      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
  });
}

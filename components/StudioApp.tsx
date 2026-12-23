'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientAudioEngine } from '@/lib/audio-engine';
import { clearLayoutCache, renderStoryFrame } from '@/lib/canvas-renderer';
import { createInitialProject, TOP_SCENE_PRESETS } from '@/lib/presets';
import {
  loadActiveProject,
  loadDefaultWatermark,
  loadSavedDrafts,
  saveActiveProject,
  saveDefaultWatermark,
  saveDrafts,
} from '@/lib/storage';
import {
  AiGeneratedPayload,
  ContentCategory,
  ExportResolution,
  MediaSourceState,
  SavedDraft,
  StoryProject,
  StudioTab,
  TopicIdea,
  TopicSource,
} from '@/lib/types';
import {
  compressImageToBase64,
  ExportResult,
  exportProjectToVideo,
  extractVideoKeyframe,
} from '@/lib/video-exporter';
import ConceptModal from './ConceptModal';
import ControlPanel from './ControlPanel';
import DraftsModal from './DraftsModal';
import ExportModal from './ExportModal';
import Header from './Header';
import PreviewStage from './PreviewStage';
import ReferenceModal from './ReferenceModal';

const INITIAL_MEDIA: MediaSourceState = {
  kind: 'atmosphere',
  objectUrl: null,
  fileName: null,
  durationSec: null,
  width: null,
  height: null,
  analysisSummary: null,
};

export default function StudioApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const topSceneCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const customTopSceneImgRef = useRef<HTMLImageElement | null>(null);
  const customTopSceneUrlRef = useRef<string | null>(null);
  const audioEngineRef = useRef<AmbientAudioEngine | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const uploadedVideoFileRef = useRef<File | null>(null);
  const uploadedAudioFileRef = useRef<File | null>(null);

  const [project, setProject] = useState<StoryProject>(() => createInitialProject());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<StudioTab>('media');
  const [mediaSource, setMediaSource] = useState<MediaSourceState>(INITIAL_MEDIA);
  const [customTopSceneUrl, setCustomTopSceneUrl] = useState<string | null>(null);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const elapsedRef = useRef(0);
  const projectRef = useRef(project);
  const isPlayingRef = useRef(isPlaying);
  const mediaKindRef = useRef(mediaSource.kind);

  // Drafts & modals
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [conceptOpen, setConceptOpen] = useState(false);

  // AI states
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [isAnalyzingMedia, setIsAnalyzingMedia] = useState(false);
  const [isSuggestingTopics, setIsSuggestingTopics] = useState(false);
  const [topicIdeas, setTopicIdeas] = useState<TopicIdea[]>([]);
  const [topicSources, setTopicSources] = useState<TopicSource[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);

  // Export states
  const [resolution, setResolution] = useState<ExportResolution>('1080p');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);

  // Quiet inline toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // Keep refs synced for 60fps Canvas loop without re-subscribing
  useEffect(() => {
    projectRef.current = project;
    if (hydrated) {
      saveActiveProject(project);
      if (project.content.watermark.trim()) {
        saveDefaultWatermark(project.content.watermark);
      }
    }
  }, [project, hydrated]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    mediaKindRef.current = mediaSource.kind;
  }, [mediaSource.kind]);

  // Hydrate persisted drafts & active project on client mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = loadSavedDrafts();
      setDrafts(saved);
      const active = loadActiveProject();
      if (active) {
        setProject(active);
      } else {
        const savedWm = loadDefaultWatermark();
        setProject((prev) => ({
          ...prev,
          content: { ...prev.content, watermark: savedWm },
        }));
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync audio playback with play/pause and volume changes (user-initiated only after first click)
  const audioUnlockedRef = useRef(false);
  const { mode: audioMode, ambientMood: audioMood, volume: audioVolume, trackLabel: audioTrackLabel } =
    project.audio;

  useEffect(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    engine.setVolume(audioVolume);

    if (videoRef.current) {
      videoRef.current.muted = isExporting || audioMode !== 'video' || !isPlaying;
      videoRef.current.volume = !isExporting && audioMode === 'video' ? audioVolume : 0;
    }

    if (!isPlaying || !audioUnlockedRef.current || isExporting) {
      engine.stop();
      return;
    }

    if (audioMode === 'ambient') {
      engine.startAmbient({
        mode: audioMode,
        ambientMood: audioMood,
        volume: audioVolume,
        trackLabel: audioTrackLabel,
      });
    } else if (audioMode === 'upload' && customAudioUrl) {
      engine.startCustomAudio(customAudioUrl, audioVolume);
    } else {
      engine.stop();
    }
  }, [isPlaying, audioMode, audioMood, audioVolume, audioTrackLabel, customAudioUrl, isExporting]);

  // Preload built-in realistic cinematic header scenes once for instant zero-lag switching
  useEffect(() => {
    const cache = topSceneCacheRef.current;
    TOP_SCENE_PRESETS.forEach((scene) => {
      if (!cache.has(scene.id)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = scene.imagePath;
        cache.set(scene.id, img);
      }
    });
  }, []);

  const getActiveTopSceneElement = useCallback((topSceneId: StoryProject['design']['topSceneId']) => {
    if (topSceneId === 'none') return { el: null, focusY: 0.45 };
    if (topSceneId === 'custom') {
      return { el: customTopSceneImgRef.current, focusY: 0.42 };
    }
    const preset = TOP_SCENE_PRESETS.find((p) => p.id === topSceneId);
    const el = topSceneCacheRef.current.get(topSceneId) ?? null;
    return { el, focusY: preset?.focusY ?? 0.45 };
  }, []);

  // Main Canvas render loop (runs smoothly at ~24fps preview pacing without blocking UI)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastDrawTs = 0;
    let lastUiSyncTs = 0;
    let disposed = false;

    const drawCurrent = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const p = projectRef.current;
      const topScene = getActiveTopSceneElement(p.design.topSceneId);
      renderStoryFrame({
        ctx,
        project: p,
        elapsedSec: elapsedRef.current,
        videoEl: mediaKindRef.current === 'video' ? videoRef.current : null,
        imageEl: mediaKindRef.current === 'image' ? imageRef.current : null,
        topSceneImageEl: topScene.el,
        topSceneFocusY: topScene.focusY,
        includeSafeZoneOverlay: p.design.showSafeZone,
        displayScale: canvas.width / 1080,
      });
    };

    let lastPausedKey = '';
    let lastVideoResumeTryTs = 0;
    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (isPlayingRef.current && !isExporting) {
        const dur = Math.max(4, projectRef.current.durationSec);
        elapsedRef.current = (elapsedRef.current + dt) % dur;

        // Keep uploaded preview background video actively playing if browser paused or ended it
        const vid = videoRef.current;
        if (
          mediaKindRef.current === 'video' &&
          vid &&
          vid.src &&
          (vid.paused || vid.ended) &&
          now - lastVideoResumeTryTs > 500
        ) {
          lastVideoResumeTryTs = now;
          vid.loop = true;
          if (vid.ended) {
            try {
              vid.currentTime = 0;
            } catch {
              // ignore
            }
          }
          vid.play().catch(() => {
            if (!vid.muted) {
              vid.muted = true;
              vid.play().catch(() => {});
            }
          });
        }

        if (now - lastUiSyncTs > 180) {
          lastUiSyncTs = now;
          setElapsedSec(elapsedRef.current);
        }

        if (now - lastDrawTs >= 40) {
          lastDrawTs = now;
          lastPausedKey = '';
          drawCurrent();
        }
      } else if (!isExporting) {
        const p = projectRef.current;
        const pausedKey = `${p.updatedAt}|${p.design.topSceneId}|${p.design.showSafeZone}|${mediaKindRef.current}|${elapsedRef.current.toFixed(2)}`;
        if (pausedKey !== lastPausedKey) {
          lastPausedKey = pausedKey;
          drawCurrent();
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    // Draw initial crisp frame once fonts settle (clearing pre-font width cache)
    document.fonts.ready.then(() => {
      clearLayoutCache();
      lastPausedKey = '';
      if (!disposed) drawCurrent();
    });
    drawCurrent();
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [isExporting, getActiveTopSceneElement]);

  // Cleanup audio engine and object URLs on unmount
  useEffect(() => {
    return () => {
      audioEngineRef.current?.dispose();
      exportAbortRef.current?.abort();
      if (customTopSceneUrlRef.current) {
        URL.revokeObjectURL(customTopSceneUrlRef.current);
      }
    };
  }, []);

  const ensureAudioEngine = () => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new AmbientAudioEngine();
    }
    return audioEngineRef.current;
  };

  const handleTogglePlay = useCallback(() => {
    audioUnlockedRef.current = true;
    ensureAudioEngine();
    setIsPlaying((prev) => {
      const next = !prev;
      if (videoRef.current && mediaKindRef.current === 'video') {
        if (next) {
          videoRef.current.play().catch(() => {});
        } else {
          videoRef.current.pause();
        }
      }
      return next;
    });
  }, []);

  const handleRestart = useCallback(() => {
    elapsedRef.current = 0;
    setElapsedSec(0);
    if (videoRef.current && mediaKindRef.current === 'video') {
      videoRef.current.currentTime = 0;
      if (isPlayingRef.current) videoRef.current.play().catch(() => {});
    }
  }, []);

  const handleSeek = useCallback((sec: number) => {
    elapsedRef.current = sec;
    setElapsedSec(sec);
    if (videoRef.current && mediaKindRef.current === 'video' && videoRef.current.duration) {
      videoRef.current.currentTime = sec % videoRef.current.duration;
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    audioUnlockedRef.current = true;
    ensureAudioEngine();
    setProject((prev) => ({
      ...prev,
      audio: {
        ...prev.audio,
        mode: prev.audio.mode === 'mute' ? 'ambient' : 'mute',
      },
    }));
  }, []);

  const handleUploadMedia = useCallback(
    (file: File) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) {
        setAiError('Format file tidak didukung. Unggah video (MP4/WebM/MOV) atau gambar (JPG/PNG).');
        return;
      }

      setAiError(null);
      if (mediaSource.objectUrl) {
        URL.revokeObjectURL(mediaSource.objectUrl);
      }

      const objectUrl = URL.createObjectURL(file);

      if (isVideo) {
        uploadedVideoFileRef.current = file;
        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.src = objectUrl;
          videoEl.muted = true;
          videoEl.loop = true;
          videoEl.onloadedmetadata = () => {
            const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : null;
            setMediaSource({
              kind: 'video',
              objectUrl,
              fileName: file.name,
              durationSec: dur,
              width: videoEl.videoWidth || null,
              height: videoEl.videoHeight || null,
              analysisSummary: null,
            });
            videoEl.play().catch(() => {});
          };
          videoEl.load();
        }
        setMediaSource({
          kind: 'video',
          objectUrl,
          fileName: file.name,
          durationSec: null,
          width: null,
          height: null,
          analysisSummary: null,
        });
        showToast('Video latar berhasil dimuat.');
      } else {
        uploadedVideoFileRef.current = null;
        const img = new Image();
        img.onload = () => {
          imageRef.current = img;
          setMediaSource({
            kind: 'image',
            objectUrl,
            fileName: file.name,
            durationSec: null,
            width: img.naturalWidth,
            height: img.naturalHeight,
            analysisSummary: null,
          });
        };
        img.src = objectUrl;
        showToast('Gambar latar berhasil dimuat.');
      }
    },
    [mediaSource.objectUrl, showToast]
  );

  const handleClearMedia = useCallback(() => {
    if (mediaSource.objectUrl) {
      URL.revokeObjectURL(mediaSource.objectUrl);
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
    uploadedVideoFileRef.current = null;
    imageRef.current = null;
    setMediaSource(INITIAL_MEDIA);
  }, [mediaSource.objectUrl]);

  const applyAiPayload = useCallback((data: AiGeneratedPayload) => {
    setProject((prev) => ({
      ...prev,
      name: `${data.titleLine1} ${data.titleLine2}`.trim(),
      content: {
        ...prev.content,
        titleLine1: data.titleLine1 || prev.content.titleLine1,
        titleLine2: data.titleLine2 || '',
        openingCard: data.openingCard || prev.content.openingCard,
        bridgeText: data.bridgeText || prev.content.bridgeText,
        quoteCard: data.quoteCard || prev.content.quoteCard,
        quoteSource: data.quoteSource || '',
        closingCard: data.closingCard || prev.content.closingCard,
        youtubeTitle: data.youtubeTitle || prev.content.youtubeTitle,
        caption: data.caption || prev.content.caption,
        hashtags:
          Array.isArray(data.hashtags) && data.hashtags.length > 0
            ? data.hashtags
            : prev.content.hashtags,
        tags:
          Array.isArray(data.tags) && data.tags.length > 0
            ? data.tags
            : prev.content.tags,
        sceneImagePrompt: data.sceneImagePrompt || prev.content.sceneImagePrompt,
      },
      design: {
        ...prev.design,
        themeId: data.recommendedThemeId ?? prev.design.themeId,
        topSceneId: data.recommendedTopSceneId ?? prev.design.topSceneId,
        scrimOpacity:
          typeof data.recommendedScrim === 'number'
            ? Math.max(0.24, Math.min(0.7, data.recommendedScrim))
            : prev.design.scrimOpacity,
      },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const handleAnalyzeMedia = useCallback(
    async (hint: string) => {
      if (!mediaSource.objectUrl || mediaSource.kind === 'atmosphere') return;
      setAiError(null);
      setIsAnalyzingMedia(true);

      try {
        let base64 = '';
        if (mediaSource.kind === 'video') {
          const frame = await extractVideoKeyframe(mediaSource.objectUrl);
          base64 = frame.base64;
        } else {
          base64 = await compressImageToBase64(mediaSource.objectUrl);
        }

        const res = await fetch('/api/analyze-media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: 'image/jpeg',
            category: project.category,
            hint,
          }),
        });

        const json = (await res.json()) as { data?: AiGeneratedPayload; error?: string };
        if (!res.ok || !json.data) {
          throw new Error(json.error || 'Gagal menganalisis media latar.');
        }

        applyAiPayload(json.data);
        setMediaSource((prev) => ({
          ...prev,
          analysisSummary: json.data?.visualMood ?? null,
        }));
        showToast('Naskah, tema, dan caption otomatis selesai dibuat.');
        setActiveTab('naskah');
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'Gagal menganalisis media latar.');
      } finally {
        setIsAnalyzingMedia(false);
      }
    },
    [mediaSource, project.category, applyAiPayload, showToast]
  );

  const handleGenerateScript = useCallback(
    async (topic: string, category: ContentCategory, styleNote: string) => {
      setAiError(null);
      setIsGeneratingScript(true);

      try {
        const res = await fetch('/api/generate-script', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, category, styleNote }),
        });

        const json = (await res.json()) as { data?: AiGeneratedPayload; error?: string };
        if (!res.ok || !json.data) {
          throw new Error(json.error || 'Gagal membuat naskah AI.');
        }

        applyAiPayload(json.data);
        showToast('Naskah baru siap dipakai dan diedit.');
        setActiveTab('naskah');
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.');
      } finally {
        setIsGeneratingScript(false);
      }
    },
    [applyAiPayload, showToast]
  );

  const handleSuggestTopics = useCallback(async (category: ContentCategory, keyword: string) => {
    setAiError(null);
    setIsSuggestingTopics(true);
    try {
      const res = await fetch('/api/suggest-topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, keyword }),
      });

      const json = (await res.json()) as {
        ideas?: TopicIdea[];
        sources?: TopicSource[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(json.ideas) || json.ideas.length === 0) {
        throw new Error(json.error || 'Gagal mencari ide topik viral.');
      }

      setTopicIdeas(json.ideas);
      setTopicSources(Array.isArray(json.sources) ? json.sources : []);
      showToast(`${json.ideas.length} ide topik potensial siap dipilih.`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal menghubungi layanan pencarian ide.');
    } finally {
      setIsSuggestingTopics(false);
    }
  }, [showToast]);

  const handlePickTopicIdea = useCallback(
    async (idea: TopicIdea) => {
      setProject((prev) => ({ ...prev, category: idea.category }));
      await handleGenerateScript(`${idea.title} — ${idea.hook}`, idea.category, '');
    },
    [handleGenerateScript]
  );

  const handleUploadTopScene = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setAiError('Pilih file gambar (JPG, PNG, atau WebP) untuk bagian atas.');
        return;
      }
      if (customTopSceneUrlRef.current) {
        URL.revokeObjectURL(customTopSceneUrlRef.current);
      }
      const url = URL.createObjectURL(file);
      customTopSceneUrlRef.current = url;
      const img = new Image();
      img.onload = () => {
        customTopSceneImgRef.current = img;
        setCustomTopSceneUrl(url);
        setProject((prev) => ({
          ...prev,
          design: { ...prev.design, topSceneId: 'custom' },
        }));
      };
      img.src = url;
      showToast('Gambar sinematik atas berhasil dipasang.');
    },
    [showToast]
  );

  const handleClearTopScene = useCallback(() => {
    if (customTopSceneUrlRef.current) {
      URL.revokeObjectURL(customTopSceneUrlRef.current);
      customTopSceneUrlRef.current = null;
    }
    customTopSceneImgRef.current = null;
    setCustomTopSceneUrl(null);
    setProject((prev) => ({
      ...prev,
      design: { ...prev.design, topSceneId: 'none' },
    }));
  }, []);

  const handleUploadAudio = useCallback(
    (file: File) => {
      if (!file.type.startsWith('audio/')) {
        setAiError('Pilih file audio berformat MP3, WAV, atau M4A.');
        return;
      }
      if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
      const url = URL.createObjectURL(file);
      uploadedAudioFileRef.current = file;
      setCustomAudioUrl(url);
      setCustomAudioName(file.name);
      audioUnlockedRef.current = true;
      ensureAudioEngine();
      setProject((prev) => ({
        ...prev,
        audio: {
          ...prev.audio,
          mode: 'upload',
          trackLabel: file.name,
        },
      }));
      showToast('Audio latar berhasil ditambahkan.');
    },
    [customAudioUrl, showToast]
  );

  const handleClearAudioFile = useCallback(() => {
    if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
    uploadedAudioFileRef.current = null;
    setCustomAudioUrl(null);
    setCustomAudioName(null);
    setProject((prev) => ({
      ...prev,
      audio: { ...prev.audio, mode: 'ambient', trackLabel: 'Melodi Syahdu (Bawaan)' },
    }));
  }, [customAudioUrl]);

  const handleSaveDraft = useCallback(() => {
    const newDraft: SavedDraft = {
      id: `draft-${Date.now()}`,
      project: {
        ...project,
        id: `project-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      },
      savedAt: new Date().toISOString(),
    };
    const next = [newDraft, ...drafts].slice(0, 30);
    setDrafts(next);
    saveDrafts(next);
    showToast('Naskah tersimpan di daftar draf.');
  }, [project, drafts, showToast]);

  const handleLoadDraft = useCallback(
    (draft: SavedDraft) => {
      setProject(draft.project);
      setDraftsOpen(false);
      elapsedRef.current = 0;
      setElapsedSec(0);
      showToast('Draf berhasil dibuka.');
    },
    [showToast]
  );

  const handleDeleteDraft = useCallback(
    (id: string) => {
      const next = drafts.filter((d) => d.id !== id);
      setDrafts(next);
      saveDrafts(next);
      showToast('Draf dihapus.');
    },
    [drafts, showToast]
  );

  const resumePreviewVideo = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || mediaKindRef.current !== 'video' || !vid.src) return;
    vid.loop = true;
    vid.muted = projectRef.current.audio.mode !== 'video' || !isPlayingRef.current;
    vid.volume = projectRef.current.audio.mode === 'video' ? projectRef.current.audio.volume : 0;
    if (isPlayingRef.current) {
      if (vid.ended) {
        try {
          vid.currentTime = 0;
        } catch {
          // ignore
        }
      }
      vid.play().catch(() => {
        // Fallback to muted playback if browser blocks unmuted autoplay after modal/export
        vid.muted = true;
        vid.play().catch(() => {});
      });
    }
  }, []);

  const handleStartExport = useCallback(async () => {
    if (isExporting) return;
    audioEngineRef.current?.stop();
    // Pause & mute preview decoder while export owns a dedicated decoder so hardware slots never contend
    if (videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.pause();
    }
    setExportError(null);
    if (exportResult?.url) {
      URL.revokeObjectURL(exportResult.url);
    }
    setExportResult(null);
    setExportProgress(0);
    setExportModalOpen(true);
    setIsExporting(true);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const topScene = getActiveTopSceneElement(project.design.topSceneId);
      const res = await exportProjectToVideo({
        project,
        resolution,
        videoFile: mediaSource.kind === 'video' ? uploadedVideoFileRef.current : null,
        videoUrl: mediaSource.kind === 'video' ? mediaSource.objectUrl : null,
        videoEl: mediaSource.kind === 'video' ? videoRef.current : null,
        imageEl: mediaSource.kind === 'image' ? imageRef.current : null,
        topSceneImageEl: topScene.el,
        topSceneFocusY: topScene.focusY,
        customAudioFile: uploadedAudioFileRef.current,
        customAudioUrl,
        onProgress: (pct) => setExportProgress(pct),
        signal: controller.signal,
      });
      setExportResult(res);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal mengekspor video.');
    } finally {
      setIsExporting(false);
      // Resume preview background video smoothly right after export finishes or is cancelled
      window.setTimeout(() => {
        resumePreviewVideo();
      }, 60);
    }
  }, [
    isExporting,
    exportResult,
    project,
    resolution,
    mediaSource.kind,
    mediaSource.objectUrl,
    customAudioUrl,
    getActiveTopSceneElement,
    resumePreviewVideo,
  ]);

  const handleCancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
  }, []);

  // Spacebar play/pause shortcut when not typing in an input/textarea
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && !draftsOpen && !referenceOpen && !conceptOpen && !exportModalOpen) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, draftsOpen, referenceOpen, conceptOpen, exportModalOpen]);

  return (
    <div id="studio" className="min-h-screen flex flex-col bg-[#F4F5F7]">
      {/* Visually unobtrusive but compositor-active video decoder element (keeps frames decoding smoothly) */}
      <video
        ref={videoRef}
        playsInline
        muted
        loop
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 z-0 h-12 w-12 opacity-[0.01]"
      />

      <Header
        draftCount={drafts.length}
        onOpenDrafts={() => setDraftsOpen(true)}
        onOpenReference={() => setReferenceOpen(true)}
        onOpenConcept={() => setConceptOpen(true)}
        onStartExport={handleStartExport}
        isExporting={isExporting}
      />

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-4 lg:py-5">
        {/* Crisp single-line editorial intro heading */}
        <div className="mb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] text-balance">
              Studio Konten Kisah &amp; Hadits 9:16
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#4B5563]">
              Unggah video latar Anda, pasang gambar atas dari chat, lalu cari ide viral &amp; buat narasi siap salin untuk @hilalfurqan.
            </p>
          </div>
          <p className="text-xs text-[#6B7280] shrink-0">
            @hilalfurqan · 9:16 Reels &amp; Shorts
          </p>
        </div>

        {/* Balanced 2-column studio workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.92fr)] gap-5 lg:gap-7 items-start">
          <div className="order-2 lg:order-1">
            <ControlPanel
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              project={project}
              onUpdateProject={(updater) =>
                setProject((prev) => ({
                  ...updater(prev),
                  updatedAt: new Date().toISOString(),
                }))
              }
              mediaSource={mediaSource}
              onUploadMedia={handleUploadMedia}
              onClearMedia={handleClearMedia}
              onAnalyzeMedia={handleAnalyzeMedia}
              isAnalyzingMedia={isAnalyzingMedia}
              onGenerateScript={handleGenerateScript}
              isGeneratingScript={isGeneratingScript}
              topicIdeas={topicIdeas}
              topicSources={topicSources}
              isSuggestingTopics={isSuggestingTopics}
              onSuggestTopics={handleSuggestTopics}
              onPickTopicIdea={handlePickTopicIdea}
              aiError={aiError}
              onClearAiError={() => setAiError(null)}
              onUploadAudio={handleUploadAudio}
              onClearAudioFile={handleClearAudioFile}
              customAudioName={customAudioName}
              resolution={resolution}
              onChangeResolution={setResolution}
              onSaveDraft={handleSaveDraft}
              onStartExport={handleStartExport}
              customTopSceneUrl={customTopSceneUrl}
              onUploadTopScene={handleUploadTopScene}
              onClearTopScene={handleClearTopScene}
            />
          </div>

          <div className="order-1 lg:order-2">
            <PreviewStage
              canvasRef={canvasRef}
              project={project}
              mediaSource={mediaSource}
              isPlaying={isPlaying}
              elapsedSec={elapsedSec}
              onTogglePlay={handleTogglePlay}
              onRestart={handleRestart}
              onSeek={handleSeek}
              onToggleMute={handleToggleMute}
              onSaveDraft={handleSaveDraft}
            />
          </div>
        </div>
      </main>

      {/* Modals */}
      <ExportModal
        open={exportModalOpen}
        isExporting={isExporting}
        progress={exportProgress}
        error={exportError}
        result={exportResult}
        project={project}
        onCancel={handleCancelExport}
        onClose={() => {
          setExportModalOpen(false);
          window.setTimeout(() => resumePreviewVideo(), 60);
        }}
      />

      <DraftsModal
        open={draftsOpen}
        drafts={drafts}
        onClose={() => setDraftsOpen(false)}
        onLoadDraft={handleLoadDraft}
        onDeleteDraft={handleDeleteDraft}
      />

      <ReferenceModal open={referenceOpen} onClose={() => setReferenceOpen(false)} />
      <ConceptModal open={conceptOpen} onClose={() => setConceptOpen(false)} />

      {/* Quiet ephemeral toast notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#111827] text-white px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

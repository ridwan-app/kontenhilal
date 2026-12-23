'use client';

import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Loader2,
  Music,
  Palette,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  CATEGORY_OPTIONS,
  STYLE_THEMES,
  TOP_SCENE_PRESETS,
} from '@/lib/presets';
import {
  buildFullCaption,
  formatTagsCsv,
  formatTimeMMSS,
  validateTopicInput,
} from '@/lib/render-math';
import {
  AnimationStyle,
  AudioMode,
  AudioSettings,
  ContentCategory,
  ExportResolution,
  MediaSourceState,
  StoryProject,
  StudioTab,
  ThemeId,
  TopicIdea,
  TopicSource,
} from '@/lib/types';

interface ControlPanelProps {
  activeTab: StudioTab;
  onChangeTab: (tab: StudioTab) => void;
  project: StoryProject;
  onUpdateProject: (updater: (prev: StoryProject) => StoryProject) => void;
  mediaSource: MediaSourceState;
  onUploadMedia: (file: File) => void;
  onClearMedia: () => void;
  onAnalyzeMedia: (hint: string) => Promise<void>;
  isAnalyzingMedia: boolean;
  onGenerateScript: (topic: string, category: ContentCategory, styleNote: string) => Promise<void>;
  isGeneratingScript: boolean;
  topicIdeas: TopicIdea[];
  topicSources: TopicSource[];
  isSuggestingTopics: boolean;
  onSuggestTopics: (category: ContentCategory, keyword: string) => Promise<void>;
  onPickTopicIdea: (idea: TopicIdea) => Promise<void>;
  aiError: string | null;
  onClearAiError: () => void;
  onUploadAudio: (file: File) => void;
  onClearAudioFile: () => void;
  customAudioName: string | null;
  resolution: ExportResolution;
  onChangeResolution: (res: ExportResolution) => void;
  onSaveDraft: () => void;
  onStartExport: () => void;
  customTopSceneUrl: string | null;
  onUploadTopScene: (file: File) => void;
  onClearTopScene: () => void;
}

const TABS: Array<{ id: StudioTab; label: string }> = [
  { id: 'media', label: 'Ide & Media' },
  { id: 'naskah', label: 'Naskah' },
  { id: 'desain', label: 'Tampilan' },
  { id: 'ekspor', label: 'Caption & Ekspor' },
];

const DURATIONS = [10, 12, 15, 20, 30, 45, 60];

export default function ControlPanel({
  activeTab,
  onChangeTab,
  project,
  onUpdateProject,
  mediaSource,
  onUploadMedia,
  onClearMedia,
  onAnalyzeMedia,
  isAnalyzingMedia,
  onGenerateScript,
  isGeneratingScript,
  topicIdeas,
  topicSources,
  isSuggestingTopics,
  onSuggestTopics,
  onPickTopicIdea,
  aiError,
  onClearAiError,
  onUploadAudio,
  onClearAudioFile,
  customAudioName,
  resolution,
  onChangeResolution,
  onSaveDraft,
  onStartExport,
  customTopSceneUrl,
  onUploadTopScene,
  onClearTopScene,
}: ControlPanelProps) {
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const topSceneInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [mediaHint, setMediaHint] = useState('');
  const [topic, setTopic] = useState('');
  const [styleNote, setStyleNote] = useState('');
  const [topicError, setTopicError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadMedia(file);
  };

  const handleScriptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateTopicInput(topic);
    if (err) {
      setTopicError(err);
      return;
    }
    setTopicError(null);
    onClearAiError();
    await onGenerateScript(topic, project.category, styleNote);
  };

  const fullCaption = buildFullCaption(project.content.caption, project.content.hashtags);
  const tagsCsv = formatTagsCsv(project.content.tags);

  return (
    <section
      aria-label="Panel editor konten"
      className="flex flex-col bg-white border border-[#E2E5EB] rounded-2xl overflow-hidden"
    >
      {/* Segmented studio tab navigation */}
      <div
        role="tablist"
        aria-label="Bagian editor"
        className="grid grid-cols-4 border-b border-[#E2E5EB] bg-[#F8F9FB] p-1.5 gap-1"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(tab.id)}
              className={`py-2 px-2 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132] ${
                active
                  ? 'bg-white text-[#111827] shadow-xs border border-[#E2E5EB]'
                  : 'text-[#6B7280] hover:text-[#111827] border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-4 sm:p-5 space-y-4">
        {/* Global AI error banner if any */}
        {aiError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start justify-between gap-3"
          >
            <span>{aiError}</span>
            <button
              type="button"
              onClick={onClearAiError}
              className="text-xs font-semibold text-red-700 hover:underline shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* TAB 1: MEDIA & SMART AI */}
        {activeTab === 'media' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">
                1. Unggah Video atau Gambar Latar
              </h2>
              <p className="mt-0.5 text-xs text-[#4B5563]">
                Unggah klip vertikal atau horizontal (MP4, WebM, MOV, JPG, PNG). Sistem otomatis memotongnya ke rasio 9:16.
              </p>

              <input
                ref={mediaInputRef}
                type="file"
                accept="video/*,image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadMedia(file);
                  e.target.value = '';
                }}
                className="sr-only"
                aria-label="Pilih file video atau gambar latar"
              />

              {mediaSource.kind === 'atmosphere' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  className={`mt-2.5 rounded-xl border border-dashed p-4 text-center transition-colors ${
                    isDragging
                      ? 'border-[#0F5132] bg-[#0F5132]/5'
                      : 'border-[#CBD5E1] bg-[#F8F9FB]'
                  }`}
                >
                  <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E2E5EB] text-[#0F5132]">
                    <Upload className="w-4 h-4" />
                  </div>
                  <p className="text-sm font-semibold text-[#111827]">
                    Tarik &amp; lepas video latar ke sini
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    atau pilih file dari HP / komputer Anda
                  </p>
                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#111827] text-white hover:bg-[#1F2937] transition-colors cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5" />
                    Pilih Video / Gambar
                  </button>
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FB] p-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-[#E2E5EB] text-[#0F5132]">
                        {mediaSource.kind === 'video' ? (
                          <Film className="w-4 h-4" />
                        ) : (
                          <ImageIcon className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] truncate">
                          {mediaSource.fileName}
                        </p>
                        <p className="text-xs text-[#6B7280] font-mono tabular-nums mt-0.5">
                          {mediaSource.kind === 'video' ? 'Video' : 'Gambar'}
                          {mediaSource.width && mediaSource.height
                            ? ` · ${mediaSource.width}×${mediaSource.height}`
                            : ''}
                          {mediaSource.durationSec
                            ? ` · ${formatTimeMMSS(mediaSource.durationSec)}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => mediaInputRef.current?.click()}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#374151] hover:bg-white rounded-md border border-transparent hover:border-[#E2E5EB] cursor-pointer"
                      >
                        Ganti
                      </button>
                      <button
                        type="button"
                        onClick={onClearMedia}
                        aria-label="Hapus media latar"
                        className="p-1.5 text-[#6B7280] hover:text-red-600 hover:bg-white rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {mediaSource.analysisSummary && (
                    <p className="text-xs text-[#0F5132] bg-[#0F5132]/6 rounded-lg px-3 py-2">
                      Analisis suasana: {mediaSource.analysisSummary}
                    </p>
                  )}

                  {/* Smart One-Click AI Generation from Uploaded Video */}
                  <div className="pt-3 border-t border-[#E2E5EB] space-y-2.5">
                    <label
                      htmlFor="media-hint"
                      className="block text-xs font-semibold text-[#374151]"
                    >
                      Arah pesan opsional (boleh dikosongkan)
                    </label>
                    <input
                      id="media-hint"
                      type="text"
                      value={mediaHint}
                      onChange={(e) => setMediaHint(e.target.value)}
                      placeholder="Contoh: tentang sabar saat diuji, atau syukur di pagi hari"
                      className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/15"
                    />
                    <button
                      type="button"
                      disabled={isAnalyzingMedia}
                      onClick={() => onAnalyzeMedia(mediaHint)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {isAnalyzingMedia ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Membaca suasana & menyusun naskah...
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-4 h-4" />
                          Buat Otomatis dari Video Ini
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <hr className="border-[#E5E7EB]" />

            {/* Streamlined Top Cinematic Image Slot (image created in chat & uploaded here) */}
            <div>
              <input
                ref={topSceneInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadTopScene(file);
                  e.target.value = '';
                }}
                className="sr-only"
                aria-label="Unggah gambar sinematik bagian atas"
              />
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#111827]">
                  2. Gambar Bagian Atas
                </h3>
                <span className="text-[11px] text-[#6B7280]">
                  Opsional · menyatu halus di atas video
                </span>
              </div>

              {project.design.topSceneId === 'none' ? (
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8F9FB] px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111827]">
                      Belum ada gambar atas
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">
                      Unggah gambar sinematik yang sudah dibuat untuk dipasang di atas judul.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => topSceneInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-[#1F2937] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Unggah Gambar
                  </button>
                </div>
              ) : (
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FB] p-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#1F2937] border border-black/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          project.design.topSceneId === 'custom' && customTopSceneUrl
                            ? customTopSceneUrl
                            : (
                                TOP_SCENE_PRESETS.find((s) => s.id === project.design.topSceneId) ??
                                TOP_SCENE_PRESETS[0]
                              ).imagePath
                        }
                        alt="Pratinjau gambar bagian atas"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111827] truncate">
                        {project.design.topSceneId === 'custom'
                          ? 'Gambar unggahan Anda'
                          : 'Gambar contoh bawaan'}
                      </p>
                      <p className="text-[11px] text-[#6B7280] truncate">
                        Atur tinggi &amp; transisi di tab Tampilan
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => topSceneInputRef.current?.click()}
                      className="px-2.5 py-1.5 text-xs font-semibold text-[#0F5132] bg-white border border-[#E2E5EB] rounded-lg hover:border-[#0F5132] cursor-pointer whitespace-nowrap"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={onClearTopScene}
                      aria-label="Hapus gambar bagian atas"
                      className="p-1.5 text-[#6B7280] hover:text-red-600 hover:bg-white rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

            </div>

            <hr className="border-[#E5E7EB]" />

            {/* 3. Prominent Duration Setting */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="duration-slider-top" className="text-sm font-semibold text-[#111827]">
                  3. Durasi Video
                </label>
                <div className="flex items-center gap-2.5">
                  {mediaSource.kind === 'video' && mediaSource.durationSec && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          durationSec: Math.min(
                            60,
                            Math.max(6, Math.round(mediaSource.durationSec || 12))
                          ),
                        }))
                      }
                      className="text-xs font-medium text-[#0F5132] hover:underline cursor-pointer"
                    >
                      Ikuti klip ({Math.round(mediaSource.durationSec)}d)
                    </button>
                  )}
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#111827]">
                    {project.durationSec} detik
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DURATIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      onUpdateProject((prev) => ({ ...prev, durationSec: sec }))
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums font-medium border cursor-pointer transition-colors ${
                      project.durationSec === sec
                        ? 'bg-[#0F5132] text-white border-[#0F5132]'
                        : 'bg-white text-[#374151] border-[#E2E5EB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    {sec}d
                  </button>
                ))}
              </div>
              <input
                id="duration-slider-top"
                type="range"
                min={6}
                max={60}
                step={1}
                value={project.durationSec}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    durationSec: Number(e.target.value),
                  }))
                }
                className="studio-slider"
              />
            </div>

            <hr className="border-[#E5E7EB]" />

            {/* 4. Viral Topic Finder & Narration Generator */}
            <form onSubmit={handleScriptSubmit} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#111827]">
                  4. Ide Topik Viral &amp; Buat Narasi
                </h3>
                <button
                  type="button"
                  onClick={() => onChangeTab('naskah')}
                  className="text-xs font-medium text-[#0F5132] hover:underline cursor-pointer"
                >
                  Edit manual
                </button>
              </div>
              <p className="text-xs text-[#4B5563]">
                Cari ide yang mudah viral di niche Islami atau tempel ide Anda sendiri di kolom bawah.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ai-topic-input" className="sr-only">
                    Ide topik kisah atau hadits
                  </label>
                  <input
                    id="ai-topic-input"
                    type="text"
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value);
                      if (topicError) setTopicError(null);
                    }}
                    placeholder="Tempel ide Anda atau kata kunci (misal: rezeki, sabar)"
                    className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/15"
                  />
                </div>
                <div>
                  <label htmlFor="ai-category-select" className="sr-only">
                    Kategori konten
                  </label>
                  <select
                    id="ai-category-select"
                    value={project.category}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        category: e.target.value as ContentCategory,
                      }))
                    }
                    className="w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-2 text-sm text-[#111827] focus:border-[#0F5132] focus:outline-none"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {topicError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {topicError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isSuggestingTopics || isGeneratingScript}
                  onClick={() => onSuggestTopics(project.category, topic)}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#0F5132] bg-white text-[#0F5132] text-sm font-semibold hover:bg-[#0F5132]/5 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSuggestingTopics ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Mencari ide viral...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      Cari Ide Viral
                    </>
                  )}
                </button>
                <button
                  type="submit"
                  disabled={isGeneratingScript || isSuggestingTopics}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isGeneratingScript ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Menyusun narasi...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Buat Narasi
                    </>
                  )}
                </button>
              </div>

              {/* Grounded Viral Topic Suggestions */}
              {topicIdeas.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[#374151]">
                    Pilih salah satu topik untuk langsung dibuatkan narasi:
                  </p>
                  <div className="divide-y divide-[#E5E7EB] rounded-xl border border-[#E2E5EB] bg-[#F8F9FB] overflow-hidden">
                    {topicIdeas.map((idea, idx) => (
                      <button
                        key={`${idea.title}-${idx}`}
                        type="button"
                        disabled={isGeneratingScript}
                        onClick={() => {
                          setTopic(idea.title);
                          setTopicError(null);
                          onPickTopicIdea(idea);
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-white transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111827] leading-snug">
                            {idea.title}
                          </span>
                          <span className="text-[11px] font-medium text-[#0F5132] shrink-0">
                            Pilih
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#4B5563] leading-relaxed">
                          {idea.hook}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">
                          Potensi: {idea.whyViral}
                        </p>
                      </button>
                    ))}
                  </div>

                  {topicSources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B7280] pt-0.5">
                      <span>Referensi tren:</span>
                      {topicSources.map((src, idx) => (
                        <a
                          key={`${src.url}-${idx}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#0F5132] hover:underline max-w-[200px] truncate"
                        >
                          <span className="truncate">{src.title || src.url}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </form>
          </div>
        )}

        {/* TAB 2: NASKAH (Full 5-Layer Script Editor) */}
        {activeTab === 'naskah' && (
          <div className="space-y-4">

            {/* Banner Title Lines */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111827]">
                  Judul Utama (Banner Atas)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      content: {
                        ...prev.content,
                        titleLine1: prev.content.titleLine1.includes('ﷺ')
                          ? prev.content.titleLine1
                          : `${prev.content.titleLine1.trim()} ﷺ`,
                      },
                    }))
                  }
                  className="text-xs font-medium text-[#0F5132] hover:underline cursor-pointer"
                >
                  + Sisipkan ﷺ
                </button>
              </div>
              <input
                type="text"
                aria-label="Judul baris 1"
                value={project.content.titleLine1}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    content: { ...prev.content, titleLine1: e.target.value },
                  }))
                }
                placeholder="Baris 1: DOA RASULULLAH ﷺ"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm font-semibold text-[#111827] focus:border-[#0F5132] focus:outline-none"
              />
              <input
                type="text"
                aria-label="Judul baris 2"
                value={project.content.titleLine2}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    content: { ...prev.content, titleLine2: e.target.value },
                  }))
                }
                placeholder="Baris 2: YANG DISIMPAN UNTUK UMAT"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm font-semibold text-[#111827] focus:border-[#0F5132] focus:outline-none"
              />
            </div>

            {/* Opening Card */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="opening-card" className="text-xs font-semibold text-[#111827]">
                  Kartu 1 · Kisah Pembuka
                </label>
                <span className="text-[11px] font-mono tabular-nums text-[#6B7280]">
                  {project.content.openingCard.trim().split(/\s+/).filter(Boolean).length} kata
                </span>
              </div>
              <textarea
                id="opening-card"
                rows={4}
                value={project.content.openingCard}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    content: { ...prev.content, openingCard: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] focus:border-[#0F5132] focus:outline-none resize-y"
              />
            </div>

            {/* Bridge Text */}
            <div>
              <label htmlFor="bridge-text" className="block text-xs font-semibold text-[#111827] mb-1">
                Kalimat Jembatan (Di Atas Video)
              </label>
              <textarea
                id="bridge-text"
                rows={2}
                value={project.content.bridgeText}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    content: { ...prev.content, bridgeText: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F5132] focus:outline-none resize-y"
              />
            </div>

            {/* Quote Card + Source */}
            <div className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="quote-card" className="text-xs font-semibold text-[#111827]">
                    Kartu 2 · Kutipan / Sabda / Ayat
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-[#6B7280]">
                    {project.content.quoteCard.trim().split(/\s+/).filter(Boolean).length} kata
                  </span>
                </div>
                <textarea
                  id="quote-card"
                  rows={3}
                  value={project.content.quoteCard}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      content: { ...prev.content, quoteCard: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] focus:border-[#0F5132] focus:outline-none resize-y"
                />
              </div>
              <div>
                <label htmlFor="quote-source" className="block text-xs font-medium text-[#4B5563] mb-1">
                  Sumber Rujukan
                </label>
                <input
                  id="quote-source"
                  type="text"
                  value={project.content.quoteSource}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      content: { ...prev.content, quoteSource: e.target.value },
                    }))
                  }
                  placeholder="(HR. Bukhari no 6305 & Muslim no 199)"
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F5132] focus:outline-none"
                />
              </div>
            </div>

            {/* Closing Card */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="closing-card" className="text-xs font-semibold text-[#111827]">
                  Kartu 3 · Hikmah Penutup
                </label>
                <span className="text-[11px] font-mono tabular-nums text-[#6B7280]">
                  {project.content.closingCard.trim().split(/\s+/).filter(Boolean).length} kata
                </span>
              </div>
              <textarea
                id="closing-card"
                rows={3}
                value={project.content.closingCard}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    content: { ...prev.content, closingCard: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] focus:border-[#0F5132] focus:outline-none resize-y"
              />
            </div>

            {/* Watermark */}
            <div>
              <label htmlFor="watermark-input" className="block text-xs font-semibold text-[#111827] mb-1">
                Watermark Nama Channel (Otomatis Tersimpan)
              </label>
              <input
                id="watermark-input"
                type="text"
                value={project.content.watermark}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    content: { ...prev.content, watermark: e.target.value },
                  }))
                }
                placeholder="@NamaChannelAnda"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F5132] focus:outline-none"
              />
            </div>

            {/* Optional style note to regenerate directly from Naskah tab */}
            <div className="pt-2 border-t border-[#E5E7EB]">
              <label htmlFor="style-note-input" className="block text-xs font-medium text-[#4B5563] mb-1">
                Catatan gaya AI (opsional)
              </label>
              <input
                id="style-note-input"
                type="text"
                value={styleNote}
                onChange={(e) => setStyleNote(e.target.value)}
                placeholder="Misal: bahasa lebih menyentuh, cocok untuk remaja"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F5132] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* TAB 3: TAMPILAN */}
        {activeTab === 'desain' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Palette className="w-4 h-4 text-[#0F5132]" />
                <h2 className="text-sm font-semibold text-[#111827]">Palet Tema Kartu</h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(STYLE_THEMES) as ThemeId[]).map((themeId) => {
                  const t = STYLE_THEMES[themeId];
                  const active = project.design.themeId === themeId;
                  return (
                    <button
                      key={themeId}
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          design: { ...prev.design, themeId },
                        }))
                      }
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0F5132] bg-[#0F5132]/5'
                          : 'border-[#E2E5EB] hover:border-[#9CA3AF] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-4 w-7 rounded-sm border border-black/15"
                            style={{ backgroundColor: t.swatchPrimary }}
                          />
                          <span
                            className="h-4 w-4 rounded-sm border border-black/15"
                            style={{ backgroundColor: t.swatchSecondary }}
                          />
                        </div>
                        {active && <Check className="w-3.5 h-3.5 text-[#0F5132]" />}
                      </div>
                      <span className="block text-xs font-semibold text-[#111827]">
                        {t.label}
                      </span>
                      <span className="block text-[11px] text-[#6B7280] mt-0.5 line-clamp-2">
                        {t.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <hr className="border-[#E5E7EB]" />

            {/* Animation Mode */}
            <div>
              <h3 className="text-sm font-semibold text-[#111827] mb-1">
                Gaya Kemunculan Teks
              </h3>
              <p className="text-xs text-[#6B7280] mb-2.5">
                Mode <strong>Langsung</strong> paling mirip video contoh — semua teks terbaca sejak detik pertama sehingga meningkatkan rasio tonton ulang.
              </p>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F3F4F6] rounded-lg">
                {(
                  [
                    { id: 'langsung', label: 'Langsung' },
                    { id: 'halus', label: 'Muncul Halus' },
                    { id: 'bertahap', label: 'Bertahap' },
                  ] as Array<{ id: AnimationStyle; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        design: { ...prev.design, animationStyle: mode.id },
                      }))
                    }
                    className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      project.design.animationStyle === mode.id
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <hr className="border-[#E5E7EB]" />

            {/* Layout Sliders */}
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="slider-top" className="font-semibold text-[#374151]">
                    Posisi Vertikal Judul
                  </label>
                  <span className="font-mono tabular-nums text-[#6B7280]">
                    {project.design.topOffsetPercent}%
                  </span>
                </div>
                <input
                  id="slider-top"
                  type="range"
                  min={18}
                  max={40}
                  step={1}
                  value={project.design.topOffsetPercent}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      design: { ...prev.design, topOffsetPercent: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="slider-font" className="font-semibold text-[#374151]">
                    Skala Ukuran Huruf
                  </label>
                  <span className="font-mono tabular-nums text-[#6B7280]">
                    {Math.round(project.design.fontScale * 100)}%
                  </span>
                </div>
                <input
                  id="slider-font"
                  type="range"
                  min={0.85}
                  max={1.12}
                  step={0.01}
                  value={project.design.fontScale}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      design: { ...prev.design, fontScale: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="slider-scrim" className="font-semibold text-[#374151]">
                    Kegelapan Lapisan Video (Scrim)
                  </label>
                  <span className="font-mono tabular-nums text-[#6B7280]">
                    {Math.round(project.design.scrimOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="slider-scrim"
                  type="range"
                  min={0}
                  max={0.68}
                  step={0.02}
                  value={project.design.scrimOpacity}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      design: { ...prev.design, scrimOpacity: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="slider-card-opacity" className="font-semibold text-[#374151]">
                    Kepadatan Kartu Putih
                  </label>
                  <span className="font-mono tabular-nums text-[#6B7280]">
                    {Math.round(project.design.cardOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="slider-card-opacity"
                  type="range"
                  min={0.82}
                  max={1}
                  step={0.01}
                  value={project.design.cardOpacity}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      design: { ...prev.design, cardOpacity: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider"
                />
              </div>

              {project.design.topSceneId !== 'none' && (
                <div className="pt-3 border-t border-[#E5E7EB] space-y-3.5">
                  <p className="text-xs font-semibold text-[#111827]">
                    Batas Foto Atas &amp; Video Latar
                  </p>
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <label htmlFor="slider-top-scene-h" className="font-medium text-[#374151]">
                        Proporsi Foto Atas / Video
                      </label>
                      <span className="font-mono tabular-nums text-[#6B7280]">
                        {project.design.topSceneHeightPercent}% foto · {100 - project.design.topSceneHeightPercent}% video
                      </span>
                    </div>
                    <input
                      id="slider-top-scene-h"
                      type="range"
                      min={24}
                      max={50}
                      step={1}
                      value={project.design.topSceneHeightPercent}
                      onChange={(e) =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          design: {
                            ...prev.design,
                            topSceneHeightPercent: Number(e.target.value),
                          },
                        }))
                      }
                      className="studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <label htmlFor="slider-top-scene-blend" className="font-medium text-[#374151]">
                        Kelembutan Transisi ke Video
                      </label>
                      <span className="font-mono tabular-nums text-[#6B7280]">
                        {project.design.topSceneBlendPercent}%
                      </span>
                    </div>
                    <input
                      id="slider-top-scene-blend"
                      type="range"
                      min={15}
                      max={60}
                      step={1}
                      value={project.design.topSceneBlendPercent}
                      onChange={(e) =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          design: {
                            ...prev.design,
                            topSceneBlendPercent: Number(e.target.value),
                          },
                        }))
                      }
                      className="studio-slider"
                    />
                  </div>
                </div>
              )}
            </div>

            <hr className="border-[#E5E7EB]" />

            {/* Clean Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                { key: 'showParticles', label: 'Partikel cahaya emas' },
                { key: 'kenBurnsMotion', label: 'Gerak kamera halus' },
                { key: 'showQuoteMarks', label: 'Tanda kutip otomatis' },
                { key: 'showProgressBar', label: 'Garis progres bawah' },
                { key: 'showSafeZone', label: 'Panduan area aman (pratinjau)' },
              ].map((item) => {
                const checked = Boolean(
                  project.design[item.key as keyof StoryProject['design']]
                );
                return (
                  <label
                    key={item.key}
                    className="flex items-center gap-2.5 cursor-pointer text-[#374151] select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          design: { ...prev.design, [item.key]: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F5132]"
                    />
                    <span className="text-xs font-medium">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: CAPTION, TAGS & EKSPOR */}
        {activeTab === 'ekspor' && (
          <div className="space-y-5">
            {/* Copyable Social Metadata: Title, Caption, Hashtags, YouTube Studio Tags */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#111827]">
                  Caption, Hashtags &amp; Tags Siap Salin
                </h2>
                <button
                  type="button"
                  onClick={() => handleCopy('all', fullCaption)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] hover:underline cursor-pointer"
                >
                  {copiedKey === 'all' ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Semua (Caption + #)
                    </>
                  )}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="yt-title" className="text-xs font-semibold text-[#374151]">
                    Judul YouTube Shorts
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy('yt', project.content.youtubeTitle)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F5132] hover:underline cursor-pointer"
                  >
                    {copiedKey === 'yt' ? (
                      <>
                        <Check className="w-3 h-3" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Salin
                      </>
                    )}
                  </button>
                </div>
                <input
                  id="yt-title"
                  type="text"
                  value={project.content.youtubeTitle}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      content: { ...prev.content, youtubeTitle: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs text-[#111827] focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="fb-caption" className="text-xs font-semibold text-[#374151]">
                    Caption Reels &amp; Shorts
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy('caption', project.content.caption)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F5132] hover:underline cursor-pointer"
                  >
                    {copiedKey === 'caption' ? (
                      <>
                        <Check className="w-3 h-3" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Salin
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="fb-caption"
                  rows={3}
                  value={project.content.caption}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      content: { ...prev.content, caption: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#0F5132] focus:outline-none resize-y"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="hashtags-input" className="text-xs font-semibold text-[#374151]">
                    Hashtags (#)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy('hashtags', project.content.hashtags.join(' '))}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F5132] hover:underline cursor-pointer"
                  >
                    {copiedKey === 'hashtags' ? (
                      <>
                        <Check className="w-3 h-3" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Salin
                      </>
                    )}
                  </button>
                </div>
                <input
                  id="hashtags-input"
                  type="text"
                  value={project.content.hashtags.join(' ')}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      content: {
                        ...prev.content,
                        hashtags: e.target.value.split(/\s+/).filter(Boolean),
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs text-[#4B5563] focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="yt-tags-input" className="text-xs font-semibold text-[#374151]">
                    Tags YouTube Studio (dipisah koma)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy('tags', tagsCsv)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F5132] hover:underline cursor-pointer"
                  >
                    {copiedKey === 'tags' ? (
                      <>
                        <Check className="w-3 h-3" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Salin
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="yt-tags-input"
                  rows={2}
                  value={project.content.tags.join(', ')}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      content: {
                        ...prev.content,
                        tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                      },
                    }))
                  }
                  placeholder="kisah sahabat nabi, hadits harian, hijrah, hilalfurqan"
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#4B5563] focus:border-[#0F5132] focus:outline-none resize-y"
                />
              </div>
            </div>

            <hr className="border-[#E5E7EB]" />

            {/* Audio Controls */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#0F5132]" />
                <h2 className="text-sm font-semibold text-[#111827]">Audio Latar</h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#F3F4F6] rounded-lg">
                {(
                  [
                    { id: 'ambient', label: 'Melodi' },
                    { id: 'video', label: 'Suara Video' },
                    { id: 'upload', label: 'Unggah MP3' },
                    { id: 'mute', label: 'Senyap' },
                  ] as Array<{ id: AudioMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        audio: { ...prev.audio, mode: mode.id },
                      }))
                    }
                    className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      project.audio.mode === mode.id
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {project.audio.mode === 'ambient' && (
                <div className="flex gap-2">
                  {(
                    [
                      { id: 'syahdu', label: 'Syahdu' },
                      { id: 'senja', label: 'Senja' },
                      { id: 'hening', label: 'Hening' },
                    ] as Array<{ id: AudioSettings['ambientMood']; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          audio: {
                            ...prev.audio,
                            ambientMood: m.id,
                            trackLabel: `Melodi ${m.label} (Bawaan)`,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        project.audio.ambientMood === m.id
                          ? 'border-[#0F5132] bg-[#0F5132]/8 text-[#0F5132]'
                          : 'border-[#E2E5EB] text-[#4B5563] hover:border-[#9CA3AF]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}

              {project.audio.mode === 'upload' && (
                <div>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadAudio(file);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                  {customAudioName ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E5EB] bg-[#F8F9FB] px-3 py-2 text-xs">
                      <span className="truncate font-medium text-[#111827]">
                        {customAudioName}
                      </span>
                      <button
                        type="button"
                        onClick={onClearAudioFile}
                        className="text-red-600 font-semibold hover:underline shrink-0 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="w-full py-2.5 px-3 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8F9FB] text-xs font-semibold text-[#374151] hover:border-[#0F5132] hover:text-[#0F5132] cursor-pointer"
                    >
                      Pilih File Audio (MP3 / WAV / M4A)
                    </button>
                  )}
                </div>
              )}

              {project.audio.mode !== 'mute' && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="volume-slider" className="font-medium text-[#374151]">
                      Volume Audio
                    </label>
                    <span className="font-mono tabular-nums text-[#6B7280]">
                      {Math.round(project.audio.volume * 100)}%
                    </span>
                  </div>
                  <input
                    id="volume-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={project.audio.volume}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        audio: { ...prev.audio, volume: Number(e.target.value) },
                      }))
                    }
                    className="studio-slider"
                  />
                </div>
              )}
            </div>

            <hr className="border-[#E5E7EB]" />

            {/* Duration & Resolution */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#111827]">Durasi Video</span>
                  <span className="text-[11px] font-mono tabular-nums text-[#6B7280]">
                    {project.durationSec} dtk
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DURATIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({ ...prev, durationSec: sec }))
                      }
                      className={`px-2 py-1 rounded-lg text-xs font-mono tabular-nums font-medium border cursor-pointer ${
                        project.durationSec === sec
                          ? 'bg-[#0F5132] text-white border-[#0F5132]'
                          : 'bg-white text-[#374151] border-[#E2E5EB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      {sec}d
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Resolusi Ekspor
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3F4F6] rounded-lg">
                  {(
                    [
                      { id: '720p', label: '720p Cepat' },
                      { id: '1080p', label: '1080p Tajam' },
                    ] as Array<{ id: ExportResolution; label: string }>
                  ).map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => onChangeResolution(res.id)}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold cursor-pointer ${
                        resolution === res.id
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#6B7280] hover:text-[#111827]'
                      }`}
                    >
                      {res.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onSaveDraft}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm font-semibold text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Simpan Draf
              </button>
              <button
                type="button"
                onClick={onStartExport}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Ekspor Video 9:16
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

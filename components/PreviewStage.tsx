'use client';

import {
  Check,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RefObject, useState } from 'react';
import { buildFullCaption, formatTagsCsv, formatTimeMMSS } from '@/lib/render-math';
import { MediaSourceState, StoryProject } from '@/lib/types';

interface PreviewStageProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  project: StoryProject;
  mediaSource: MediaSourceState;
  isPlaying: boolean;
  elapsedSec: number;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (sec: number) => void;
  onToggleMute: () => void;
  onSaveDraft: () => void;
}

export default function PreviewStage({
  canvasRef,
  project,
  mediaSource,
  isPlaying,
  elapsedSec,
  onTogglePlay,
  onRestart,
  onSeek,
  onToggleMute,
  onSaveDraft,
}: PreviewStageProps) {
  const [copiedKey, setCopiedKey] = useState<'caption' | 'tags' | null>(null);

  const handleCopy = async (key: 'caption' | 'tags', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section
      aria-label="Pratinjau video vertikal 9:16"
      className="flex flex-col items-center lg:sticky lg:top-20"
    >
      {/* Recessed studio stage backdrop */}
      <div className="w-full rounded-2xl border border-[#E2E5EB] bg-[#E9ECEF] p-3.5 sm:p-4 flex flex-col items-center">
        {/* Top quiet metadata line (zero pills!) */}
        <div className="w-full flex items-center justify-between text-xs text-[#4B5563] mb-2.5 px-0.5">
          <span className="truncate font-medium text-[#111827]">
            {mediaSource.kind === 'video'
              ? `Latar: ${mediaSource.fileName}`
              : mediaSource.kind === 'image'
              ? `Gambar: ${mediaSource.fileName}`
              : 'Latar: Animasi Bawaan'}
          </span>
          <span className="font-mono tabular-nums whitespace-nowrap shrink-0 ml-2">
            9:16 · {project.durationSec} dtk
          </span>
        </div>

        {/* 9:16 Phone-ratio live canvas */}
        <div className="relative w-full max-w-[290px] sm:max-w-[316px] aspect-[9/16] rounded-[18px] overflow-hidden shadow-[0_18px_42px_-14px_rgba(17,24,39,0.36)] bg-[#111827]">
          <canvas
            ref={canvasRef}
            width={540}
            height={960}
            data-testid="story-canvas"
            data-playing={isPlaying ? 'true' : 'false'}
            className="w-full h-full block"
          />
        </div>

        {/* Playback Controls */}
        <div className="w-full max-w-[316px] mt-3 space-y-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Jeda pratinjau' : 'Putar pratinjau'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#111827] text-white hover:bg-[#1F2937] transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={onRestart}
              aria-label="Ulangi dari awal"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F9FAFB] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="flex-1 flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-mono tabular-nums text-[#4B5563] w-8 text-right shrink-0">
                {formatTimeMMSS(elapsedSec)}
              </span>
              <input
                type="range"
                aria-label="Posisi waktu pratinjau"
                min={0}
                max={project.durationSec}
                step={0.1}
                value={Math.min(elapsedSec, project.durationSec)}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="studio-slider"
              />
              <span className="text-[11px] font-mono tabular-nums text-[#4B5563] w-8 shrink-0">
                {formatTimeMMSS(project.durationSec)}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={project.audio.mode === 'mute' ? 'Aktifkan suara' : 'Bisukan suara'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F9FAFB] transition-colors cursor-pointer"
            >
              {project.audio.mode === 'mute' ? (
                <VolumeX className="w-4 h-4 text-[#9CA3AF]" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Quiet quick-action utility strip below stage */}
      <div className="mt-3 w-full flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <span className="text-[#4B5563] truncate max-w-[260px]">
          {project.content.youtubeTitle}
        </span>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          <button
            type="button"
            onClick={onSaveDraft}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E5EB] bg-white font-medium text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan
          </button>
          <button
            type="button"
            onClick={() =>
              handleCopy(
                'caption',
                buildFullCaption(project.content.caption, project.content.hashtags)
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E5EB] bg-white font-medium text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
          >
            {copiedKey === 'caption' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0F5132]" />
                Caption Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Salin Caption
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('tags', formatTagsCsv(project.content.tags))}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E5EB] bg-white font-medium text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
          >
            {copiedKey === 'tags' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0F5132]" />
                Tags Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Salin Tags
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

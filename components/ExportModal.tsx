'use client';

import { Check, Copy, Download, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { buildFullCaption, formatTagsCsv } from '@/lib/render-math';
import { ExportResult } from '@/lib/video-exporter';
import { StoryProject } from '@/lib/types';

interface ExportModalProps {
  open: boolean;
  isExporting: boolean;
  progress: number;
  error: string | null;
  result: ExportResult | null;
  project: StoryProject;
  onCancel: () => void;
  onClose: () => void;
}

export default function ExportModal({
  open,
  isExporting,
  progress,
  error,
  result,
  project,
  onCancel,
  onClose,
}: ExportModalProps) {
  const [copied, setCopied] = useState<'caption' | 'title' | 'tags' | null>(null);
  const [videoLoadError, setVideoLoadError] = useState(false);

  if (!open) return null;

  const copyText = async (type: 'caption' | 'title' | 'tags', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ekspor Video Reels"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-[#E2E5EB] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E5EB]">
          <h2 className="text-base font-semibold text-[#111827]">
            {isExporting
              ? 'Sedang Memproses Video 9:16'
              : result
              ? 'Video Siap Diunduh'
              : 'Status Ekspor Video'}
          </h2>
          {!isExporting && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela ekspor"
              className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6 space-y-5">
          {isExporting && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-[#374151]">
                <Loader2 className="w-5 h-5 animate-spin text-[#0F5132] shrink-0" />
                <span>
                  Menggabungkan video latar asli, kartu teks, dan audio. Mohon biarkan tab ini tetap terbuka.
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono tabular-nums text-[#4B5563]">
                  <span>Progres ekspor</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
                  <div
                    className="h-full bg-[#0F5132] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="w-full py-2.5 rounded-lg border border-[#D1D5DB] text-sm font-semibold text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
              >
                Batalkan Ekspor
              </button>
            </div>
          )}

          {!isExporting && error && (
            <div className="space-y-4">
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">
                {error}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-lg bg-[#111827] text-white text-sm font-semibold cursor-pointer"
              >
                Kembali ke Editor
              </button>
            </div>
          )}

          {!isExporting && result && (
            <div className="space-y-5">
              <div className="flex flex-col items-center justify-center bg-[#111827] rounded-xl p-3 gap-2">
                <video
                  key={result.url}
                  src={result.url}
                  controls
                  playsInline
                  loop
                  preload="auto"
                  onLoadedData={() => setVideoLoadError(false)}
                  onError={() => setVideoLoadError(true)}
                  className="h-[280px] w-[158px] rounded-lg object-contain bg-black"
                />
                {videoLoadError && (
                  <p className="text-xs text-amber-200 text-center px-3">
                    Pratinjau di browser ini gagal memuat codec video, namun file tetap bisa diunduh dan diputar di HP / galeri.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-[#4B5563]">
                <span className="font-mono truncate max-w-[260px]">{result.fileName}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {(result.blob.size / (1024 * 1024)).toFixed(2)} MB · {result.extension.toUpperCase()}
                </span>
              </div>

              <a
                href={result.url}
                download={result.fileName}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] transition-colors"
              >
                <Download className="w-4 h-4" />
                Unduh Video ({result.extension.toUpperCase()})
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => copyText('title', project.content.youtubeTitle)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#D1D5DB] text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB] cursor-pointer whitespace-nowrap"
                >
                  {copied === 'title' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0F5132]" /> Judul Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Judul YT
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      'caption',
                      buildFullCaption(project.content.caption, project.content.hashtags)
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#D1D5DB] text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB] cursor-pointer whitespace-nowrap"
                >
                  {copied === 'caption' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0F5132]" /> Caption Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Caption
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => copyText('tags', formatTagsCsv(project.content.tags))}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#D1D5DB] text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB] cursor-pointer whitespace-nowrap"
                >
                  {copied === 'tags' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0F5132]" /> Tags Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Tags YT
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

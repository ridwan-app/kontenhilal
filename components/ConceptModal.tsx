'use client';

import { X } from 'lucide-react';

interface ConceptModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ConceptModal({ open, onClose }: ConceptModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Konsep Cerdas Otomatisasi Konten"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white border border-[#E2E5EB] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E5EB]">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Konsep Cerdas Pembuatan Konten
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Mengapa alur ini hemat waktu untuk akun FB Reels & YouTube Shorts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan konsep"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm text-[#374151]">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-[#111827]">
                01. Anda Cukup Unggah Video Latar
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                Sistem otomatis memotong video (landscape maupun portrait) menjadi 9:16 dan menyesuaikan durasi sesuai kebutuhan Reels atau Shorts.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#111827]">
                02. Gambar Sinematik Atas Dibuat Sesuai Kisah
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                Saat Anda butuh gambar realistis bagian atas sesuai cerita, tinggal minta di chat lalu unggah hasilnya ke slot Gambar Bagian Atas agar menyatu halus di atas video.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#111827]">
                03. Cari Ide Viral &amp; Susun Narasi Otomatis
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                Tekan <strong>Cari Ide Viral</strong> untuk melihat topik potensial di niche Islami atau tempel ide Anda sendiri. Sekali klik, seluruh 5 lapisan teks, judul YT Shorts, caption, hashtags, dan tags SEO langsung siap pakai untuk <strong>@hilalfurqan</strong>.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#111827]">
                04. Salin Metadata &amp; Ekspor Langsung 9:16
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                Video 9:16 dirender lengkap dengan latar, gambar atas, kartu teks tajam, dan audio langsung dari browser tanpa perlu aplikasi edit tambahan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-lg bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25] cursor-pointer"
          >
            Mulai Buat Konten
          </button>
        </div>
      </div>
    </div>
  );
}

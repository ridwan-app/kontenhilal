'use client';

import { X } from 'lucide-react';

interface ReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ReferenceModal({ open, onClose }: ReferenceModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Contoh Video Referensi"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-[#E2E5EB] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E5EB]">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">Contoh Video Referensi</h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Struktur visual yang menjadi acuan desain NaskahReels Studio
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup contoh referensi"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          <div className="flex justify-center bg-[#111827] rounded-xl p-3">
            <video
              src="/assets/aistudio/VID-20261219-WA0002_6abdf513.mp4"
              controls
              playsInline
              className="w-full max-w-[230px] aspect-[9/16] rounded-lg"
            />
          </div>

          <div className="space-y-4 text-sm text-[#374151]">
            <h3 className="font-semibold text-[#111827]">Anatomi Format yang Terbukti Menarik</h3>
            <ol className="space-y-2.5 list-decimal list-inside text-xs leading-relaxed">
              <li>
                <span className="font-semibold text-[#111827]">Ruang atas terbuka</span> — wajah suasana atau cahaya video latar tetap terlihat di 25–30% bagian atas.
              </li>
              <li>
                <span className="font-semibold text-[#111827]">Banner judul kuning emas</span> — huruf kapital tebal ringkas disertai kaligrafi ﷺ agar langsung menghentikan scroll.
              </li>
              <li>
                <span className="font-semibold text-[#111827]">Tiga kartu putih kontras</span> — alur cerita singkat: Pembuka → Kutipan/Hadits + Sumber → Hikmah Penutup.
              </li>
              <li>
                <span className="font-semibold text-[#111827]">Teks jembatan mengambang</span> — jeda visual putih berbayang di atas video antara Kartu 1 dan Kartu 2.
              </li>
              <li>
                <span className="font-semibold text-[#111827]">Watermark bawah halus</span> — identitas channel konsisten di bagian bawah layar.
              </li>
            </ol>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-lg bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25] cursor-pointer"
            >
              Kembali ke Studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

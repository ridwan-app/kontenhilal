'use client';

import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  draftCount: number;
  onOpenDrafts: () => void;
  onOpenReference: () => void;
  onOpenConcept: () => void;
  onStartExport: () => void;
  isExporting: boolean;
}

export default function Header({
  draftCount,
  onOpenDrafts,
  onOpenReference,
  onOpenConcept,
  onStartExport,
  isExporting,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur border-b border-[#E2E5EB]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#studio"
          className="font-display text-xl font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
        >
          NaskahReels
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]"
        >
          <a
            href="#studio"
            className="text-[#111827] underline decoration-[#0F5132] decoration-2 underline-offset-8 whitespace-nowrap shrink-0"
          >
            Studio
          </a>
          <button
            type="button"
            onClick={onOpenDrafts}
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Draf{draftCount > 0 ? ` (${draftCount})` : ''}
          </button>
          <button
            type="button"
            onClick={onOpenReference}
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Contoh Referensi
          </button>
          <button
            type="button"
            onClick={onOpenConcept}
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Konsep Cerdas
          </button>
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onStartExport}
            disabled={isExporting}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
          >
            {isExporting ? 'Merekam...' : 'Ekspor Video'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Lightweight mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-[#E2E5EB] bg-white px-4 py-3 flex flex-col gap-1"
        >
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenDrafts();
            }}
            className="w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
          >
            Draf Tersimpan{draftCount > 0 ? ` (${draftCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenReference();
            }}
            className="w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
          >
            Contoh Referensi
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenConcept();
            }}
            className="w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
          >
            Konsep Cerdas
          </button>
        </nav>
      )}
    </header>
  );
}

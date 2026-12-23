'use client';

import { FolderOpen, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { SavedDraft } from '@/lib/types';

interface DraftsModalProps {
  open: boolean;
  drafts: SavedDraft[];
  onClose: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
}

export default function DraftsModal({
  open,
  drafts,
  onClose,
  onLoadDraft,
  onDeleteDraft,
}: DraftsModalProps) {
  const [query, setQuery] = useState('');

  if (!open) return null;

  const filtered = drafts.filter((d) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const text = `${d.project.name} ${d.project.content.titleLine1} ${d.project.content.titleLine2} ${d.project.content.quoteSource}`.toLowerCase();
    return text.includes(q);
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Draf Tersimpan"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-white border border-[#E2E5EB] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E5EB]">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">Draf Tersimpan</h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Tersimpan otomatis di perangkat ini · {drafts.length} naskah
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar draf"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[#E2E5EB] bg-[#F8F9FB]">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, kisah, atau sumber hadits..."
            className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#0F5132] focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <FolderOpen className="w-8 h-8 mx-auto text-[#9CA3AF]" />
              <p className="text-sm font-semibold text-[#111827]">
                {drafts.length === 0 ? 'Belum ada draf tersimpan' : 'Draf tidak ditemukan'}
              </p>
              <p className="text-xs text-[#6B7280]">
                {drafts.length === 0
                  ? 'Klik tombol "Simpan Draf" untuk menyimpan naskah agar bisa diedit ulang kapan saja.'
                  : 'Coba kata kunci pencarian lain.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {filtered.map((draft) => {
                const dateStr = new Date(draft.savedAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                return (
                  <div
                    key={draft.id}
                    className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111827] truncate">
                        {draft.project.content.titleLine1} {draft.project.content.titleLine2}
                      </p>
                      <p className="mt-1 text-xs text-[#4B5563] line-clamp-2">
                        {draft.project.content.openingCard}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#6B7280]">
                        {draft.project.content.quoteSource || 'Tanpa sumber'} · {dateStr} · {draft.project.durationSec} dtk
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadDraft(draft)}
                        className="px-3 py-1.5 rounded-lg bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25] cursor-pointer"
                      >
                        Buka
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(draft.id)}
                        aria-label={`Hapus draf ${draft.project.content.titleLine1}`}
                        className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { DEFAULT_DESIGN, DEFAULT_WATERMARK } from './presets';
import { SavedDraft, StoryProject } from './types';

const DRAFTS_KEY = 'naskahreels_drafts_v1';
const WATERMARK_KEY = 'naskahreels_watermark_v1';
const ACTIVE_PROJECT_KEY = 'naskahreels_active_project_v3';

function normalizeProject(p: StoryProject): StoryProject {
  const wm =
    !p.content.watermark || p.content.watermark === '@HikmahReels'
      ? DEFAULT_WATERMARK
      : p.content.watermark;
  return {
    ...p,
    content: {
      ...p.content,
      watermark: wm,
      tags: Array.isArray(p.content.tags) ? p.content.tags : [],
    },
    design: {
      ...DEFAULT_DESIGN,
      ...p.design,
    },
  };
}

export function loadSavedDrafts(): SavedDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((d: SavedDraft) => ({
      ...d,
      project: normalizeProject(d.project),
    }));
  } catch {
    return [];
  }
}

export function saveDrafts(drafts: SavedDraft[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadDefaultWatermark(): string {
  if (typeof window === 'undefined') return DEFAULT_WATERMARK;
  try {
    const saved = window.localStorage.getItem(WATERMARK_KEY);
    if (!saved || saved === '@HikmahReels') return DEFAULT_WATERMARK;
    return saved;
  } catch {
    return DEFAULT_WATERMARK;
  }
}

export function saveDefaultWatermark(watermark: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WATERMARK_KEY, watermark.trim());
  } catch {
    // ignore
  }
}

export function loadActiveProject(): StoryProject | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_PROJECT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoryProject;
    if (!parsed || !parsed.content || !parsed.design) return null;
    return normalizeProject(parsed);
  } catch {
    return null;
  }
}

export function saveActiveProject(project: StoryProject) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_PROJECT_KEY, JSON.stringify(project));
  } catch {
    // ignore
  }
}

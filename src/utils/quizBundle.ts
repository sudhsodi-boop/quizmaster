import { Quiz } from '../types/quiz';

export const QUIZ_BUNDLE_FORMAT = 'quizmaster-bundle-v1';
export const MAX_BUNDLE_BYTES = 64 * 1024 * 1024; // 64 MB

export interface QuizBundle {
  format: typeof QUIZ_BUNDLE_FORMAT;
  exportedAt: string;
  quiz: Quiz;
  /** Original URL -> data URL, kept for reference / de-duplication. */
  media: Record<string, string>;
}

function readBlobAsDataUrl(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function toDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await readBlobAsDataUrl(blob);
  } catch {
    return null;
  }
}

/**
 * Produce a single self-contained .json file where every image/audio asset is
 * embedded as a data URL. Files that cannot be fetched (CORS, offline, 404) are
 * reported back so the caller can warn the user instead of silently losing them.
 */
export async function bundleQuizMedia(
  quiz: Quiz
): Promise<{ bundle: QuizBundle; skipped: string[]; bytes: number; tooLarge: boolean }> {
  const clone: Quiz = JSON.parse(JSON.stringify(quiz));
  const media: Record<string, string> = {};
  const skipped: string[] = [];

  const urls = new Set<string>();
  if (clone.coverImage) urls.add(clone.coverImage);
  if (clone.backgroundMusicUrl) urls.add(clone.backgroundMusicUrl);
  clone.questions.forEach((q) => {
    if (q.imageUrl) urls.add(q.imageUrl);
    if (q.audioUrl) urls.add(q.audioUrl);
    q.options?.forEach((o) => {
      if (o.imageUrl) urls.add(o.imageUrl);
    });
  });

  for (const url of urls) {
    if (url.startsWith('data:')) {
      media[url] = url;
      continue;
    }
    const dataUrl = await toDataUrl(url);
    if (!dataUrl) {
      skipped.push(url);
      continue;
    }
    media[url] = dataUrl;
  }

  const replace = (value?: string): string | undefined => {
    if (!value) return value;
    return media[value] || value;
  };

  clone.coverImage = replace(clone.coverImage) || '';
  clone.backgroundMusicUrl = replace(clone.backgroundMusicUrl);
  clone.questions = clone.questions.map((q) => ({
    ...q,
    imageUrl: replace(q.imageUrl),
    audioUrl: replace(q.audioUrl),
    options: (q.options || []).map((o) => ({ ...o, imageUrl: replace(o.imageUrl) })),
  }));

  const bundle: QuizBundle = {
    format: QUIZ_BUNDLE_FORMAT,
    exportedAt: new Date().toISOString(),
    quiz: clone,
    media,
  };

  const bytes = new Blob([JSON.stringify(bundle)]).size;
  return { bundle, skipped, bytes, tooLarge: bytes > MAX_BUNDLE_BYTES };
}

/** Accept either a plain quiz .json or a bundled quiz .json. */
export function unbundleQuiz(raw: unknown): Quiz | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.format === QUIZ_BUNDLE_FORMAT && obj.quiz && typeof obj.quiz === 'object') {
    return obj.quiz as Quiz;
  }
  if (Array.isArray(obj.questions)) return raw as Quiz;
  return null;
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function slugify(value: string): string {
  return (value || 'quiz')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'quiz';
}

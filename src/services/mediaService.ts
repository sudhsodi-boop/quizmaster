import { Quiz } from '../types/quiz';

export interface MediaUploadResult {
  url?: string;
  error?: string;
  offline?: boolean;
}

export async function uploadDataUrl(dataUrl: string): Promise<MediaUploadResult> {
  try {
    const res = await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { error: body?.error || `Upload failed (${res.status}).` };
    return { url: body.url as string };
  } catch {
    return { error: 'Server unreachable.', offline: true };
  }
}

export function isPrivateMedia(url?: string): boolean {
  return !!url && url.startsWith('/api/media/');
}

export interface QuizMediaMigration {
  quiz: Quiz;
  uploaded: number;
  skipped: string[];
  error?: string;
}

/**
 * Upload every inline data-URL asset in a quiz to private server storage and
 * rewrite the quiz to use signed URLs.
 */
export async function uploadQuizMedia(quiz: Quiz): Promise<QuizMediaMigration> {
  const clone: Quiz = JSON.parse(JSON.stringify(quiz));
  const map = new Map<string, string>();
  const skipped: string[] = [];
  let uploaded = 0;
  let firstError: string | undefined;

  const collect: string[] = [];
  if (clone.coverImage?.startsWith('data:')) collect.push(clone.coverImage);
  if (clone.backgroundMusicUrl?.startsWith('data:')) collect.push(clone.backgroundMusicUrl);
  clone.questions.forEach((q) => {
    if (q.imageUrl?.startsWith('data:')) collect.push(q.imageUrl);
    if (q.audioUrl?.startsWith('data:')) collect.push(q.audioUrl);
    q.options?.forEach((o) => {
      if (o.imageUrl?.startsWith('data:')) collect.push(o.imageUrl);
    });
  });

  for (const dataUrl of Array.from(new Set(collect))) {
    const result = await uploadDataUrl(dataUrl);
    if (result.url) {
      map.set(dataUrl, result.url);
      uploaded += 1;
    } else {
      if (!firstError) firstError = result.error;
      skipped.push(result.error || 'Unknown error');
    }
  }

  const replace = (value?: string): string | undefined => {
    if (!value) return value;
    return map.get(value) || value;
  };

  clone.coverImage = replace(clone.coverImage) || '';
  clone.backgroundMusicUrl = replace(clone.backgroundMusicUrl);
  clone.questions = clone.questions.map((q) => ({
    ...q,
    imageUrl: replace(q.imageUrl),
    audioUrl: replace(q.audioUrl),
    options: (q.options || []).map((o) => ({ ...o, imageUrl: replace(o.imageUrl) })),
  }));

  return { quiz: clone, uploaded, skipped, error: firstError };
}

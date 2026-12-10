import { Quiz } from '../types/quiz';

const DRAFT_STORAGE_KEY = 'qm_recovery_drafts_v1';

export interface RecoveryDraft {
  id: string;
  title: string;
  questionCount: number;
  savedAt: string;
  version?: number;
  quiz: Quiz;
}

export interface ServerDraftSummary {
  id: string;
  title: string;
  questionCount: number;
  savedAt: string;
  version: number;
}

export type DraftPushResult =
  | { ok: true; draft: ServerDraftSummary }
  | { ok: false; conflict: ServerDraftSummary; quiz?: Quiz }
  | { ok: false; error: string };

/** Push the quiz to the server-side draft store (best effort). */
export async function pushDraftToServer(quiz: Quiz, version: number | null): Promise<DraftPushResult> {
  try {
    const res = await fetch(`/api/drafts/${encodeURIComponent(quiz.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quiz, version: version ?? undefined }),
    });
    if (res.status === 409) {
      const body = await res.json().catch(() => ({}));
      const d = body?.draft;
      return {
        ok: false,
        conflict: d
          ? { id: d.id, title: d.title, questionCount: d.questionCount, savedAt: d.savedAt, version: d.version }
          : { id: quiz.id, title: quiz.title, questionCount: quiz.questions.length, savedAt: new Date().toISOString(), version: -1 },
        quiz: d?.quiz,
      };
    }
    if (!res.ok) return { ok: false, error: `Server returned ${res.status}` };
    const body = await res.json();
    return { ok: true, draft: body.draft as ServerDraftSummary };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function fetchServerDrafts(): Promise<ServerDraftSummary[]> {
  try {
    const res = await fetch('/api/drafts');
    if (!res.ok) return [];
    const body = await res.json();
    return Array.isArray(body?.drafts) ? body.drafts : [];
  } catch {
    return [];
  }
}

export async function fetchServerDraft(id: string): Promise<RecoveryDraft | null> {
  try {
    const res = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const body = await res.json();
    return (body?.draft as RecoveryDraft) || null;
  } catch {
    return null;
  }
}

export async function deleteServerDraft(id: string): Promise<void> {
  try {
    await fetch(`/api/drafts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // Ignore network errors
  }
}

export function listRecoveryDrafts(): RecoveryDraft[] {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecoveryDraft(quiz: Quiz): void {
  try {
    const drafts = listRecoveryDrafts().filter((d) => d.id !== quiz.id);
    const entry: RecoveryDraft = {
      id: quiz.id,
      title: quiz.title || 'Untitled Quiz',
      questionCount: quiz.questions?.length || 0,
      savedAt: new Date().toISOString(),
      quiz,
    };
    const next = [entry, ...drafts].slice(0, 15);
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function removeRecoveryDraft(quizId: string): void {
  try {
    const drafts = listRecoveryDrafts().filter((d) => d.id !== quizId);
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore
  }
}

export function clearAllRecoveryDrafts(): void {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/** Replace the whole local draft list (used by backup restore). */
export function replaceRecoveryDrafts(drafts: RecoveryDraft[]): void {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore
  }
}

export function resizeImageFile(file: File, maxLongEdge = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const w = img.width;
        const h = img.height;
        if (Math.max(w, h) <= maxLongEdge) {
          resolve(dataUrl);
          return;
        }
        const scale = maxLongEdge / Math.max(w, h);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.85));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function readAudioFile(file: File, maxBytes = 10 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error('Audio file must be 10 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read audio file.'));
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

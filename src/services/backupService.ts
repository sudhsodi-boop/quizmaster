import { storageService } from './storage';
import { listLocalReports, replaceLocalReports, StoredReport } from './reportStore';
import { listRecoveryDrafts, replaceRecoveryDrafts, RecoveryDraft } from '../utils/recoveryDrafts';
import { createZip, readZip, downloadBlob } from '../utils/zip';
import { Quiz } from '../types/quiz';

export const BACKUP_FORMAT = 'quizmaster-backup-v1';

export interface BackupCounts {
  quizzes: number;
  questions: number;
  reports: number;
  drafts: number;
}

function encodeJson(value: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(value, null, 2));
}

export async function createBackupFile(): Promise<{
  blob: Blob;
  filename: string;
  counts: BackupCounts;
}> {
  const quizzes = storageService.getQuizzes();
  const reports = listLocalReports();
  const drafts = listRecoveryDrafts();
  const counts: BackupCounts = {
    quizzes: quizzes.length,
    questions: quizzes.reduce((sum, q) => sum + (q.questions?.length || 0), 0),
    reports: reports.length,
    drafts: drafts.length,
  };
  const meta = {
    format: BACKUP_FORMAT,
    createdAt: new Date().toISOString(),
    app: 'QuizMaster',
    counts,
  };

  const blob = createZip([
    { name: 'meta.json', data: encodeJson(meta) },
    { name: 'quizzes.json', data: encodeJson(quizzes) },
    { name: 'reports.json', data: encodeJson(reports) },
    { name: 'drafts.json', data: encodeJson(drafts) },
  ]);

  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return { blob, filename: `quizmaster-backup-${stamp}.zip`, counts };
}

export async function downloadBackup(): Promise<BackupCounts> {
  const { blob, filename, counts } = await createBackupFile();
  downloadBlob(filename, blob);
  return counts;
}

export interface RestoreResult {
  counts: BackupCounts;
  createdAt?: string;
}

export async function restoreBackupFile(file: File): Promise<RestoreResult> {
  const entries = await readZip(file);
  const decoder = new TextDecoder();
  const readJson = <T,>(name: string): T | null => {
    const entry = entries[name];
    if (!entry) return null;
    try {
      return JSON.parse(decoder.decode(entry)) as T;
    } catch {
      return null;
    }
  };

  const meta = readJson<{ format?: string; createdAt?: string }>('meta.json');
  if (!meta || meta.format !== BACKUP_FORMAT) {
    throw new Error('This file is not a QuizMaster backup archive.');
  }

  const quizzes = readJson<Quiz[]>('quizzes.json');
  if (!Array.isArray(quizzes)) {
    throw new Error('The backup archive has no quizzes.json.');
  }

  const reports = readJson<StoredReport[]>('reports.json') || [];
  const drafts = readJson<RecoveryDraft[]>('drafts.json') || [];

  storageService.replaceAllQuizzes(quizzes);
  replaceLocalReports(Array.isArray(reports) ? reports : []);
  replaceRecoveryDrafts(Array.isArray(drafts) ? drafts : []);

  return {
    createdAt: meta.createdAt,
    counts: {
      quizzes: quizzes.length,
      questions: quizzes.reduce((sum, q) => sum + (q.questions?.length || 0), 0),
      reports: Array.isArray(reports) ? reports.length : 0,
      drafts: Array.isArray(drafts) ? drafts.length : 0,
    },
  };
}

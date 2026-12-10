import { SessionReport } from '../types/game';

const LOCAL_KEY = 'qm_reports_v1';

export interface StoredReport extends SessionReport {
  id: string;
  createdAt: number;
}

function localId(report: SessionReport): string {
  return `rep_${report.pin}_${new Date(report.completedAt).getTime() || Date.now()}`;
}

export function listLocalReports(): StoredReport[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(reports: StoredReport[]): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(reports.slice(0, 100)));
  } catch {
    // Ignore quota errors
  }
}

export function saveLocalReport(report: SessionReport): StoredReport {
  const stored: StoredReport = {
    ...report,
    id: localId(report),
    createdAt: new Date(report.completedAt).getTime() || Date.now(),
  };
  const next = [stored, ...listLocalReports().filter((r) => r.id !== stored.id)];
  writeLocal(next);
  return stored;
}

/** Persist a report locally (always) and to the server (best effort). */
export async function saveReport(report: SessionReport): Promise<StoredReport> {
  const stored = saveLocalReport(report);
  try {
    await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stored),
    });
  } catch {
    // Offline: the local copy is enough
  }
  return stored;
}

/** Merge server reports with local ones, de-duplicated by id. */
export async function fetchReports(): Promise<StoredReport[]> {
  let server: StoredReport[] = [];
  try {
    const res = await fetch('/api/reports');
    if (res.ok) {
      const body = await res.json();
      if (Array.isArray(body?.reports)) server = body.reports;
    }
  } catch {
    // Ignore network errors
  }
  const map = new Map<string, StoredReport>();
  [...server, ...listLocalReports()].forEach((r) => {
    if (r && r.id && !map.has(r.id)) map.set(r.id, r);
  });
  return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function deleteReport(id: string): Promise<void> {
  writeLocal(listLocalReports().filter((r) => r.id !== id));
  try {
    await fetch(`/api/reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // Ignore network errors
  }
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function reportToCsv(report: StoredReport): string {
  const lines: string[] = [];
  lines.push(['Quiz', report.quizTitle].map(csvCell).join(','));
  lines.push(['PIN', report.pin].map(csvCell).join(','));
  lines.push(['Completed', report.completedAt].map(csvCell).join(','));
  lines.push(['Players', report.totalPlayers].map(csvCell).join(','));
  lines.push(['Questions', report.totalQuestions].map(csvCell).join(','));
  lines.push(['Overall accuracy %', report.overallAccuracyPct].map(csvCell).join(','));
  lines.push('');
  lines.push(['Rank', 'Nickname', 'Score', 'Correct', 'Answered', 'Accuracy %', 'Avg time (s)'].map(csvCell).join(','));
  report.playerStandings.forEach((p) => {
    lines.push(
      [
        p.rank,
        p.nickname,
        p.score,
        p.correctCount,
        p.totalAnswered,
        p.accuracyPct,
        (p.avgTimeMs / 1000).toFixed(2),
      ]
        .map(csvCell)
        .join(',')
    );
  });
  lines.push('');
  lines.push(['#', 'Question', 'Type', 'Correct', 'Answered', 'Accuracy %', 'Avg time (s)'].map(csvCell).join(','));
  report.questionBreakdown.forEach((q) => {
    lines.push(
      [
        q.index + 1,
        q.title,
        q.type,
        q.correctCount,
        q.totalAnswered,
        q.accuracyPct,
        (q.avgTimeMs / 1000).toFixed(2),
      ]
        .map(csvCell)
        .join(',')
    );
  });
  return lines.join('\r\n');
}

/** Replace the whole local report list (used by backup restore). */
export function replaceLocalReports(reports: StoredReport[]): void {
  writeLocal(reports);
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

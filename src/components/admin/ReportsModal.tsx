import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Trash2,
  Download,
  FileBarChart2,
  Users,
  Target,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import {
  StoredReport,
  fetchReports,
  deleteReport,
  reportToCsv,
  downloadTextFile,
} from '../../services/reportStore';

interface ReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ReportsModal: React.FC<ReportsModalProps> = ({ isOpen, onClose }) => {
  const [reports, setReports] = useState<StoredReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    fetchReports()
      .then(setReports)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen]);

  const totals = useMemo(() => {
    const games = reports.length;
    const players = reports.reduce((sum, r) => sum + (r.totalPlayers || 0), 0);
    const accuracy =
      games > 0
        ? Math.round(reports.reduce((sum, r) => sum + (r.overallAccuracyPct || 0), 0) / games)
        : 0;
    return { games, players, accuracy };
  }, [reports]);

  if (!isOpen) return null;

  const handleDelete = async (id: string) => {
    await deleteReport(id);
    setReports((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl max-h-[90dvh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileBarChart2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Game reports</h2>
              <p className="text-[0.6875rem] font-semibold text-slate-500">
                Saved on this device and on the server
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={load}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
              aria-label="Close reports"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="bg-white rounded-xl border border-slate-200 p-3">
            <p className="text-[0.625rem] font-black uppercase tracking-wider text-slate-400">Games</p>
            <p className="text-xl font-extrabold text-slate-900">{totals.games}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3">
            <p className="text-[0.625rem] font-black uppercase tracking-wider text-slate-400">Player seats</p>
            <p className="text-xl font-extrabold text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-500" />
              {totals.players}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3">
            <p className="text-[0.625rem] font-black uppercase tracking-wider text-slate-400">Avg accuracy</p>
            <p className="text-xl font-extrabold text-slate-900 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-emerald-500" />
              {totals.accuracy}%
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {reports.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <FileBarChart2 className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-bold">No reports yet</p>
              <p className="text-xs">Finish a live game and open its report to save it here.</p>
            </div>
          )}

          {reports.map((report) => {
            const isOpenRow = expanded === report.id;
            return (
              <div key={report.id} className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-3 p-3">
                  <button
                    onClick={() => setExpanded(isOpenRow ? null : report.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">{report.quizTitle}</p>
                      <p className="text-[0.6875rem] font-semibold text-slate-500">
                        {new Date(report.completedAt).toLocaleString()} · PIN {report.pin} ·{' '}
                        {report.totalPlayers} players · {report.overallAccuracyPct}% accuracy
                      </p>
                    </div>
                    {isOpenRow ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  <button
                    onClick={() =>
                      downloadTextFile(
                        `quizmaster-report-${report.pin}.csv`,
                        reportToCsv(report),
                        'text/csv'
                      )
                    }
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
                    title="Download CSV"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(report.id)}
                    className="p-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                    title="Delete report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {isOpenRow && (
                  <div className="border-t border-slate-100 p-3 space-y-3 bg-slate-50/60">
                    <div>
                      <p className="text-[0.625rem] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        Standings
                      </p>
                      <div className="space-y-1">
                        {report.playerStandings.slice(0, 10).map((p) => (
                          <div
                            key={p.playerId}
                            className="flex items-center justify-between bg-white rounded-lg px-2.5 py-1.5 border border-slate-200"
                          >
                            <span className="text-xs font-bold text-slate-700 truncate">
                              #{p.rank} {p.nickname}
                            </span>
                            <span className="text-xs font-black text-slate-900 font-mono">
                              {p.score.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[0.625rem] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        Questions
                      </p>
                      <div className="space-y-1">
                        {report.questionBreakdown.map((q) => (
                          <div
                            key={q.index}
                            className="flex items-center justify-between bg-white rounded-lg px-2.5 py-1.5 border border-slate-200 gap-3"
                          >
                            <span className="text-xs font-bold text-slate-700 truncate">
                              {q.index + 1}. {q.title}
                            </span>
                            <span className="text-[0.6875rem] font-black text-slate-500 font-mono shrink-0">
                              {q.accuracyPct}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

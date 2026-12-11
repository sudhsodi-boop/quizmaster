import React from 'react';
import { SessionReport } from '../../types/game';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import { 
  Trophy, 
  ArrowLeft, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Users, 
  HelpCircle,
  BarChart3,
  FileSpreadsheet
} from 'lucide-react';

interface PostGameReportScreenProps {
  report: SessionReport;
  onReturnToDashboard: () => void;
}

export const PostGameReportScreen: React.FC<PostGameReportScreenProps> = ({
  report,
  onReturnToDashboard,
}) => {
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(report, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `quizmaster-report-${report.pin}.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleExportCSV = () => {
    const headers = ['Rank', 'Nickname', 'Player ID', 'Score', 'Correct Answers', 'Total Answered', 'Accuracy %', 'Avg Time (ms)'];
    const rows = report.playerStandings.map((p) => [
      p.rank,
      `"${p.nickname.replace(/"/g, '""')}"`,
      p.playerId,
      p.score,
      p.correctCount,
      p.totalAnswered,
      `${p.accuracyPct}%`,
      p.avgTimeMs,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const a = document.createElement('a');
    a.setAttribute('href', encodedUri);
    a.setAttribute('download', `quizmaster-standings-${report.pin}.csv`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col font-sans select-none overflow-y-auto">
      {/* HEADER */}
      <header className="sticky top-0 z-20 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-3">
          <button
            onClick={onReturnToDashboard}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-black uppercase tracking-widest text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/20">
                Post-Game Report
              </span>
              <span className="text-xs font-mono text-slate-400">PIN: {report.pin}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight mt-0.5">
              {report.quizTitle}
            </h1>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl transition flex items-center space-x-1.5 shadow-md cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          <button
            onClick={handleExportJSON}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-bold text-xs rounded-xl transition flex items-center space-x-1.5 shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export JSON</span>
          </button>
        </div>
      </header>

      {/* MAIN REPORT BODY */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 space-y-6">
        {/* KPI SUMMARY CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Accuracy</span>
            <span className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono mt-1">
              {report.overallAccuracyPct}%
            </span>
            <span className="text-[0.6875rem] text-slate-500 mt-1">Across all graded rounds</span>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Players</span>
            <span className="text-3xl sm:text-4xl font-black text-amber-300 font-mono mt-1">
              {report.totalPlayers}
            </span>
            <span className="text-[0.6875rem] text-slate-500 mt-1">
              {report.dnfCount > 0 ? `${report.dnfCount} incomplete (DNF)` : '100% completion'}
            </span>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Toughest Question</span>
            <span className="text-2xl sm:text-3xl font-black text-rose-400 font-mono mt-1 truncate">
              {report.toughestQuestion ? `Q${report.toughestQuestion.index + 1}` : 'N/A'}
            </span>
            <span className="text-[0.6875rem] text-slate-500 mt-1 truncate">
              {report.toughestQuestion ? `${report.toughestQuestion.accuracyPct}% accuracy` : 'None'}
            </span>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Need Help (&lt;50%)</span>
            <span className="text-3xl sm:text-4xl font-black text-purple-300 font-mono mt-1">
              {report.needHelpPlayers.length}
            </span>
            <span className="text-[0.6875rem] text-slate-500 mt-1">Players needing review</span>
          </div>
        </div>

        {/* NEED HELP WATCHLIST (If any) */}
        {report.needHelpPlayers.length > 0 && (
          <div className="bg-rose-950/30 border border-rose-500/30 rounded-2xl p-5">
            <div className="flex items-center space-x-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <h3 className="text-sm font-black text-rose-300 uppercase tracking-wider">
                Needs Help Watchlist (&lt;50% accuracy)
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {report.needHelpPlayers.map((p) => (
                <div
                  key={p.playerId}
                  className="bg-slate-900/80 border border-rose-500/20 rounded-xl p-3 flex items-center space-x-3"
                >
                  <FullBodyKahootCharacter avatarKey={p.avatar} size="sm" animate={false} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-white truncate">{p.nickname}</p>
                    <p className="text-xs font-bold text-rose-400">
                      {p.accuracyPct}% accuracy • {p.correctCount} correct
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QUESTION-BY-QUESTION BREAKDOWN */}
        <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-200 uppercase tracking-wider flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-purple-400" />
              <span>Question-by-Question Performance</span>
            </h3>
            <span className="text-xs text-slate-400 font-bold">
              {report.questionBreakdown.length} questions
            </span>
          </div>

          <div className="space-y-2">
            {report.questionBreakdown.map((q) => (
              <div
                key={q.index}
                className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-purple-600/30 text-purple-300 border border-purple-500/30 flex items-center justify-center font-mono font-black text-xs shrink-0">
                    {q.index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{q.title}</p>
                    <p className="text-[0.6875rem] text-slate-400">
                      Type: <span className="uppercase text-slate-300">{q.type.replace('_', ' ')}</span> • Avg Time:{' '}
                      {(q.avgTimeMs / 1000).toFixed(1)}s
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 shrink-0">
                  <div className="w-28 bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700 hidden sm:block">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${q.accuracyPct}%`,
                        backgroundColor:
                          q.accuracyPct >= 70 ? '#10B981' : q.accuracyPct >= 40 ? '#F59E0B' : '#EF4444',
                      }}
                    />
                  </div>
                  <span
                    className={`font-mono font-black text-sm w-12 text-right ${
                      q.accuracyPct >= 70 ? 'text-emerald-400' : q.accuracyPct >= 40 ? 'text-amber-400' : 'text-rose-400'
                    }`}
                  >
                    {q.accuracyPct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FULL PLAYER STANDINGS TABLE */}
        <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-200 uppercase tracking-wider flex items-center space-x-2">
              <Users className="w-4 h-4 text-amber-400" />
              <span>Full Player Standings</span>
            </h3>
            <span className="text-xs text-slate-400 font-bold">
              {report.playerStandings.length} players
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[0.6875rem] uppercase tracking-wider text-slate-400 border-b border-slate-700">
                <tr>
                  <th className="py-2.5 px-1.5 sm:px-3">Rank</th>
                  <th className="py-2.5 px-1.5 sm:px-3">Player</th>
                  <th className="py-2.5 px-1.5 sm:px-3 text-right">Score</th>
                  <th className="hidden sm:table-cell py-2.5 px-1.5 sm:px-3 text-right">Correct</th>
                  <th className="py-2.5 px-1.5 sm:px-3 text-right">Accuracy</th>
                  <th className="hidden sm:table-cell py-2.5 px-1.5 sm:px-3 text-right">Avg Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {report.playerStandings.map((p) => (
                  <tr key={p.playerId} className="hover:bg-slate-800/40 transition">
                    <td className="py-2.5 px-1.5 sm:px-3 font-mono font-black">
                      {p.rank === 1 ? '🥇 1' : p.rank === 2 ? '🥈 2' : p.rank === 3 ? '🥉 3' : `#${p.rank}`}
                    </td>
                    <td className="py-2.5 px-1.5 sm:px-3">
                      <div className="flex items-center space-x-2">
                        <FullBodyKahootCharacter avatarKey={p.avatar} size="sm" animate={false} className="hidden sm:inline-flex" />
                        <span className="font-bold text-white">{p.nickname}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-1.5 sm:px-3 text-right font-mono font-black text-amber-300">
                      {p.score.toLocaleString()} pts
                    </td>
                    <td className="hidden sm:table-cell py-2.5 px-1.5 sm:px-3 text-right font-mono font-bold text-slate-300">
                      {p.correctCount} / {p.totalAnswered}
                    </td>
                    <td className="py-2.5 px-1.5 sm:px-3 text-right font-mono font-black">
                      <span
                        className={
                          p.accuracyPct >= 70 ? 'text-emerald-400' : p.accuracyPct >= 40 ? 'text-amber-400' : 'text-rose-400'
                        }
                      >
                        {p.accuracyPct}%
                      </span>
                    </td>
                    <td className="hidden sm:table-cell py-2.5 px-1.5 sm:px-3 text-right font-mono text-slate-400">
                      {(p.avgTimeMs / 1000).toFixed(2)}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

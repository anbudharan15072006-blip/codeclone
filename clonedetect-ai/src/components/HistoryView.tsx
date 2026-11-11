import React, { useMemo } from 'react';
import { History, Download, ExternalLink, Calendar, CheckCircle2, XCircle, Clock, FileCode } from 'lucide-react';
import { AnalysisRun, Project } from '../../server/types.js';
import { api } from '../api';

interface HistoryViewProps {
  projects: Project[];
  analyses: AnalysisRun[];
  onSelectProject: (projectId: string) => void;
  onNavigateToNewAnalysis: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  projects,
  analyses,
  onSelectProject,
  onNavigateToNewAnalysis
}) => {
  const uniqueAnalyses = useMemo(() => {
    const seen = new Set<string>();
    return analyses.filter(a => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });
  }, [analyses]);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-indigo-400" />
            Analysis Run History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Audit log of all code clone detection runs, parameters, extracted functions, and candidate pair counts.
          </p>
        </div>

        <button
          onClick={onNavigateToNewAnalysis}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition self-start"
        >
          + Run New Analysis
        </button>
      </div>

      {uniqueAnalyses.length === 0 ? (
        <div className="p-16 text-center bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3">
          <FileCode className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-300">No Analysis History Recorded</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Once you execute an analysis on a project or run the benchmark sample suite, the execution metrics will be recorded here.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Run Timestamp</th>
                  <th className="py-3.5 px-4">Project Workspace</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center">Threshold</th>
                  <th className="py-3.5 px-4 text-center">Functions</th>
                  <th className="py-3.5 px-4 text-center">Clone Candidates</th>
                  <th className="py-3.5 px-4">Embedding Provider</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {uniqueAnalyses.map((run, idx) => {
                  const project = projects.find(p => p.id === run.projectId);
                  return (
                    <tr key={`${run.id}_${idx}`} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          {new Date(run.startedAt).toLocaleString()}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-slate-100">
                        {project ? project.name : 'Unknown Project'}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {run.status === 'completed' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" /> Completed
                          </span>
                        )}
                        {run.status === 'running' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                            <Clock className="w-3 h-3 animate-spin" /> Running
                          </span>
                        )}
                        {run.status === 'failed' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                            <XCircle className="w-3 h-3" /> Failed
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono text-slate-300">
                        ≥ {run.similarityThreshold}
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono text-slate-200">
                        {run.functionsExtracted}
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono font-bold text-cyan-400">
                        {run.candidatePairsFound}
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px] truncate max-w-xs">
                        {run.embeddingProvider}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={api.getExportUrl(run.projectId)}
                            download
                            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            title="Export CSV"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>

                          <button
                            onClick={() => onSelectProject(run.projectId)}
                            className="px-2.5 py-1 rounded text-[11px] font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition flex items-center gap-1"
                          >
                            View Results
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

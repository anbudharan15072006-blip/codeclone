import React, { useMemo } from 'react';
import { 
  FolderGit2, 
  Code, 
  GitCompare, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  Layers, 
  Binary, 
  Cpu, 
  FileCode,
  Clock
} from 'lucide-react';
import { Project, AnalysisRun } from '../../server/types.js';

interface DashboardViewProps {
  projects: Project[];
  analyses: AnalysisRun[];
  onSelectProject: (projectId: string) => void;
  onNavigateToNewAnalysis: () => void;
  onLoadDemo: () => void;
  isDemoLoading: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  projects,
  analyses,
  onSelectProject,
  onNavigateToNewAnalysis,
  onLoadDemo,
  isDemoLoading
}) => {
  // Deduplicate analyses by ID
  const uniqueAnalyses = useMemo(() => {
    const seen = new Set<string>();
    return analyses.filter(a => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });
  }, [analyses]);

  // Aggregate live metrics
  const totalProjects = projects.length;
  const totalFunctions = uniqueAnalyses.reduce((acc, a) => acc + (a.functionsExtracted || 0), 0);
  const totalCandidates = uniqueAnalyses.reduce((acc, a) => acc + (a.candidatePairsFound || 0), 0);
  const totalConfirmed = uniqueAnalyses.reduce((acc, a) => acc + (a.confirmedSemanticClones || 0), 0);

  const recentAnalyses = uniqueAnalyses.slice(0, 5);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 p-8 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -z-0 pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-4">
            <Cpu className="w-3.5 h-3.5" /> B.Tech Computer Science Engineering &bull; Mini Project
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
            CloneDetect AI
          </h1>
          <p className="mt-2 text-base text-slate-300 font-medium">
            LLM-Assisted Code Clone Detection Using Code Embeddings
          </p>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed">
            Detect Type 1 through Type 4 code clones using Python AST structural decomposition, vector embeddings, high-precision mathematical cosine similarity, and LLM semantic verification.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              onClick={onNavigateToNewAnalysis}
              className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition flex items-center gap-2"
            >
              Start New Analysis
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onLoadDemo}
              disabled={isDemoLoading}
              className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-slate-800 hover:bg-slate-700/80 text-indigo-300 border border-indigo-500/30 transition flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-indigo-400" />
              {isDemoLoading ? 'Loading Benchmark...' : 'Run Benchmark Sample Suite (Demo)'}
            </button>
          </div>
        </div>
      </div>

      {/* Aggregate Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Projects</span>
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <FolderGit2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white font-mono">{totalProjects}</div>
          <div className="mt-1 text-xs text-slate-500">Active workspaces saved</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Functions Scanned</span>
            <div className="p-2 bg-violet-500/10 text-violet-400 rounded-lg">
              <Code className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white font-mono">{totalFunctions}</div>
          <div className="mt-1 text-xs text-slate-500">Python AST code units extracted</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Clone Candidates Found</span>
            <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-lg">
              <GitCompare className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white font-mono">{totalCandidates}</div>
          <div className="mt-1 text-xs text-slate-500">Pairs exceeding similarity threshold</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">LLM Confirmed Clones</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white font-mono">{totalConfirmed}</div>
          <div className="mt-1 text-xs text-slate-500">Semantic equivalence verified</div>
        </div>
      </div>

      {/* Analysis Pipeline Flow */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-400" />
          5-Stage Detection Architecture
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-3.5 relative">
            <div className="text-[10px] font-mono text-indigo-400 mb-1">STAGE 01</div>
            <div className="font-semibold text-xs text-slate-200">Source Upload & ZIP</div>
            <p className="text-[11px] text-slate-400 mt-1">Multi-file & archive intake with path traversal validation.</p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-3.5 relative">
            <div className="text-[10px] font-mono text-indigo-400 mb-1">STAGE 02</div>
            <div className="font-semibold text-xs text-slate-200">Python AST Parsing</div>
            <p className="text-[11px] text-slate-400 mt-1">Decomposes code into discrete callable function & method units.</p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-3.5 relative">
            <div className="text-[10px] font-mono text-indigo-400 mb-1">STAGE 03</div>
            <div className="font-semibold text-xs text-slate-200">Code Embeddings</div>
            <p className="text-[11px] text-slate-400 mt-1">Generates dense numerical feature vectors for each function.</p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-3.5 relative">
            <div className="text-[10px] font-mono text-indigo-400 mb-1">STAGE 04</div>
            <div className="font-semibold text-xs text-slate-200">Cosine Similarity</div>
            <p className="text-[11px] text-slate-400 mt-1">Calculates vector dot product over norms to filter candidate pairs.</p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-3.5 relative">
            <div className="text-[10px] font-mono text-indigo-400 mb-1">STAGE 05</div>
            <div className="font-semibold text-xs text-slate-200">LLM Verification</div>
            <p className="text-[11px] text-slate-400 mt-1">Gemini reasoning evaluates semantic intent & edge cases.</p>
          </div>
        </div>
      </div>

      {/* Two Column Section: Recent Analyses & Clone Taxonomy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Analyses (2 cols) */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              Recent Project Analyses
            </h2>
            <button
              onClick={onNavigateToNewAnalysis}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              + Create New
            </button>
          </div>

          {recentAnalyses.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-800 rounded-lg">
              <FileCode className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-sm text-slate-400 font-medium">No analyses run yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Upload your Python codebase or test the benchmark suite to inspect results.
              </p>
              <button
                onClick={onLoadDemo}
                className="mt-4 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-600/30 transition"
              >
                Load Benchmark Demo Suite
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentAnalyses.map((run, idx) => {
                const project = projects.find(p => p.id === run.projectId);
                return (
                  <div
                    key={`${run.id}_${idx}`}
                    onClick={() => onSelectProject(run.projectId)}
                    className="flex items-center justify-between p-3.5 bg-slate-950/60 hover:bg-slate-800/50 border border-slate-800/80 rounded-lg cursor-pointer transition"
                  >
                    <div>
                      <div className="font-medium text-sm text-slate-200">
                        {project ? project.name : 'Analysis Run'}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-3 mt-1">
                        <span>{new Date(run.startedAt).toLocaleDateString()}</span>
                        <span>&bull;</span>
                        <span>{run.functionsExtracted} functions</span>
                        <span>&bull;</span>
                        <span className="font-mono text-cyan-400">{run.candidatePairsFound} clone candidates</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs px-2 py-0.5 rounded font-mono bg-slate-800 text-slate-300">
                        threshold ≥ {run.similarityThreshold}
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Clone Types Reference Card (1 col) */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 mb-3">
              <Binary className="w-4 h-4 text-violet-400" />
              Taxonomy of Code Clones
            </h2>
            <div className="space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                <span className="font-semibold text-emerald-400 block font-mono">Type 1: Exact / Lexical</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">Identical code fragments except for whitespace, formatting, or comments.</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                <span className="font-semibold text-cyan-400 block font-mono">Type 2: Parameter / Renamed</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">Syntactically identical structure with renamed variables, parameters, or types.</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                <span className="font-semibold text-amber-400 block font-mono">Type 3: Modified / Near-Miss</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">Similar code with statement insertions, deletions, or local substitutions.</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                <span className="font-semibold text-purple-400 block font-mono">Type 4: Semantic Clones</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">Syntactically distinct algorithms solving the identical computational task.</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-500">
            Cosine similarity filters candidates; LLM confirms genuine semantic equivalence.
          </div>
        </div>
      </div>
    </div>
  );
};

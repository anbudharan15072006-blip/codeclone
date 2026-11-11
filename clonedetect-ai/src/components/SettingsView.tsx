import React from 'react';
import { 
  Settings, 
  Cpu, 
  CheckCircle2, 
  AlertCircle, 
  Sliders, 
  ShieldCheck, 
  Server, 
  KeyRound,
  FileCheck2,
  RefreshCw
} from 'lucide-react';
import { HealthResponse } from '../api';

interface SettingsViewProps {
  health: HealthResponse | null;
  onRefreshHealth: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  health,
  onRefreshHealth
}) => {
  const hasGemini = health?.providers.llm.isConfigured;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-indigo-400" />
            System & Engine Settings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Configuration status for code embedding models, Gemini LLM semantic verification, and execution safeguards.
          </p>
        </div>

        <button
          onClick={onRefreshHealth}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Status
        </button>
      </div>

      {/* Provider Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Code Embedding Provider */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">Code Embedding Engine</h3>
                <span className="text-xs text-slate-400">Vector representation generator</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              Active
            </span>
          </div>

          <div className="space-y-2 text-xs bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/80">
            <div className="flex justify-between">
              <span className="text-slate-400">Model Name:</span>
              <span className="font-mono text-slate-200">{health?.providers.embedding.model || 'code-v1'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Active Provider:</span>
              <span className="font-mono text-indigo-300 text-[11px] truncate max-w-[200px]">
                {health?.providers.embedding.provider}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Similarity Metric:</span>
              <span className="font-mono text-slate-200">Mathematical Cosine Similarity</span>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Converts extracted Python AST code units into dense, unit-normalized numerical vectors. High cosine similarity signals potential candidate pairs for LLM review.
          </p>
        </div>

        {/* LLM Semantic Verifier Provider */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-violet-500/10 text-violet-400 rounded-xl">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">LLM Semantic Verifier</h3>
                <span className="text-xs text-slate-400">Deep behavioral equivalence reasoner</span>
              </div>
            </div>
            {hasGemini ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Connected
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                Unconfigured
              </span>
            )}
          </div>

          <div className="space-y-2 text-xs bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/80">
            <div className="flex justify-between">
              <span className="text-slate-400">Model:</span>
              <span className="font-mono text-slate-200">{health?.providers.llm.model || 'gemini-3.8-flash'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Status Message:</span>
              <span className="font-mono text-slate-300 text-[11px] truncate max-w-[200px]">
                {hasGemini ? 'Ready' : 'Configure Secrets Panel'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Output Schema:</span>
              <span className="font-mono text-slate-200">Strict JSON (Type Enforced)</span>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {hasGemini
              ? 'Gemini 3.8 Flash is active to analyze candidate snippets for algorithmic differences, edge cases, and side effects.'
              : 'LLM verification is unavailable. Configure the backend LLM provider (GEMINI_API_KEY in Secrets panel) to enable semantic verification.'}
          </p>
        </div>
      </div>

      {/* Threshold Calibration Guide */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-white text-base flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          Cosine Similarity Calibration & Trade-offs
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Vector similarity in high-dimensional embedding spaces requires calibration. The mathematical cosine threshold acts as a candidate retrieval filter:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1.5">
            <div className="font-mono font-bold text-cyan-400">0.50 - 0.70 &bull; High Recall</div>
            <p className="text-slate-400 text-[11px]">
              Retrieves more potential candidates including loose syntactic overlaps and algorithmic cousins. May introduce false positives that require LLM pruning.
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1.5">
            <div className="font-mono font-bold text-indigo-400">0.75 - 0.85 &bull; Balanced (Recommended)</div>
            <p className="text-slate-400 text-[11px]">
              Optimal trade-off for software engineering clone detection. Effectively captures Type 2 and Type 3 clones with high confidence.
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1.5">
            <div className="font-mono font-bold text-emerald-400">0.90 - 0.99 &bull; High Precision</div>
            <p className="text-slate-400 text-[11px]">
              Strict filter that captures near-verbatim clones (Type 1 and minor variable renames). Eliminates false positives at the cost of missing semantic rewrites.
            </p>
          </div>
        </div>
      </div>

      {/* Security and Untrusted Code Policy */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3">
        <h3 className="font-bold text-white text-base flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Security Architecture & Untrusted Code Isolation
        </h3>
        <ul className="space-y-2 text-xs text-slate-300">
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 font-bold">&bull;</span>
            <span><strong>No Dynamic Code Execution:</strong> Uploaded Python code is strictly parsed using static AST grammars (<code className="text-indigo-300 font-mono">ast.parse</code>) and never executed in the server runtime.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 font-bold">&bull;</span>
            <span><strong>ZIP Path Traversal Shield:</strong> Archives are inspected with path sanitization, rejecting entries containing relative traversals (<code className="text-indigo-300 font-mono">../</code>) or absolute system paths.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 font-bold">&bull;</span>
            <span><strong>Zero Client-Side Secrets:</strong> All LLM API keys and embedding credentials remain strictly on the backend proxy server and are never exposed in browser bundles.</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

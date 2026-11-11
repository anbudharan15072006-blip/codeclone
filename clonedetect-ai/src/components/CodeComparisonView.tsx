import React, { useState } from 'react';
import { 
  Code2, 
  Sparkles, 
  Copy, 
  Check, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  ShieldCheck, 
  Clock, 
  Layers, 
  FileCode,
  ThumbsUp,
  ThumbsDown,
  HelpCircle,
  Loader2
} from 'lucide-react';
import { ClonePair } from '../../server/types.js';
import { api } from '../api';

interface CodeComparisonViewProps {
  selectedPair: ClonePair | null;
  onPairUpdated: (updatedPair: ClonePair) => void;
  onBackToResults: () => void;
}

export const CodeComparisonView: React.FC<CodeComparisonViewProps> = ({
  selectedPair,
  onPairUpdated,
  onBackToResults
}) => {
  const [copiedA, setCopiedA] = useState(false);
  const [copiedB, setCopiedB] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  if (!selectedPair) {
    return (
      <div className="p-12 text-center max-w-2xl mx-auto space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto">
          <Code2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">No Candidate Pair Selected</h2>
        <p className="text-sm text-slate-400">
          Navigate to the Clone Results table and click &ldquo;Compare&rdquo; on any candidate pair to inspect side-by-side line numbers, syntactic differences, and trigger LLM verification.
        </p>
        <button
          onClick={onBackToResults}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition"
        >
          View Clone Results Table
        </button>
      </div>
    );
  }

  const { codeUnitA, codeUnitB, similarityScore, cloneType, verificationStatus, llmVerification, reviewedStatus } = selectedPair;

  const copyToClipboard = (text: string, isA: boolean) => {
    navigator.clipboard.writeText(text);
    if (isA) {
      setCopiedA(true);
      setTimeout(() => setCopiedA(false), 2000);
    } else {
      setCopiedB(true);
      setTimeout(() => setCopiedB(false), 2000);
    }
  };

  const handleVerifyLLM = async () => {
    setIsVerifying(true);
    setVerificationError(null);
    try {
      const res = await api.verifyClonePair(selectedPair.id);
      if (res.success && res.pair) {
        onPairUpdated(res.pair);
      }
    } catch (err: any) {
      setVerificationError(err.message || 'LLM verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleReviewAction = async (status: 'accepted' | 'rejected' | 'pending') => {
    try {
      const res = await api.reviewClonePair(selectedPair.id, status);
      if (res.success && res.pair) {
        onPairUpdated(res.pair);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update review status');
    }
  };

  const renderCodeWithLineNumbers = (code: string, startLine: number) => {
    const lines = code.split('\n');
    return (
      <div className="overflow-x-auto text-xs font-mono leading-relaxed">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => {
              const currentLineNo = startLine + idx;
              return (
                <tr key={idx} className="hover:bg-slate-800/40">
                  <td className="w-10 pr-3 text-right select-none text-slate-600 font-mono text-[11px] border-r border-slate-800/80">
                    {currentLineNo}
                  </td>
                  <td className="pl-3 py-0.5 whitespace-pre font-mono text-slate-200">
                    {line || ' '}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner Navigation & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <button
              onClick={onBackToResults}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              &larr; Back to Results
            </button>
            <span className="text-slate-600">&bull;</span>
            <span className="text-xs text-slate-400 font-mono">Candidate ID: {selectedPair.id.substring(0, 16)}</span>
          </div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <span>{codeUnitA.functionName}()</span>
            <span className="text-slate-500 font-normal text-sm">vs</span>
            <span>{codeUnitB.functionName}()</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block uppercase font-mono">Mathematical Cosine Sim</span>
            <span className="text-lg font-mono font-extrabold text-cyan-400">
              {(similarityScore * 100).toFixed(2)}%
            </span>
          </div>

          <div className="h-8 w-px bg-slate-800 hidden sm:block" />

          {/* LLM Trigger Button */}
          <button
            onClick={handleVerifyLLM}
            disabled={isVerifying}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-md shadow-indigo-600/30 transition flex items-center gap-2 disabled:opacity-50"
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                Reasoning with Gemini...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                {verificationStatus === 'unverified' ? 'Verify with LLM' : 'Re-verify with LLM'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Verification Error Notification */}
      {verificationError && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-amber-300">Semantic Verification Notice</div>
            <div className="mt-0.5">{verificationError}</div>
          </div>
        </div>
      )}

      {/* LLM Semantic Verification Panel */}
      {llmVerification && (
        <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-6 space-y-4 shadow-lg shadow-indigo-500/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">LLM Semantic Verification Result</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Model: {llmVerification.model}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Semantic reasoning evaluated behavioral equivalence and edge cases.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {llmVerification.isSemanticClone ? (
                <div className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Confirmed Semantic Clone
                </div>
              ) : (
                <div className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-slate-400" />
                  Not a Semantic Clone
                </div>
              )}
            </div>
          </div>

          {/* Confidence and Explanation */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-1 p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl">
              <div className="text-[11px] text-slate-400 uppercase font-semibold">Estimated Confidence</div>
              <div className="mt-1 text-2xl font-bold font-mono text-indigo-400">
                {(llmVerification.confidence * 100).toFixed(0)}%
              </div>
              <div className="mt-2 w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-indigo-500 h-full rounded-full" 
                  style={{ width: `${llmVerification.confidence * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Heuristic estimate</span>
            </div>

            <div className="md:col-span-3 p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <div className="text-[11px] text-slate-400 uppercase font-semibold">Semantic Explanation</div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {llmVerification.explanation}
              </p>
            </div>
          </div>

          {/* Differences and Classification */}
          {llmVerification.differences && llmVerification.differences.length > 0 && (
            <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <div className="text-[11px] text-slate-400 uppercase font-semibold">Key Semantic Differences Identified</div>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                {llmVerification.differences.map((diff, i) => (
                  <li key={i}>{diff}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Human Review Controls */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <span>Human Review Status:</span>
              <span className="font-semibold text-slate-200 capitalize font-mono bg-slate-800 px-2 py-0.5 rounded">
                {reviewedStatus || 'pending'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleReviewAction('accepted')}
                className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${
                  reviewedStatus === 'accepted'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                Accept Clone
              </button>

              <button
                onClick={() => handleReviewAction('rejected')}
                className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${
                  reviewedStatus === 'rejected'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
                Reject (False Positive)
              </button>

              <button
                onClick={() => handleReviewAction('pending')}
                className="px-3 py-1.5 rounded-lg font-medium bg-slate-800 hover:bg-slate-700 text-slate-400 transition"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Function A */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 truncate">
              <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <span className="font-mono text-xs font-bold text-slate-100 truncate">
                {codeUnitA.functionName}()
              </span>
              <span className="text-[11px] font-mono text-slate-500 truncate">
                ({codeUnitA.fileName}:{codeUnitA.startLine}-{codeUnitA.endLine})
              </span>
            </div>

            <button
              onClick={() => copyToClipboard(codeUnitA.sourceCode, true)}
              className="p-1.5 text-slate-400 hover:text-slate-200 transition rounded hover:bg-slate-800"
              title="Copy snippet"
            >
              {copiedA ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="p-4 bg-slate-950/60 overflow-y-auto max-h-[500px]">
            {renderCodeWithLineNumbers(codeUnitA.sourceCode, codeUnitA.startLine)}
          </div>
        </div>

        {/* Function B */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 truncate">
              <div className="w-2.5 h-2.5 rounded-full bg-violet-500" />
              <span className="font-mono text-xs font-bold text-slate-100 truncate">
                {codeUnitB.functionName}()
              </span>
              <span className="text-[11px] font-mono text-slate-500 truncate">
                ({codeUnitB.fileName}:{codeUnitB.startLine}-{codeUnitB.endLine})
              </span>
            </div>

            <button
              onClick={() => copyToClipboard(codeUnitB.sourceCode, false)}
              className="p-1.5 text-slate-400 hover:text-slate-200 transition rounded hover:bg-slate-800"
              title="Copy snippet"
            >
              {copiedB ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="p-4 bg-slate-950/60 overflow-y-auto max-h-[500px]">
            {renderCodeWithLineNumbers(codeUnitB.sourceCode, codeUnitB.startLine)}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import { 
  GitCompare, 
  Search, 
  Download, 
  Filter, 
  ExternalLink, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Sliders, 
  Code2, 
  ShieldCheck, 
  Info,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown
} from 'lucide-react';
import { ClonePair, Project, AnalysisRun, CloneCategory } from '../../server/types.js';
import { api } from '../api';

interface CloneResultsViewProps {
  project: Project | null;
  analysis: AnalysisRun | null;
  clonePairs: ClonePair[];
  onSelectPairForComparison: (pair: ClonePair) => void;
  onRefreshResults: () => void;
}

export const CloneResultsView: React.FC<CloneResultsViewProps> = ({
  project,
  analysis,
  clonePairs,
  onSelectPairForComparison,
  onRefreshResults
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [thresholdFilter, setThresholdFilter] = useState<number>(analysis?.similarityThreshold || 0.75);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Filtered pairs
  const filteredPairs = useMemo(() => {
    return clonePairs.filter((p) => {
      // Threshold check
      if (p.similarityScore < thresholdFilter) return false;

      // Category check
      if (selectedCategory !== 'all' && p.cloneType !== selectedCategory) return false;

      // Verification Status check
      if (selectedStatus !== 'all') {
        if (selectedStatus === 'verified_clone' && p.verificationStatus !== 'verified_clone') return false;
        if (selectedStatus === 'verified_not_clone' && p.verificationStatus !== 'verified_not_clone') return false;
        if (selectedStatus === 'unverified' && p.verificationStatus !== 'unverified') return false;
      }

      // Search term check
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchA = p.codeUnitA.functionName.toLowerCase().includes(query) || p.codeUnitA.fileName.toLowerCase().includes(query);
        const matchB = p.codeUnitB.functionName.toLowerCase().includes(query) || p.codeUnitB.fileName.toLowerCase().includes(query);
        if (!matchA && !matchB) return false;
      }

      return true;
    });
  }, [clonePairs, thresholdFilter, selectedCategory, selectedStatus, searchTerm]);

  // Pagination slice
  const totalPages = Math.ceil(filteredPairs.length / itemsPerPage) || 1;
  const paginatedPairs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredPairs.slice(start, start + itemsPerPage);
  }, [filteredPairs, currentPage]);

  // Metrics calculated from actual analysis
  const verifiedCount = clonePairs.filter(p => p.verificationStatus !== 'unverified').length;
  const confirmedClonesCount = clonePairs.filter(p => p.verificationStatus === 'verified_clone').length;

  const handleVerifyDirectly = async (pair: ClonePair, e: React.MouseEvent) => {
    e.stopPropagation();
    setVerifyingId(pair.id);
    try {
      await api.verifyClonePair(pair.id);
      onRefreshResults();
    } catch (err: any) {
      alert(err.message || 'Verification failed');
    } finally {
      setVerifyingId(null);
    }
  };

  const getCloneTypeBadge = (type: CloneCategory) => {
    switch (type) {
      case 'Type 1':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Type 1 (Exact)</span>;
      case 'Type 2':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Type 2 (Renamed)</span>;
      case 'Type 3':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">Type 3 (Modified)</span>;
      case 'Type 4':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30">Type 4 (Semantic)</span>;
      case 'Not a Clone':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-800 text-slate-400 border border-slate-700">Not a Clone</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Requires Review</span>;
    }
  };

  const getSimilarityBadge = (score: number) => {
    let color = 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30';
    if (score >= 0.95) color = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    else if (score >= 0.85) color = 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
    else if (score >= 0.75) color = 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30';

    return (
      <span className={`px-2 py-0.5 rounded font-mono text-xs font-bold border ${color}`}>
        {(score * 100).toFixed(1)}%
      </span>
    );
  };

  const getStatusBadge = (status: string, llmVer?: any) => {
    if (status === 'verified_clone') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" />
          LLM Verified Clone
        </span>
      );
    }
    if (status === 'verified_not_clone') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
          <XCircle className="w-3 h-3" />
          Rejected by LLM
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800/80 text-slate-400 border border-slate-700/60">
        <Clock className="w-3 h-3" />
        Unverified
      </span>
    );
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <GitCompare className="w-6 h-6 text-indigo-400" />
            Clone Detection Results
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {project ? project.name : 'Analysis Workspace'} &bull; Discovered candidate pairs based on mathematical cosine similarity.
          </p>
        </div>

        {project && (
          <div className="flex items-center gap-3">
            <a
              href={api.getExportUrl(project.id)}
              download
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition shadow-sm"
            >
              <Download className="w-4 h-4 text-indigo-400" />
              Export Results (CSV)
            </a>
          </div>
        )}
      </div>

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-xs text-slate-400 font-medium">Files Scanned</div>
          <div className="mt-1 text-xl font-bold text-white font-mono">{analysis?.filesScanned || 0}</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-xs text-slate-400 font-medium">Functions Extracted</div>
          <div className="mt-1 text-xl font-bold text-white font-mono">{analysis?.functionsExtracted || 0}</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-xs text-slate-400 font-medium">Candidate Pairs</div>
          <div className="mt-1 text-xl font-bold text-cyan-400 font-mono">{clonePairs.length}</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-xs text-slate-400 font-medium">Pairs Verified (LLM)</div>
          <div className="mt-1 text-xl font-bold text-indigo-400 font-mono">{verifiedCount}</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 col-span-2 sm:col-span-1">
          <div className="text-xs text-slate-400 font-medium">Confirmed Clones</div>
          <div className="mt-1 text-xl font-bold text-emerald-400 font-mono">{confirmedClonesCount}</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by function or file name..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-lg text-xs text-slate-200 outline-none"
            />
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 outline-none"
            >
              <option value="all">All Clone Categories</option>
              <option value="Type 1">Type 1 (Exact / Lexical)</option>
              <option value="Type 2">Type 2 (Renamed Identifiers)</option>
              <option value="Type 3">Type 3 (Modified Statements)</option>
              <option value="Type 4">Type 4 (Semantic Equivalence)</option>
              <option value="Uncertain / Requires Review">Uncertain / Requires Review</option>
            </select>
          </div>

          {/* Verification Status Dropdown */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 outline-none"
            >
              <option value="all">All Verification Statuses</option>
              <option value="verified_clone">LLM Confirmed Clones Only</option>
              <option value="verified_not_clone">Rejected Non-Clones</option>
              <option value="unverified">Unverified Only</option>
            </select>
          </div>
        </div>

        {/* Dynamic Similarity Threshold Slider */}
        <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span>Filter Threshold:</span>
            <span className="font-mono font-bold text-indigo-400">≥ {thresholdFilter.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.50"
            max="0.99"
            step="0.01"
            value={thresholdFilter}
            onChange={(e) => {
              setThresholdFilter(parseFloat(e.target.value));
              setCurrentPage(1);
            }}
            className="w-48 sm:w-72 accent-indigo-500 cursor-pointer h-1.5 bg-slate-950 rounded-lg"
          />
          <span className="text-[11px] text-slate-500 font-mono">Showing {filteredPairs.length} candidate(s)</span>
        </div>
      </div>

      {/* Results Table */}
      {filteredPairs.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/40 border border-slate-800 rounded-xl space-y-3">
          <Info className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-300">No candidate pairs found at threshold ≥ {thresholdFilter.toFixed(2)}</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try adjusting the similarity threshold slider to a lower value (e.g. 0.65 or 0.70) to capture broader candidate pairs, or clear active search filters.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Candidate Pair</th>
                  <th className="py-3 px-4">Function A (Target)</th>
                  <th className="py-3 px-4">Function B (Source)</th>
                  <th className="py-3 px-4 text-center">Cosine Similarity</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">LLM Verification</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {paginatedPairs.map((pair, idx) => (
                  <tr
                    key={`${pair.id}_${idx}`}
                    onClick={() => onSelectPairForComparison(pair)}
                    className="hover:bg-slate-800/40 transition cursor-pointer group"
                  >
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      #{pair.id.substring(0, 14)}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200 font-mono flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5 text-indigo-400" />
                        {pair.codeUnitA.functionName}()
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {pair.codeUnitA.fileName}:{pair.codeUnitA.startLine}-{pair.codeUnitA.endLine}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200 font-mono flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5 text-violet-400" />
                        {pair.codeUnitB.functionName}()
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {pair.codeUnitB.fileName}:{pair.codeUnitB.startLine}-{pair.codeUnitB.endLine}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      {getSimilarityBadge(pair.similarityScore)}
                    </td>

                    <td className="py-3 px-4">
                      {getCloneTypeBadge(pair.cloneType)}
                    </td>

                    <td className="py-3 px-4">
                      {getStatusBadge(pair.verificationStatus, pair.llmVerification)}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {pair.verificationStatus === 'unverified' && (
                          <button
                            onClick={(e) => handleVerifyDirectly(pair, e)}
                            disabled={verifyingId === pair.id}
                            className="px-2 py-1 rounded text-[11px] font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition flex items-center gap-1"
                            title="Verify semantic equivalence with Gemini"
                          >
                            <Sparkles className="w-3 h-3 text-indigo-400" />
                            {verifyingId === pair.id ? 'Verifying...' : 'Verify'}
                          </button>
                        )}
                        <button
                          onClick={() => onSelectPairForComparison(pair)}
                          className="px-2.5 py-1 rounded text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition flex items-center gap-1"
                        >
                          Compare
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="py-3 px-4 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div>
                Page <span className="text-white font-bold">{currentPage}</span> of {totalPages}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="p-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

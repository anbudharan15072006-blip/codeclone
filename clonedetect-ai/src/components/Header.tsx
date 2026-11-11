import React from 'react';
import { Sparkles, Play, ShieldAlert, Cpu } from 'lucide-react';
import { Project } from '../../server/types.js';

interface HeaderProps {
  currentProject: Project | null;
  onNewAnalysisClick: () => void;
  onLoadDemoClick: () => void;
  isDemoLoading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentProject,
  onNewAnalysisClick,
  onLoadDemoClick,
  isDemoLoading
}) => {
  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <span className="font-semibold text-slate-200">CloneDetect AI</span>
          <span>/</span>
          <span className="text-slate-300">
            {currentProject ? currentProject.name : 'Select or Create Project'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onLoadDemoClick}
          disabled={isDemoLoading}
          className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700/80 text-indigo-300 border border-indigo-500/30 transition shadow-sm disabled:opacity-50"
          title="Load preconfigured sample project with Type 1-4 benchmark clones"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          {isDemoLoading ? 'Loading Demo...' : 'Load Benchmark Demo'}
        </button>

        <button
          onClick={onNewAnalysisClick}
          className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-md shadow-indigo-600/20 transition"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          New Analysis
        </button>
      </div>
    </header>
  );
};

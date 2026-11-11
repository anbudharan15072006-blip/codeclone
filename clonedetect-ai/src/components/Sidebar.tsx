import React from 'react';
import { 
  LayoutDashboard, 
  UploadCloud, 
  GitCompare, 
  Code2, 
  History, 
  Settings, 
  HelpCircle,
  Cpu,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { HealthResponse } from '../api';

export type TabType = 
  | 'dashboard' 
  | 'new_analysis' 
  | 'clone_results' 
  | 'code_comparison' 
  | 'history' 
  | 'settings' 
  | 'about';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  health: HealthResponse | null;
  activeProjectName?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  health,
  activeProjectName
}) => {
  const navItems: Array<{ id: TabType; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'new_analysis', label: 'New Analysis', icon: <UploadCloud className="w-5 h-5" /> },
    { id: 'clone_results', label: 'Clone Results', icon: <GitCompare className="w-5 h-5" /> },
    { id: 'code_comparison', label: 'Code Comparison', icon: <Code2 className="w-5 h-5" /> },
    { id: 'history', label: 'Analysis History', icon: <History className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
    { id: 'about', label: 'Help / About', icon: <HelpCircle className="w-5 h-5" /> },
  ];

  const hasGemini = health?.providers.llm.isConfigured;

  return (
    <aside className="w-64 bg-slate-900/95 border-r border-slate-800 flex flex-col justify-between h-screen select-none shrink-0">
      <div>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-bold text-lg">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-slate-100 text-lg tracking-tight flex items-center gap-1.5">
                CloneDetect <span className="text-xs px-1.5 py-0.5 rounded font-mono bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">AI</span>
              </h1>
              <p className="text-[11px] text-slate-400 font-medium leading-tight line-clamp-1">
                Code Clone Detection
              </p>
            </div>
          </div>
          <div className="mt-3 text-[10px] text-slate-500 font-mono tracking-wider uppercase">
            Semantic Embeddings &bull; B.Tech CSE
          </div>
        </div>

        {/* Active Project Pill */}
        {activeProjectName && (
          <div className="px-4 pt-3 pb-1">
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-md p-2 text-xs">
              <span className="text-slate-400 text-[10px] uppercase font-semibold block">Active Project</span>
              <span className="text-indigo-300 font-medium truncate block">{activeProjectName}</span>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <span className={isActive ? 'text-indigo-400' : 'text-slate-400'}>
                  {item.icon}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Provider Status */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
        <div className="text-[11px] text-slate-400 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Embedding Engine:</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
              {health?.providers.embedding.model || 'code-v1'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">LLM Verifier:</span>
            <div className="flex items-center gap-1.5">
              {hasGemini ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Ready
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] text-amber-400 font-medium" title="Configure GEMINI_API_KEY in Secrets">
                  <AlertCircle className="w-3 h-3" /> Unconfigured
                </span>
              )}
            </div>
          </div>

          <div className="pt-2 text-[10px] text-slate-400 border-t border-slate-800/50 flex justify-between">
            <span>Runtime: Node + Python AST</span>
            <span className="font-mono text-emerald-400">v1.0.0</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

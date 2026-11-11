import React from 'react';
import { 
  HelpCircle, 
  GraduationCap, 
  Binary, 
  Cpu, 
  Terminal, 
  BookOpen, 
  Layers, 
  Sparkles,
  GitBranch,
  CheckCircle2
} from 'lucide-react';

export const AboutView: React.FC = () => {
  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      {/* Project Academic Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-7 space-y-3 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
          <GraduationCap className="w-3.5 h-3.5" /> B.Tech Computer Science Engineering &bull; Mini Project
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          LLM-Assisted Code Clone Detection Using Code Embeddings
        </h1>
        <div className="text-sm font-semibold text-indigo-400 font-mono">
          Domain: Artificial Intelligence & Software Engineering
        </div>
        <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
          A hybrid code clone detection platform combining static Abstract Syntax Tree (AST) decomposition, dense code vector embeddings, pairwise mathematical cosine similarity for scalable candidate retrieval, and Large Language Models (LLM) for deep semantic verification.
        </p>
      </div>

      {/* Code Clone Taxonomy Guide */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Binary className="w-4 h-4 text-violet-400" />
          The Four Fundamental Types of Code Clones
        </h2>
        <p className="text-xs text-slate-400">
          In software engineering literature (e.g., Roy &amp; Cordy), code clones are categorized into four distinct levels based on lexical, syntactic, and semantic similarity:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-950/70 border border-emerald-500/30 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-400 font-mono text-sm">Type 1: Exact / Lexical</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 font-mono">Sim &gt; 98%</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Identical code fragments except for variations in whitespace, layout, newlines, comments, and formatting. The abstract syntax tree is 100% congruent.
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 border border-cyan-500/30 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-cyan-400 font-mono text-sm">Type 2: Renamed / Parameterized</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 font-mono">Sim 90 - 98%</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Syntactically identical structure where identifiers (variable names, parameter labels, function names) or literal constants have been substituted or renamed.
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 border border-amber-500/30 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-400 font-mono text-sm">Type 3: Modified / Near-Miss</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono">Sim 80 - 90%</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Syntactically similar code with local additions, statement insertions, deletions, or rearrangements (e.g., additional logging, bounds checking, or alternate loop constructs).
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 border border-violet-500/30 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-violet-400 font-mono text-sm">Type 4: Semantic Clones</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-violet-500/10 text-violet-300 font-mono">LLM Verified</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Syntactically completely different implementations that perform the identical computational task or functional specification (e.g., iterative dynamic programming vs memoized recursion for Fibonacci, or Bubble Sort vs Selection Sort).
            </p>
          </div>
        </div>
      </div>

      {/* Mathematical Cosine Formulation */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          Mathematical Formulation of Cosine Similarity
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          Given two code vector embeddings <span className="font-mono text-cyan-300 font-semibold">A</span> and <span className="font-mono text-cyan-300 font-semibold">B</span> in an <span className="font-mono">n</span>-dimensional vector space, cosine similarity calculates the cosine of the angle between them:
        </p>

        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center font-mono text-sm text-indigo-300 overflow-x-auto">
          similarity(A, B) = cos(&theta;) = (A &bull; B) / (||A|| &times; ||B||) = &sum;(A<sub>i</sub> &times; B<sub>i</sub>) / [&radic;(&sum;A<sub>i</sub><sup>2</sup>) &times; &radic;(&sum;B<sub>i</sub><sup>2</sup>)]
        </div>

        <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
          <li>Handles zero-length vectors safely by returning 0.0 to prevent division by zero.</li>
          <li>Ensures symmetric comparisons: <span className="font-mono">sim(A, B) = sim(B, A)</span> without duplicate pairs.</li>
          <li>Filters candidate pairs <span className="font-mono">i &lt; j</span> exceeding the calibrated threshold before LLM verification.</li>
        </ul>
      </div>

      {/* Local Execution & Windows Run Guide */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Terminal className="w-4 h-4 text-emerald-400" />
          Local Execution Guide (Windows / Linux)
        </h2>

        <div className="space-y-3 text-xs">
          <div>
            <span className="font-semibold text-slate-200 block mb-1">1. Full-Stack Web Application (Node + Express + React):</span>
            <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-slate-300 overflow-x-auto">
{`git clone <repository_url>
npm install
npm run dev`}
            </pre>
            <p className="text-[11px] text-slate-500 mt-1">Runs the dev server on port 3000 with live API endpoints and Python AST integration.</p>
          </div>

          <div>
            <span className="font-semibold text-slate-200 block mb-1">2. Standalone Python FastAPI Backend:</span>
            <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-slate-300 overflow-x-auto">
{`cd backend
python -m venv venv
# On Windows:
venv\\Scripts\\activate
# On Linux / macOS:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000`}
            </pre>
          </div>

          <div>
            <span className="font-semibold text-slate-200 block mb-1">3. Automated Test Suite Execution:</span>
            <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-emerald-400 overflow-x-auto">
{`python3 backend/tests/test_clone_detector.py`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

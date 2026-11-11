import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileCode, 
  Trash2, 
  Sparkles, 
  Play, 
  Sliders, 
  AlertCircle, 
  CheckCircle2, 
  Layers, 
  FileArchive,
  Loader2
} from 'lucide-react';
import { api } from '../api';
import { Project, ProjectFile } from '../../server/types.js';

interface NewAnalysisViewProps {
  onAnalysisComplete: (projectId: string) => void;
  onLoadDemo: () => void;
  isDemoLoading: boolean;
}

export const NewAnalysisView: React.FC<NewAnalysisViewProps> = ({
  onAnalysisComplete,
  onLoadDemo,
  isDemoLoading
}) => {
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [similarityThreshold, setSimilarityThreshold] = useState<number>(0.75);

  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [uploadedProjectFiles, setUploadedProjectFiles] = useState<ProjectFile[]>([]);

  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    
    // Filter supported files (.py, .zip)
    const valid = files.filter(f => {
      const ext = f.name.toLowerCase();
      return ext.endsWith('.py') || ext.endsWith('.zip');
    });

    if (valid.length < files.length) {
      setErrorMessage(`Filtered out unsupported files. Please upload only Python source files (.py) or ZIP archives (.zip).`);
    } else {
      setErrorMessage(null);
    }

    setSelectedFiles(prev => [...prev, ...valid]);
  };

  const handleRemoveSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Upload and create project if not already created
  const handleUploadAndAnalyze = async () => {
    if (!activeProject && !projectName.trim()) {
      setErrorMessage('Please provide a Project Name before starting analysis.');
      return;
    }

    if (selectedFiles.length === 0 && uploadedProjectFiles.length === 0) {
      setErrorMessage('Please select at least one Python file (.py) or ZIP archive (.zip) to upload.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      let project = activeProject;

      // 1. Create project if not exists
      if (!project) {
        setIsUploading(true);
        setAnalysisStep('Initializing project workspace...');
        const res = await api.createProject(projectName.trim(), projectDescription.trim());
        project = res.project;
        setActiveProject(project);
      }

      // 2. Upload files if any selected
      if (selectedFiles.length > 0) {
        setIsUploading(true);
        setAnalysisStep(`Uploading and validating ${selectedFiles.length} file(s)...`);
        const uploadRes = await api.uploadFiles(project.id, selectedFiles);
        setUploadedProjectFiles(uploadRes.files);
        setSelectedFiles([]);
        setIsUploading(false);
      }

      // 3. Start Analysis Pipeline
      setIsAnalyzing(true);
      setAnalysisStep('Step 1/3: Parsing Python AST and extracting function units...');
      
      setTimeout(() => {
        setAnalysisStep('Step 2/3: Generating dense code embedding vectors...');
      }, 1000);

      setTimeout(() => {
        setAnalysisStep('Step 3/3: Computing cosine similarity matrix & candidate pairs...');
      }, 2000);

      const analyzeRes = await api.analyzeProject(project.id, similarityThreshold);

      setIsAnalyzing(false);
      setAnalysisStep('');
      setSuccessMessage(analyzeRes.message);

      // Navigate to results
      setTimeout(() => {
        onAnalysisComplete(project!.id);
      }, 600);

    } catch (err: any) {
      setIsUploading(false);
      setIsAnalyzing(false);
      setAnalysisStep('');
      setErrorMessage(err.message || 'Analysis pipeline encountered an error.');
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      {/* View Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <UploadCloud className="w-6 h-6 text-indigo-400" />
          New Code Clone Analysis
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure project parameters, upload Python source files or ZIP packages, and trigger semantic clone detection.
        </p>
      </div>

      {/* Error or Success Alerts */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Configuration Error</div>
            <div className="text-xs text-rose-200 mt-0.5">{errorMessage}</div>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Success</div>
            <div className="text-xs text-emerald-200 mt-0.5">{successMessage}</div>
          </div>
        </div>
      )}

      {/* Form Workspace */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-7 space-y-6 shadow-sm">
        {/* Project Name & Description */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Project Title *
            </label>
            <input
              type="text"
              placeholder="e.g., Sorting Algorithms Comparison"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm text-slate-100 placeholder-slate-600 transition outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Description (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Python academic benchmark suite testing Type 1-4 clones"
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm text-slate-100 placeholder-slate-600 transition outline-none"
            />
          </div>
        </div>

        {/* Drag & Drop Upload Dropzone */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Upload Source Code Files
          </label>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-800 hover:border-indigo-500/60 bg-slate-950/50 hover:bg-slate-950 rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 group"
          >
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center group-hover:scale-105 transition">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-200">
                Click to browse files or drag and drop
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports individual Python files (<code className="text-indigo-400 font-mono">.py</code>) or full project archives (<code className="text-indigo-400 font-mono">.zip</code>) up to 50MB.
              </p>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              multiple
              accept=".py,.zip"
              className="hidden"
            />
          </div>
        </div>

        {/* Selected Files Preview List */}
        {selectedFiles.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span>Selected Files ({selectedFiles.length})</span>
              <span>Total Size: {formatBytes(selectedFiles.reduce((acc, f) => acc + f.size, 0))}</span>
            </div>

            <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
              {selectedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-xl text-xs"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    {file.name.endsWith('.zip') ? (
                      <FileArchive className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <FileCode className="w-4 h-4 text-indigo-400 shrink-0" />
                    )}
                    <span className="font-mono text-slate-200 truncate">{file.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">({formatBytes(file.size)})</span>
                  </div>

                  <button
                    onClick={() => handleRemoveSelectedFile(idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition"
                    title="Remove file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Parameters: Cosine Similarity Threshold */}
        <div className="pt-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              Embedding Cosine Similarity Threshold
            </label>
            <span className="font-mono text-sm font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/30">
              {similarityThreshold.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0.50"
            max="0.95"
            step="0.01"
            value={similarityThreshold}
            onChange={(e) => setSimilarityThreshold(parseFloat(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer h-2 bg-slate-950 rounded-lg"
          />
          <div className="flex justify-between text-[11px] text-slate-500 font-mono mt-1">
            <span>0.50 (High Recall / Broad Candidates)</span>
            <span>0.75 (Recommended Default)</span>
            <span>0.95 (High Precision / Near Identical)</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Note: The cosine similarity threshold calibrates candidate generation. Candidate pairs exceeding this threshold will be categorized and made available for LLM semantic verification.
          </p>
        </div>

        {/* Action Controls */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            onClick={onLoadDemo}
            disabled={isDemoLoading || isAnalyzing || isUploading}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            {isDemoLoading ? 'Loading Benchmark...' : 'Load Academic Benchmark Suite'}
          </button>

          <button
            onClick={handleUploadAndAnalyze}
            disabled={isAnalyzing || isUploading || (!projectName.trim() && !activeProject)}
            className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAnalyzing || isUploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>{analysisStep || 'Processing...'}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Start Clone Detection
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

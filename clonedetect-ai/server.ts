import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import JSZip from 'jszip';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

import { storage } from './server/storage.js';
import { parserService } from './server/parser_service.js';
import { embeddingService } from './server/embedding_service.js';
import { llmVerifier } from './server/llm_verifier.js';
import { BENCHMARK_FILES } from './server/benchmark_data.js';
import { ProjectFile, AnalysisRun } from './server/types.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Multer upload config for memory storage (max 50MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 100
  }
});

// ==========================================
// API Endpoints
// ==========================================

// 1. Health & Configuration Status
app.get('/api/health', (req, res) => {
  const embStatus = embeddingService.getStatus();
  const llmStatus = llmVerifier.getStatus();

  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    title: 'CloneDetect AI - LLM-Assisted Code Clone Detection Using Code Embeddings',
    providers: {
      embedding: embStatus,
      llm: llmStatus
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      pythonAvailable: true
    }
  });
});

// 2. Projects CRUD
app.get('/api/projects', (req, res) => {
  try {
    const projects = storage.getAllProjects();
    res.json({ projects });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'Project name is required and cannot be empty.' });
    }
    const project = storage.createProject(name.trim(), description);
    res.status(201).json({ project });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects/:id', (req, res) => {
  try {
    const project = storage.getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    const files = storage.getProjectFiles(project.id);
    const codeUnits = storage.getCodeUnits(project.id);
    const clonePairs = storage.getClonePairs(project.id);
    const latestAnalysis = storage.getLatestAnalysis(project.id);

    res.json({
      project,
      files,
      codeUnitCount: codeUnits.length,
      clonePairCount: clonePairs.length,
      latestAnalysis
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', (req, res) => {
  try {
    const success = storage.deleteProject(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    res.json({ success: true, message: 'Project deleted successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. File & ZIP Upload
app.post('/api/projects/:id/upload', upload.array('files'), async (req, res) => {
  try {
    const projectId = req.params.id;
    const project = storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const uploadedFiles = req.files as Express.Multer.File[];
    if (!uploadedFiles || uploadedFiles.length === 0) {
      return res.status(400).json({ error: 'No files provided for upload.' });
    }

    const newProjectFiles: ProjectFile[] = [];
    const ignoredPatterns = ['node_modules', '.git', '__pycache__', '.venv', 'dist', 'build', '.idea', '.vscode'];

    for (const file of uploadedFiles) {
      const originalName = file.originalname || 'unknown';
      const ext = path.extname(originalName).toLowerCase();

      // Guard: reject path traversal in filenames
      if (originalName.includes('..') || path.isAbsolute(originalName)) {
        continue;
      }

      if (ext === '.zip') {
        // Extract ZIP archive
        try {
          const zip = await JSZip.loadAsync(file.buffer);
          for (const [entryPath, zipEntry] of Object.entries(zip.files)) {
            if (zipEntry.dir) continue;

            // Security: Prevent path traversal
            if (entryPath.includes('..') || path.isAbsolute(entryPath)) {
              continue;
            }

            // Filter out ignored build/meta dirs
            if (ignoredPatterns.some(p => entryPath.includes(p))) {
              continue;
            }

            // Only extract Python files initially
            if (!entryPath.endsWith('.py')) {
              continue;
            }

            const content = await zipEntry.async('string');
            const cleanFileName = path.basename(entryPath);

            newProjectFiles.push({
              id: 'file_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now(),
              projectId,
              fileName: cleanFileName,
              filePath: entryPath,
              fileSize: Buffer.byteLength(content, 'utf-8'),
              content,
              language: 'python',
              status: 'pending'
            });
          }
        } catch (zipErr: any) {
          return res.status(400).json({
            error: `Failed to read ZIP archive '${originalName}': ${zipErr.message}`
          });
        }
      } else if (ext === '.py') {
        // Individual Python file
        const content = file.buffer.toString('utf-8');
        newProjectFiles.push({
          id: 'file_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now(),
          projectId,
          fileName: path.basename(originalName),
          filePath: originalName,
          fileSize: file.size,
          content,
          language: 'python',
          status: 'pending'
        });
      }
      // Non-supported extensions ignored safely
    }

    if (newProjectFiles.length === 0) {
      return res.status(400).json({
        error: 'No valid Python (.py) source files found in the uploaded files or ZIP archive.'
      });
    }

    storage.addProjectFiles(projectId, newProjectFiles);
    const allFiles = storage.getProjectFiles(projectId);

    res.json({
      success: true,
      message: `Successfully uploaded ${newProjectFiles.length} file(s).`,
      uploadedCount: newProjectFiles.length,
      totalFiles: allFiles.length,
      files: allFiles
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'File upload failed.' });
  }
});

// Remove individual file from project
app.delete('/api/projects/:id/files/:fileId', (req, res) => {
  try {
    const { id, fileId } = req.params;
    storage.removeProjectFile(id, fileId);
    res.json({ success: true, message: 'File removed.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Code Parsing, Embedding Generation & Clone Detection
app.post('/api/projects/:id/analyze', async (req, res) => {
  const projectId = req.params.id;
  const project = storage.getProject(projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  const files = storage.getProjectFiles(projectId);
  if (files.length === 0) {
    return res.status(400).json({ error: 'Cannot analyze project with no uploaded files.' });
  }

  const threshold = req.body.similarityThreshold ? Math.max(0.1, Math.min(1.0, parseFloat(req.body.similarityThreshold))) : 0.75;
  const startedAt = new Date().toISOString();

  const analysisId = 'analysis_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
  let analysisRun: AnalysisRun = {
    id: analysisId,
    projectId,
    status: 'running',
    similarityThreshold: threshold,
    filesScanned: 0,
    filesSkipped: 0,
    functionsExtracted: 0,
    candidatePairsFound: 0,
    pairsVerifiedByLLM: 0,
    confirmedSemanticClones: 0,
    embeddingProvider: embeddingService.getStatus().provider,
    startedAt
  };

  storage.addAnalysis(analysisRun);

  try {
    // Step 1: Parse Python AST for all files
    const allCodeUnits = [];
    const updatedFiles: ProjectFile[] = [];
    let skippedCount = 0;

    for (const file of files) {
      const parseResult = parserService.parsePythonFile(file);
      const updatedFile: ProjectFile = {
        ...file,
        status: parseResult.status,
        errorMessage: parseResult.errorMessage
      };
      updatedFiles.push(updatedFile);

      if (parseResult.status === 'parsed') {
        allCodeUnits.push(...parseResult.codeUnits);
      } else {
        skippedCount++;
      }
    }

    storage.setProjectFiles(projectId, updatedFiles);

    if (allCodeUnits.length === 0) {
      analysisRun = {
        ...analysisRun,
        status: 'completed',
        completedAt: new Date().toISOString(),
        filesScanned: files.length,
        filesSkipped: skippedCount,
        functionsExtracted: 0,
        candidatePairsFound: 0,
        errorMessage: 'No extractable Python functions or methods found in the uploaded files.'
      };
      storage.addAnalysis(analysisRun);
      return res.json({
        success: true,
        message: 'No functions found to analyze.',
        analysis: analysisRun,
        codeUnits: [],
        clonePairs: []
      });
    }

    // Step 2: Generate code embeddings for each extracted function
    const embeddingMap = await embeddingService.generateBatchEmbeddings(allCodeUnits);
    for (const unit of allCodeUnits) {
      const emb = embeddingMap.get(unit.id);
      if (emb) {
        unit.embeddingVector = emb.vector;
        unit.embeddingProvider = emb.provider;
      }
    }

    storage.setCodeUnits(projectId, allCodeUnits);

    // Step 3: Compute pairwise mathematical cosine similarity and detect clone pairs
    const detectedPairs = embeddingService.detectClonePairs(allCodeUnits, threshold, projectId);
    storage.setClonePairs(projectId, detectedPairs);

    // Update analysis run metrics
    analysisRun = {
      ...analysisRun,
      status: 'completed',
      completedAt: new Date().toISOString(),
      filesScanned: files.length,
      filesSkipped: skippedCount,
      functionsExtracted: allCodeUnits.length,
      candidatePairsFound: detectedPairs.length,
      embeddingProvider: allCodeUnits[0]?.embeddingProvider || embeddingService.getStatus().provider
    };

    storage.addAnalysis(analysisRun);

    res.json({
      success: true,
      message: `Analysis completed: extracted ${allCodeUnits.length} function(s), discovered ${detectedPairs.length} candidate clone pair(s).`,
      analysis: analysisRun,
      codeUnits: allCodeUnits,
      clonePairs: detectedPairs
    });
  } catch (err: any) {
    analysisRun = {
      ...analysisRun,
      status: 'failed',
      completedAt: new Date().toISOString(),
      errorMessage: err.message || 'Analysis pipeline failed.'
    };
    storage.addAnalysis(analysisRun);
    res.status(500).json({ error: err.message || 'Analysis failed.' });
  }
});

// 5. Clone Results
app.get('/api/projects/:id/results', (req, res) => {
  try {
    const projectId = req.params.id;
    const project = storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const files = storage.getProjectFiles(projectId);
    const codeUnits = storage.getCodeUnits(projectId);
    const clonePairs = storage.getClonePairs(projectId);
    const analysis = storage.getLatestAnalysis(projectId);

    // Compute live stats
    const pairsVerifiedByLLM = clonePairs.filter(p => p.verificationStatus !== 'unverified').length;
    const confirmedSemanticClones = clonePairs.filter(p => p.verificationStatus === 'verified_clone').length;

    res.json({
      project,
      analysis: analysis || null,
      stats: {
        filesScanned: files.length,
        filesSkipped: files.filter(f => f.status === 'skipped' || f.status === 'error').length,
        functionsExtracted: codeUnits.length,
        candidatePairsFound: clonePairs.length,
        pairsVerifiedByLLM,
        confirmedSemanticClones
      },
      files,
      codeUnits,
      clonePairs
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Single Clone Pair Details
app.get('/api/clones/:cloneId', (req, res) => {
  try {
    const pair = storage.getClonePair(req.params.cloneId);
    if (!pair) {
      return res.status(404).json({ error: 'Clone candidate pair not found.' });
    }
    res.json({ pair });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Verify Clone Pair with LLM (Module 5)
app.post('/api/clones/:cloneId/verify', async (req, res) => {
  try {
    const pair = storage.getClonePair(req.params.cloneId);
    if (!pair) {
      return res.status(404).json({ error: 'Clone candidate pair not found.' });
    }

    const result = await llmVerifier.verifyClonePair(pair);

    if (!result.success || !result.verification) {
      return res.status(400).json({
        success: false,
        error: result.error || 'LLM verification is unavailable. Configure the backend LLM provider to enable semantic verification.'
      });
    }

    const verification = result.verification;
    const updatedStatus = verification.isSemanticClone ? 'verified_clone' : 'verified_not_clone';

    const updatedPair = storage.updateClonePair(pair.id, {
      verificationStatus: updatedStatus,
      llmVerification: verification,
      cloneType: verification.potentialCloneType
    });

    res.json({
      success: true,
      pair: updatedPair,
      verification
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'LLM verification request failed.' });
  }
});

// 8. User Review of Clone Pair
app.post('/api/clones/:cloneId/review', (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be pending, accepted, or rejected.' });
    }
    const updatedPair = storage.updateClonePair(req.params.cloneId, {
      reviewedStatus: status
    });
    if (!updatedPair) {
      return res.status(404).json({ error: 'Clone pair not found.' });
    }
    res.json({ success: true, pair: updatedPair });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Analysis History
app.get('/api/projects/:id/history', (req, res) => {
  try {
    const analyses = storage.getProjectAnalyses(req.params.id);
    res.json({ analyses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. CSV Export
app.get('/api/projects/:id/export', (req, res) => {
  try {
    const projectId = req.params.id;
    const project = storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const clonePairs = storage.getClonePairs(projectId);

    // CSV Headers
    const headers = [
      'Pair ID',
      'Function A',
      'File A',
      'Lines A',
      'Function B',
      'File B',
      'Lines B',
      'Cosine Similarity',
      'Clone Category',
      'LLM Verified',
      'LLM Result',
      'LLM Confidence',
      'Review Status'
    ];

    const escapeCsv = (str: any) => {
      const s = String(str ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = clonePairs.map(p => [
      escapeCsv(p.id),
      escapeCsv(p.codeUnitA.functionName),
      escapeCsv(p.codeUnitA.fileName),
      escapeCsv(`${p.codeUnitA.startLine}-${p.codeUnitA.endLine}`),
      escapeCsv(p.codeUnitB.functionName),
      escapeCsv(p.codeUnitB.fileName),
      escapeCsv(`${p.codeUnitB.startLine}-${p.codeUnitB.endLine}`),
      escapeCsv(p.similarityScore.toFixed(4)),
      escapeCsv(p.cloneType),
      escapeCsv(p.verificationStatus !== 'unverified' ? 'Yes' : 'No'),
      escapeCsv(p.llmVerification ? (p.llmVerification.isSemanticClone ? 'Semantic Clone' : 'Not a Clone') : 'Unverified'),
      escapeCsv(p.llmVerification ? p.llmVerification.confidence.toFixed(2) : 'N/A'),
      escapeCsv(p.reviewedStatus || 'pending')
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${project.name.replace(/\W+/g, '_')}_clone_results.csv"`);
    res.send(csvContent);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Demo Mode - Load Benchmark Suite (Section 16)
app.post('/api/demo/load', (req, res) => {
  try {
    const projectName = 'Academic Benchmark Sample Project (Demo Suite)';
    const description = 'Demonstration project preloaded with standard computer science algorithms to evaluate Type 1, 2, 3, 4 code clone detection.';
    
    const project = storage.createProject(projectName, description);
    const demoFiles: ProjectFile[] = BENCHMARK_FILES.map(f => ({
      id: 'file_demo_' + Math.random().toString(36).substring(2, 9),
      projectId: project.id,
      fileName: f.fileName,
      filePath: f.fileName,
      fileSize: Buffer.byteLength(f.content, 'utf-8'),
      content: f.content,
      language: 'python',
      status: 'pending'
    }));

    storage.setProjectFiles(project.id, demoFiles);

    res.json({
      success: true,
      message: 'Benchmark sample project loaded successfully.',
      project,
      files: demoFiles
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// Frontend Serving & Vite Integration
// ==========================================
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CloneDetect AI] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[CloneDetect AI] Failed to start server:', err);
  process.exit(1);
});

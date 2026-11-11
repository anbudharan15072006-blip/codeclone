import fs from 'fs';
import path from 'path';
import { Project, ProjectFile, CodeUnit, ClonePair, AnalysisRun } from './types.js';

interface DatabaseSchema {
  projects: Record<string, Project>;
  files: Record<string, ProjectFile[]>; // projectId -> files
  codeUnits: Record<string, CodeUnit[]>; // projectId -> codeUnits
  clonePairs: Record<string, ClonePair[]>; // projectId -> clonePairs
  analyses: Record<string, AnalysisRun[]>; // projectId -> analyses
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

class StorageManager {
  private db: DatabaseSchema = {
    projects: {},
    files: {},
    codeUnits: {},
    clonePairs: {},
    analyses: {}
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.db = JSON.parse(raw);
        // Deduplicate analyses if any duplicate IDs exist from previous runs
        if (this.db.analyses) {
          for (const pId in this.db.analyses) {
            const seen = new Set<string>();
            this.db.analyses[pId] = this.db.analyses[pId].filter(a => {
              if (seen.has(a.id)) return false;
              seen.add(a.id);
              return true;
            });
          }
        }
      } else {
        this.save();
      }
    } catch (err) {
      console.warn('Failed to load db.json, using in-memory state:', err);
    }
  }

  private save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.db, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Failed to save db.json:', err);
    }
  }

  // Projects
  createProject(name: string, description?: string): Project {
    const id = 'proj_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
    const now = new Date().toISOString();
    const project: Project = {
      id,
      name,
      description: description || '',
      createdAt: now,
      updatedAt: now
    };
    this.db.projects[id] = project;
    this.db.files[id] = [];
    this.db.codeUnits[id] = [];
    this.db.clonePairs[id] = [];
    this.db.analyses[id] = [];
    this.save();
    return project;
  }

  getProject(id: string): Project | undefined {
    return this.db.projects[id];
  }

  getAllProjects(): Project[] {
    return Object.values(this.db.projects).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  deleteProject(id: string): boolean {
    if (this.db.projects[id]) {
      delete this.db.projects[id];
      delete this.db.files[id];
      delete this.db.codeUnits[id];
      delete this.db.clonePairs[id];
      delete this.db.analyses[id];
      this.save();
      return true;
    }
    return false;
  }

  // Files
  setProjectFiles(projectId: string, files: ProjectFile[]) {
    this.db.files[projectId] = files;
    this.save();
  }

  getProjectFiles(projectId: string): ProjectFile[] {
    return this.db.files[projectId] || [];
  }

  addProjectFiles(projectId: string, files: ProjectFile[]) {
    const existing = this.db.files[projectId] || [];
    this.db.files[projectId] = [...existing, ...files];
    this.save();
  }

  removeProjectFile(projectId: string, fileId: string) {
    const files = this.db.files[projectId] || [];
    this.db.files[projectId] = files.filter(f => f.id !== fileId);
    this.save();
  }

  // Code Units
  setCodeUnits(projectId: string, units: CodeUnit[]) {
    this.db.codeUnits[projectId] = units;
    this.save();
  }

  getCodeUnits(projectId: string): CodeUnit[] {
    return this.db.codeUnits[projectId] || [];
  }

  // Clone Pairs
  setClonePairs(projectId: string, pairs: ClonePair[]) {
    this.db.clonePairs[projectId] = pairs;
    this.save();
  }

  getClonePairs(projectId: string): ClonePair[] {
    return this.db.clonePairs[projectId] || [];
  }

  getClonePair(cloneId: string): ClonePair | undefined {
    for (const projectId in this.db.clonePairs) {
      const pair = this.db.clonePairs[projectId].find(p => p.id === cloneId);
      if (pair) return pair;
    }
    return undefined;
  }

  updateClonePair(cloneId: string, updates: Partial<ClonePair>): ClonePair | undefined {
    for (const projectId in this.db.clonePairs) {
      const index = this.db.clonePairs[projectId].findIndex(p => p.id === cloneId);
      if (index !== -1) {
        const updated = { ...this.db.clonePairs[projectId][index], ...updates };
        this.db.clonePairs[projectId][index] = updated;
        this.save();
        return updated;
      }
    }
    return undefined;
  }

  // Analyses
  addAnalysis(analysis: AnalysisRun) {
    if (!this.db.analyses[analysis.projectId]) {
      this.db.analyses[analysis.projectId] = [];
    }
    const existingIndex = this.db.analyses[analysis.projectId].findIndex(a => a.id === analysis.id);
    if (existingIndex !== -1) {
      this.db.analyses[analysis.projectId][existingIndex] = analysis;
    } else {
      this.db.analyses[analysis.projectId].unshift(analysis);
    }
    this.save();
  }

  getLatestAnalysis(projectId: string): AnalysisRun | undefined {
    const list = this.db.analyses[projectId] || [];
    return list[0];
  }

  getProjectAnalyses(projectId: string): AnalysisRun[] {
    return this.db.analyses[projectId] || [];
  }

  getAllAnalyses(): AnalysisRun[] {
    const all: AnalysisRun[] = [];
    const seen = new Set<string>();
    for (const pId in this.db.analyses) {
      for (const a of this.db.analyses[pId]) {
        if (!seen.has(a.id)) {
          seen.add(a.id);
          all.push(a);
        }
      }
    }
    return all.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }
}

export const storage = new StorageManager();

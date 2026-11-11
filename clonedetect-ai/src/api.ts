import { Project, ProjectFile, CodeUnit, ClonePair, AnalysisRun, AnalysisResultsResponse } from '../server/types.js';

const API_BASE = '/api';

export interface HealthResponse {
  status: string;
  timestamp: string;
  version: string;
  title: string;
  providers: {
    embedding: {
      isConfigured: boolean;
      provider: string;
      model: string;
    };
    llm: {
      isConfigured: boolean;
      model: string;
      message: string;
    };
  };
  system: {
    nodeVersion: string;
    platform: string;
    pythonAvailable: boolean;
  };
}

export const api = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Failed to fetch health status');
    return res.json();
  },

  async getProjects(): Promise<{ projects: Project[] }> {
    const res = await fetch(`${API_BASE}/projects`);
    if (!res.ok) throw new Error('Failed to fetch projects');
    return res.json();
  },

  async createProject(name: string, description?: string): Promise<{ project: Project }> {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create project');
    }
    return res.json();
  },

  async getProject(id: string): Promise<{
    project: Project;
    files: ProjectFile[];
    codeUnitCount: number;
    clonePairCount: number;
    latestAnalysis?: AnalysisRun;
  }> {
    const res = await fetch(`${API_BASE}/projects/${id}`);
    if (!res.ok) throw new Error('Failed to fetch project');
    return res.json();
  },

  async deleteProject(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete project');
    return res.json();
  },

  async uploadFiles(projectId: string, files: File[]): Promise<{
    success: boolean;
    message: string;
    uploadedCount: number;
    totalFiles: number;
    files: ProjectFile[];
  }> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }

    const res = await fetch(`${API_BASE}/projects/${projectId}/upload`, {
      method: 'POST',
      body: formData
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Upload failed');
    }
    return res.json();
  },

  async removeFile(projectId: string, fileId: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/files/${fileId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to remove file');
    return res.json();
  },

  async analyzeProject(projectId: string, similarityThreshold: number = 0.75): Promise<{
    success: boolean;
    message: string;
    analysis: AnalysisRun;
    codeUnits: CodeUnit[];
    clonePairs: ClonePair[];
  }> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ similarityThreshold })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Analysis failed');
    }
    return res.json();
  },

  async getResults(projectId: string): Promise<AnalysisResultsResponse & {
    stats: {
      filesScanned: number;
      filesSkipped: number;
      functionsExtracted: number;
      candidatePairsFound: number;
      pairsVerifiedByLLM: number;
      confirmedSemanticClones: number;
    };
  }> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/results`);
    if (!res.ok) throw new Error('Failed to fetch results');
    return res.json();
  },

  async getClonePair(cloneId: string): Promise<{ pair: ClonePair }> {
    const res = await fetch(`${API_BASE}/clones/${cloneId}`);
    if (!res.ok) throw new Error('Failed to fetch clone pair');
    return res.json();
  },

  async verifyClonePair(cloneId: string): Promise<{
    success: boolean;
    pair: ClonePair;
    error?: string;
  }> {
    const res = await fetch(`${API_BASE}/clones/${cloneId}/verify`, {
      method: 'POST'
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'LLM verification failed');
    }
    return data;
  },

  async reviewClonePair(cloneId: string, status: 'accepted' | 'rejected' | 'pending'): Promise<{
    success: boolean;
    pair: ClonePair;
  }> {
    const res = await fetch(`${API_BASE}/clones/${cloneId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error('Failed to update review status');
    return res.json();
  },

  async getProjectHistory(projectId: string): Promise<{ analyses: AnalysisRun[] }> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/history`);
    if (!res.ok) throw new Error('Failed to fetch project history');
    return res.json();
  },

  async loadDemoProject(): Promise<{
    success: boolean;
    message: string;
    project: Project;
    files: ProjectFile[];
  }> {
    const res = await fetch(`${API_BASE}/demo/load`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('Failed to load demo project');
    return res.json();
  },

  getExportUrl(projectId: string): string {
    return `${API_BASE}/projects/${projectId}/export`;
  }
};

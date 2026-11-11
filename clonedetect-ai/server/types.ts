export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  content: string;
  language: string;
  status: 'pending' | 'parsed' | 'error' | 'skipped';
  errorMessage?: string;
}

export interface CodeUnit {
  id: string;
  projectId: string;
  fileId: string;
  fileName: string;
  functionName: string;
  rawName: string;
  className?: string | null;
  startLine: number;
  endLine: number;
  lineCount: number;
  isAsync: boolean;
  args: string[];
  docstring: string;
  sourceCode: string;
  normalizedCode: string;
  astStructure?: string;
  embeddingVector?: number[];
  embeddingProvider?: string;
}

export type CloneCategory = 
  | 'Type 1' // Exact clone (ignoring whitespace, comments)
  | 'Type 2' // Parameter/variable renamed clone
  | 'Type 3' // Near-miss clone (statement additions/deletions)
  | 'Type 4' // Semantic clone (different syntax, same functionality)
  | 'Uncertain / Requires Review'
  | 'Not a Clone';

export interface LLMVerification {
  isSemanticClone: boolean;
  confidence: number; // 0.0 - 1.0 (labeled as estimate)
  explanation: string;
  differences: string[];
  potentialCloneType: CloneCategory;
  verifiedAt: string;
  provider: string;
  model: string;
}

export interface ClonePair {
  id: string;
  projectId: string;
  codeUnitAId: string;
  codeUnitBId: string;
  codeUnitA: CodeUnit;
  codeUnitB: CodeUnit;
  similarityScore: number; // 0.0 - 1.0
  cloneType: CloneCategory;
  lexicalSimilarity?: number;
  structuralSimilarity?: number;
  verificationStatus: 'unverified' | 'verified_clone' | 'verified_not_clone' | 'verification_failed';
  llmVerification?: LLMVerification | null;
  reviewedStatus?: 'pending' | 'accepted' | 'rejected';
}

export interface AnalysisRun {
  id: string;
  projectId: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  similarityThreshold: number;
  filesScanned: number;
  filesSkipped: number;
  functionsExtracted: number;
  candidatePairsFound: number;
  pairsVerifiedByLLM: number;
  confirmedSemanticClones: number;
  embeddingProvider: string;
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
}

export interface AnalysisResultsResponse {
  project: Project;
  analysis: AnalysisRun;
  files: ProjectFile[];
  codeUnits: CodeUnit[];
  clonePairs: ClonePair[];
}

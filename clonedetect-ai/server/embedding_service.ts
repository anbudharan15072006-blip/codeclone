import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import { CodeUnit, ClonePair, CloneCategory } from './types.js';

export class EmbeddingService {
  private ai: GoogleGenAI | null = null;
  private cache: Map<string, number[]> = new Map();
  private isConfigured: boolean = false;

  constructor() {
    this.initGemini();
  }

  private initGemini() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim().length > 5) {
      try {
        this.ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build'
            }
          }
        });
        this.isConfigured = true;
      } catch (err) {
        console.warn('Failed to initialize GoogleGenAI client:', err);
        this.ai = null;
        this.isConfigured = false;
      }
    } else {
      this.isConfigured = false;
    }
  }

  public getStatus() {
    return {
      isConfigured: this.isConfigured,
      provider: this.isConfigured ? 'gemini-embedding-2-preview' : 'Deterministic Code AST-Token Embeddings (Local Fallback)',
      model: this.isConfigured ? 'gemini-embedding-2-preview' : 'code-ast-token-v1'
    };
  }

  /**
   * Generates a code embedding vector for a given snippet.
   * If Gemini API is active, calls gemini-embedding-2-preview.
   * Otherwise, computes an authentic deterministic AST/token feature vector.
   */
  public async generateEmbedding(codeUnit: CodeUnit): Promise<{ vector: number[]; provider: string }> {
    const snippet = codeUnit.sourceCode;
    const cacheKey = crypto.createHash('sha256').update(snippet).digest('hex');

    if (this.cache.has(cacheKey)) {
      return {
        vector: this.cache.get(cacheKey)!,
        provider: this.isConfigured ? 'gemini-embedding-2-preview (cached)' : 'Deterministic AST-Token (cached)'
      };
    }

    if (this.isConfigured && this.ai) {
      try {
        const response = await this.ai.models.embedContent({
          model: 'gemini-embedding-2-preview',
          contents: snippet
        });

        // The response format from embedContent can have embedding or embeddings array
        let values: number[] | undefined;
        if ((response as any).embedding?.values) {
          values = (response as any).embedding.values;
        } else if ((response as any).embeddings?.[0]?.values) {
          values = (response as any).embeddings[0].values;
        }

        if (values && Array.isArray(values) && values.length > 0) {
          // Verify numeric and finite
          const isValid = values.every(v => typeof v === 'number' && Number.isFinite(v));
          if (isValid) {
            const normalized = this.l2Normalize(values);
            this.cache.set(cacheKey, normalized);
            return {
              vector: normalized,
              provider: 'gemini-embedding-2-preview'
            };
          }
        }
      } catch (err) {
        console.warn('Gemini embedding API call failed, falling back to deterministic code vectorizer:', err);
      }
    }

    // Deterministic semantic code feature vector
    const fallbackVector = this.computeDeterministicCodeVector(codeUnit);
    this.cache.set(cacheKey, fallbackVector);
    return {
      vector: fallbackVector,
      provider: 'Deterministic AST-Token Vectorizer (Normalized 128-dim)'
    };
  }

  /**
   * Generates embeddings for all code units in parallel batches
   */
  public async generateBatchEmbeddings(codeUnits: CodeUnit[]): Promise<Map<string, { vector: number[]; provider: string }>> {
    const results = new Map<string, { vector: number[]; provider: string }>();

    // Process with concurrency limit of 5
    const batchSize = 5;
    for (let i = 0; i < codeUnits.length; i += batchSize) {
      const chunk = codeUnits.slice(i, i + batchSize);
      await Promise.all(
        chunk.map(async (unit) => {
          const emb = await this.generateEmbedding(unit);
          results.set(unit.id, emb);
        })
      );
    }

    return results;
  }

  /**
   * Mathematical Cosine Similarity:
   * similarity(A, B) = dot(A, B) / (norm(A) * norm(B))
   */
  public calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
    if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) {
      return 0.0;
    }

    if (vecA.length !== vecB.length) {
      // Dimension mismatch
      return 0.0;
    }

    let dotProduct = 0.0;
    let normASq = 0.0;
    let normBSq = 0.0;

    for (let i = 0; i < vecA.length; i++) {
      const a = vecA[i];
      const b = vecB[i];
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        return 0.0;
      }
      dotProduct += a * b;
      normASq += a * a;
      normBSq += b * b;
    }

    const normA = Math.sqrt(normASq);
    const normB = Math.sqrt(normBSq);

    if (normA === 0 || normB === 0) {
      return 0.0;
    }

    const similarity = dotProduct / (normA * normB);
    // Clamp to [0, 1] for code similarity
    return Math.max(0.0, Math.min(1.0, similarity));
  }

  /**
   * Detects clone candidate pairs among code units above the given similarity threshold.
   * Ensures distinct pairs only (A != B) and avoids duplicate pairs (A-B and B-A).
   */
  public detectClonePairs(
    codeUnits: CodeUnit[],
    threshold: number = 0.75,
    projectId: string
  ): ClonePair[] {
    const pairs: ClonePair[] = [];

    // O(N^2) comparison for pairs i < j
    for (let i = 0; i < codeUnits.length; i++) {
      for (let j = i + 1; j < codeUnits.length; j++) {
        const unitA = codeUnits[i];
        const unitB = codeUnits[j];

        if (!unitA.embeddingVector || !unitB.embeddingVector) {
          continue;
        }

        const sim = this.calculateCosineSimilarity(unitA.embeddingVector, unitB.embeddingVector);

        if (sim >= threshold) {
          const preliminaryType = this.classifyCloneType(unitA, unitB, sim);
          const lexicalSim = this.calculateLexicalSimilarity(unitA.normalizedCode, unitB.normalizedCode);

          pairs.push({
            id: `clone_${unitA.id}_${unitB.id}`,
            projectId,
            codeUnitAId: unitA.id,
            codeUnitBId: unitB.id,
            codeUnitA: unitA,
            codeUnitB: unitB,
            similarityScore: Number(sim.toFixed(4)),
            lexicalSimilarity: Number(lexicalSim.toFixed(4)),
            cloneType: preliminaryType,
            verificationStatus: 'unverified',
            reviewedStatus: 'pending'
          });
        }
      }
    }

    // Sort by descending similarity score
    return pairs.sort((a, b) => b.similarityScore - a.similarityScore);
  }

  /**
   * Clone category heuristic classification
   */
  private classifyCloneType(a: CodeUnit, b: CodeUnit, sim: number): CloneCategory {
    // Type 1: Identical code apart from formatting, whitespace, or comments
    const normA = a.normalizedCode.replace(/\s+/g, ' ').trim();
    const normB = b.normalizedCode.replace(/\s+/g, ' ').trim();

    if (normA === normB || sim >= 0.985) {
      return 'Type 1';
    }

    // Type 2: Syntactically identical with renamed identifiers / parameters
    if (a.astStructure && b.astStructure) {
      const astNormalizedA = this.normalizeAstStructure(a.astStructure);
      const astNormalizedB = this.normalizeAstStructure(b.astStructure);
      if (astNormalizedA === astNormalizedB || (sim >= 0.92 && Math.abs(a.lineCount - b.lineCount) <= 2)) {
        return 'Type 2';
      }
    }

    // Type 3: Statement insertion/deletion/modification
    if (sim >= 0.82) {
      return 'Type 3';
    }

    // Type 4: Semantic clone (high embedding similarity or functional similarity)
    if (sim >= 0.72) {
      return 'Type 4';
    }

    return 'Uncertain / Requires Review';
  }

  private normalizeAstStructure(astDump: string): string {
    // Replace variable names and constants in AST dump
    return astDump
      .replace(/id='[a-zA-Z0-9_]+'/g, "id='__ID__'")
      .replace(/name='[a-zA-Z0-9_]+'/g, "name='__NAME__'")
      .replace(/value=[0-9.]+/g, "value=__NUM__");
  }

  private calculateLexicalSimilarity(strA: string, strB: string): number {
    const tokensA = new Set(strA.toLowerCase().split(/\W+/).filter(Boolean));
    const tokensB = new Set(strB.toLowerCase().split(/\W+/).filter(Boolean));
    if (tokensA.size === 0 || tokensB.size === 0) return 0;

    let intersection = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) intersection++;
    }
    const union = new Set([...tokensA, ...tokensB]).size;
    return union === 0 ? 0 : intersection / union;
  }

  private l2Normalize(vec: number[]): number[] {
    let sumSq = 0;
    for (const val of vec) sumSq += val * val;
    const norm = Math.sqrt(sumSq);
    if (norm === 0) return vec;
    return vec.map(v => v / norm);
  }

  /**
   * Deterministic 128-dimensional dense feature vector for AST structure + token frequencies.
   * Ensures identical code produces identical vectors, renamed identifiers produce close vectors,
   * and differing algorithms produce distinct vectors.
   */
  private computeDeterministicCodeVector(unit: CodeUnit): number[] {
    const DIM = 128;
    const vec = new Float64Array(DIM);

    // 1. Python keywords and control flow bucket
    const keywords = [
      'def', 'return', 'if', 'else', 'elif', 'for', 'while', 'try', 'except',
      'finally', 'with', 'class', 'in', 'is', 'not', 'and', 'or', 'yield',
      'break', 'continue', 'lambda', 'assert', 'raise', 'pass'
    ];

    const source = unit.sourceCode;
    const words = source.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];

    for (const word of words) {
      const kwIdx = keywords.indexOf(word);
      if (kwIdx !== -1) {
        // Keywords mapped to dimensions 0..23
        vec[kwIdx] += 2.0;
      }
      // N-gram / hash bucket for identifiers (dimensions 24..95)
      const hash = this.simpleHash(word);
      const bucket = 24 + (Math.abs(hash) % 72);
      vec[bucket] += 1.0;
    }

    // 2. Operators & delimiters (dimensions 96..111)
    const operators = ['+', '-', '*', '/', '%', '**', '//', '==', '!=', '<', '>', '<=', '>=', '=', '+=', '-='];
    for (let opIdx = 0; opIdx < operators.length; opIdx++) {
      const op = operators[opIdx];
      const count = (source.split(op).length - 1);
      if (count > 0) {
        vec[96 + opIdx] += count * 1.5;
      }
    }

    // 3. Structural metrics (dimensions 112..127)
    vec[112] = Math.log(unit.lineCount + 1);
    vec[113] = unit.args.length;
    vec[114] = unit.isAsync ? 2.0 : 0.0;
    vec[115] = unit.className ? 1.5 : 0.0;
    vec[116] = (source.match(/\bfor\b|\bwhile\b/g) || []).length * 1.2;
    vec[117] = (source.match(/\bif\b|\belif\b/g) || []).length * 1.0;
    vec[118] = (source.match(/\breturn\b/g) || []).length * 1.0;
    vec[119] = (source.match(/\bdef\b/g) || []).length * 1.0;
    vec[120] = (source.match(/\[.*?\]/g) || []).length * 1.0; // list brackets
    vec[121] = (source.match(/\{.*?\}/g) || []).length * 1.0; // dict/set braces
    vec[122] = (source.match(/\(.*?\)/g) || []).length * 0.5; // parens

    // Convert to regular array and L2-normalize
    const rawArr = Array.from(vec);
    return this.l2Normalize(rawArr);
  }

  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return hash;
  }
}

export const embeddingService = new EmbeddingService();

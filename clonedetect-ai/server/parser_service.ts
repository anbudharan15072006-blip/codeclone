import { spawnSync } from 'child_process';
import path from 'path';
import { ProjectFile, CodeUnit } from './types.js';

interface ASTExtractorResult {
  success: boolean;
  filename: string;
  functions: Array<{
    name: string;
    raw_name: string;
    class_name: string | null;
    start_line: number;
    end_line: number;
    line_count: number;
    is_async: boolean;
    args: string[];
    docstring: string;
    source_code: string;
    normalized_code: string;
    ast_structure?: string;
  }>;
  errors: Array<{ message: string; lineno?: number; offset?: number }>;
}

export class ParserService {
  private scriptPath: string;

  constructor() {
    this.scriptPath = path.resolve(process.cwd(), 'server', 'python_parser.py');
  }

  /**
   * Parse a single Python file using Python's standard ast module
   */
  public parsePythonFile(file: ProjectFile): {
    codeUnits: CodeUnit[];
    status: 'parsed' | 'error' | 'skipped';
    errorMessage?: string;
  } {
    if (!file.content || file.content.trim().length === 0) {
      return {
        codeUnits: [],
        status: 'skipped',
        errorMessage: 'File is empty'
      };
    }

    try {
      const proc = spawnSync('python3', [this.scriptPath, '--stdin'], {
        input: file.content,
        encoding: 'utf-8',
        timeout: 10000,
        maxBuffer: 10 * 1024 * 1024
      });

      if (proc.error) {
        // Fallback to JS regex parser if python3 failed
        return this.fallbackParse(file, proc.error.message);
      }

      if (proc.status !== 0) {
        return this.fallbackParse(file, proc.stderr || 'Python process returned non-zero exit code');
      }

      const result: ASTExtractorResult = JSON.parse(proc.stdout);

      if (!result.success || result.errors.length > 0) {
        const errorMsg = result.errors.map(e => e.message).join('; ');
        return {
          codeUnits: [],
          status: 'error',
          errorMessage: errorMsg || 'Syntax error during AST parsing'
        };
      }

      if (result.functions.length === 0) {
        return {
          codeUnits: [],
          status: 'skipped',
          errorMessage: 'No extractable function or method definitions found in file'
        };
      }

      const codeUnits: CodeUnit[] = result.functions.map((fn, idx) => ({
        id: `cu_${file.id}_${idx}_${Date.now()}`,
        projectId: file.projectId,
        fileId: file.id,
        fileName: file.fileName,
        functionName: fn.name,
        rawName: fn.raw_name,
        className: fn.class_name,
        startLine: fn.start_line,
        endLine: fn.end_line,
        lineCount: fn.line_count,
        isAsync: fn.is_async,
        args: fn.args,
        docstring: fn.docstring,
        sourceCode: fn.source_code,
        normalizedCode: fn.normalized_code,
        astStructure: fn.ast_structure
      }));

      return {
        codeUnits,
        status: 'parsed'
      };
    } catch (err: any) {
      return this.fallbackParse(file, err.message || 'Unknown parser error');
    }
  }

  /**
   * Fallback parser using indentation and regex for environments where python3 is restricted
   */
  private fallbackParse(file: ProjectFile, originalError: string): {
    codeUnits: CodeUnit[];
    status: 'parsed' | 'error' | 'skipped';
    errorMessage?: string;
  } {
    try {
      const lines = file.content.split(/\r?\n/);
      const codeUnits: CodeUnit[] = [];
      let currentFunction: {
        name: string;
        startLine: number;
        indent: number;
        lines: string[];
      } | null = null;

      const fnRegex = /^(\s*)(async\s+)?def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\((.*?)\):/;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const match = line.match(fnRegex);

        if (match) {
          if (currentFunction) {
            // Save previous function
            const fnCode = currentFunction.lines.join('\n');
            codeUnits.push({
              id: `cu_${file.id}_${codeUnits.length}_${Date.now()}`,
              projectId: file.projectId,
              fileId: file.id,
              fileName: file.fileName,
              functionName: currentFunction.name,
              rawName: currentFunction.name,
              className: null,
              startLine: currentFunction.startLine,
              endLine: currentFunction.startLine + currentFunction.lines.length - 1,
              lineCount: currentFunction.lines.length,
              isAsync: false,
              args: [],
              docstring: '',
              sourceCode: fnCode,
              normalizedCode: fnCode.trim()
            });
          }

          const indent = match[1].length;
          currentFunction = {
            name: match[3],
            startLine: i + 1,
            indent,
            lines: [line]
          };
        } else if (currentFunction) {
          const trimmed = line.trim();
          if (trimmed.length === 0) {
            currentFunction.lines.push(line);
          } else {
            const currentIndent = line.search(/\S/);
            if (currentIndent > currentFunction.indent) {
              currentFunction.lines.push(line);
            } else {
              // Function ended
              const fnCode = currentFunction.lines.join('\n');
              codeUnits.push({
                id: `cu_${file.id}_${codeUnits.length}_${Date.now()}`,
                projectId: file.projectId,
                fileId: file.id,
                fileName: file.fileName,
                functionName: currentFunction.name,
                rawName: currentFunction.name,
                className: null,
                startLine: currentFunction.startLine,
                endLine: currentFunction.startLine + currentFunction.lines.length - 1,
                lineCount: currentFunction.lines.length,
                isAsync: false,
                args: [],
                docstring: '',
                sourceCode: fnCode,
                normalizedCode: fnCode.trim()
              });
              currentFunction = null;
            }
          }
        }
      }

      if (currentFunction) {
        const fnCode = currentFunction.lines.join('\n');
        codeUnits.push({
          id: `cu_${file.id}_${codeUnits.length}_${Date.now()}`,
          projectId: file.projectId,
          fileId: file.id,
          fileName: file.fileName,
          functionName: currentFunction.name,
          rawName: currentFunction.name,
          className: null,
          startLine: currentFunction.startLine,
          endLine: currentFunction.startLine + currentFunction.lines.length - 1,
          lineCount: currentFunction.lines.length,
          isAsync: false,
          args: [],
          docstring: '',
          sourceCode: fnCode,
          normalizedCode: fnCode.trim()
        });
      }

      if (codeUnits.length === 0) {
        return {
          codeUnits: [],
          status: 'skipped',
          errorMessage: `No functions found (Python AST notice: ${originalError})`
        };
      }

      return {
        codeUnits,
        status: 'parsed'
      };
    } catch (e: any) {
      return {
        codeUnits: [],
        status: 'error',
        errorMessage: `Parsing failed: ${e.message}`
      };
    }
  }
}

export const parserService = new ParserService();

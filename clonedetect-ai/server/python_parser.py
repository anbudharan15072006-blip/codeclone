#!/usr/bin/env python3
"""
CloneDetect AI - Python AST Code Unit Extractor
Parses Python source files and extracts functions, methods, line numbers, docstrings, and token signatures.
"""
import ast
import json
import sys
import re

def normalize_code(code_str):
    """Normalize code by stripping comments and non-essential whitespace for lexical hashing."""
    # Remove single line comments
    lines = []
    for line in code_str.splitlines():
        # simple comment stripping (excluding inside strings)
        stripped = re.sub(r'#.*$', '', line).strip()
        if stripped:
            lines.append(stripped)
    return "\n".join(lines)

def extract_functions(source_code, filename="<input>"):
    results = {
        "success": True,
        "filename": filename,
        "functions": [],
        "errors": []
    }
    
    try:
        tree = ast.parse(source_code, filename=filename)
    except SyntaxError as e:
        results["success"] = False
        results["errors"].append({
            "message": f"Syntax error at line {e.lineno}, col {e.offset}: {e.msg}",
            "lineno": e.lineno,
            "offset": e.offset
        })
        return results
    except Exception as e:
        results["success"] = False
        results["errors"].append({
            "message": f"Parsing failed: {str(e)}"
        })
        return results

    lines = source_code.splitlines()

    class FunctionVisitor(ast.NodeVisitor):
        def __init__(self):
            self.current_class = None
            self.functions = []

        def visit_ClassDef(self, node):
            old_class = self.current_class
            self.current_class = node.name
            self.generic_visit(node)
            self.current_class = old_class

        def visit_FunctionDef(self, node):
            self._handle_function(node, is_async=False)
            self.generic_visit(node)

        def visit_AsyncFunctionDef(self, node):
            self._handle_function(node, is_async=True)
            self.generic_visit(node)

        def _handle_function(self, node, is_async=False):
            start_line = node.lineno
            end_line = getattr(node, 'end_lineno', start_line)
            
            # Slice actual source code
            fn_lines = lines[start_line - 1:end_line]
            fn_source = "\n".join(fn_lines)
            
            # Qualified name
            if self.current_class:
                qual_name = f"{self.current_class}.{node.name}"
            else:
                qual_name = node.name

            # Arguments
            arg_names = [arg.arg for arg in node.args.args]
            
            # AST token dump for structure
            ast_dump = ast.dump(node)

            # Docstring extraction
            docstring = ast.get_docstring(node) or ""

            self.functions.append({
                "name": qual_name,
                "raw_name": node.name,
                "class_name": self.current_class,
                "start_line": start_line,
                "end_line": end_line,
                "line_count": end_line - start_line + 1,
                "is_async": is_async,
                "args": arg_names,
                "docstring": docstring,
                "source_code": fn_source,
                "normalized_code": normalize_code(fn_source),
                "ast_structure": ast_dump
            })

    visitor = FunctionVisitor()
    visitor.visit(tree)
    results["functions"] = visitor.functions
    return results

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--stdin":
        source = sys.stdin.read()
        res = extract_functions(source, "stdin_snippet.py")
        print(json.dumps(res))
    elif len(sys.argv) > 1:
        filepath = sys.argv[1]
        try:
            with open(filepath, "r", encoding="utf-8") as f:
                source = f.read()
            res = extract_functions(source, filepath)
            print(json.dumps(res))
        except Exception as e:
            print(json.dumps({
                "success": False,
                "filename": filepath,
                "functions": [],
                "errors": [{"message": str(e)}]
            }))
    else:
        print(json.dumps({"error": "No file or stdin provided"}))

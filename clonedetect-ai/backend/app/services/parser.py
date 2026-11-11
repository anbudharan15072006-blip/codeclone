import ast
import re
from typing import Dict, Any, List

def normalize_code(code_str: str) -> str:
    """Normalize code by removing single line comments and excess whitespace."""
    lines = []
    for line in code_str.splitlines():
        stripped = re.sub(r'#.*$', '', line).strip()
        if stripped:
            lines.append(stripped)
    return "\n".join(lines)

def extract_functions(source_code: str, filename: str = "<input>") -> Dict[str, Any]:
    """Extract functions and methods from Python source using standard ast module."""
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
        results["errors"].append({"message": f"Parsing failed: {str(e)}"})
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
            self._handle_fn(node, is_async=False)
            self.generic_visit(node)

        def visit_AsyncFunctionDef(self, node):
            self._handle_fn(node, is_async=True)
            self.generic_visit(node)

        def _handle_fn(self, node, is_async=False):
            start = node.lineno
            end = getattr(node, 'end_lineno', start)
            fn_lines = lines[start - 1:end]
            fn_source = "\n".join(fn_lines)
            
            qual_name = f"{self.current_class}.{node.name}" if self.current_class else node.name
            arg_names = [a.arg for a in node.args.args]
            docstring = ast.get_docstring(node) or ""

            self.functions.append({
                "name": qual_name,
                "raw_name": node.name,
                "class_name": self.current_class,
                "start_line": start,
                "end_line": end,
                "line_count": end - start + 1,
                "is_async": is_async,
                "args": arg_names,
                "docstring": docstring,
                "source_code": fn_source,
                "normalized_code": normalize_code(fn_source),
                "ast_structure": ast.dump(node)
            })

    visitor = FunctionVisitor()
    visitor.visit(tree)
    results["functions"] = visitor.functions
    return results

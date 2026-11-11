import math
import re
from typing import List, Dict, Any, Tuple

def calculate_cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
    """
    Mathematical formula:
    similarity(A, B) = dot(A, B) / (norm(A) * norm(B))
    """
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0

    dot_product = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))

    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0

    sim = dot_product / (norm_a * norm_b)
    return max(0.0, min(1.0, float(sim)))

def compute_deterministic_code_vector(source_code: str, line_count: int, args_count: int) -> List[float]:
    """Generates a normalized 128-dim dense vector based on Python keywords and AST token counts."""
    DIM = 128
    vec = [0.0] * DIM

    keywords = [
        'def', 'return', 'if', 'else', 'elif', 'for', 'while', 'try', 'except',
        'finally', 'with', 'class', 'in', 'is', 'not', 'and', 'or', 'yield',
        'break', 'continue', 'lambda', 'assert', 'raise', 'pass'
    ]

    words = re.findall(r'[a-zA-Z_][a-zA-Z0-9_]*', source_code)
    for w in words:
        if w in keywords:
            vec[keywords.index(w)] += 2.0
        else:
            bucket = 24 + (abs(hash(w)) % 72)
            vec[bucket] += 1.0

    operators = ['+', '-', '*', '/', '%', '**', '//', '==', '!=', '<', '>', '<=', '>=', '=', '+=', '-=']
    for idx, op in enumerate(operators):
        count = source_code.count(op)
        if count > 0:
            vec[96 + idx] += count * 1.5

    vec[112] = math.log(line_count + 1)
    vec[113] = float(args_count)
    vec[116] = float(len(re.findall(r'\b(for|while)\b', source_code))) * 1.2
    vec[117] = float(len(re.findall(r'\b(if|elif)\b', source_code)))
    vec[118] = float(len(re.findall(r'\breturn\b', source_code)))

    norm = math.sqrt(sum(v * v for v in vec))
    if norm == 0:
        return vec
    return [v / norm for v in vec]

def detect_clone_candidates(
    units: List[Dict[str, Any]],
    threshold: float = 0.75
) -> List[Dict[str, Any]]:
    """Detects distinct candidate pairs above threshold without duplicates."""
    candidates = []
    n = len(units)

    for i in range(n):
        for j in range(i + 1, n):
            u_a = units[i]
            u_b = units[j]

            sim = calculate_cosine_similarity(u_a['embedding'], u_b['embedding'])
            if sim >= threshold:
                # Classify clone type
                clone_type = "Type 4"
                if sim >= 0.98 or u_a['normalized_code'] == u_b['normalized_code']:
                    clone_type = "Type 1"
                elif sim >= 0.90:
                    clone_type = "Type 2"
                elif sim >= 0.80:
                    clone_type = "Type 3"

                candidates.append({
                    "id": f"clone_{u_a['id']}_{u_b['id']}",
                    "code_unit_a": u_a,
                    "code_unit_b": u_b,
                    "similarity_score": round(sim, 4),
                    "clone_type": clone_type,
                    "verification_status": "unverified"
                })

    candidates.sort(key=lambda x: x["similarity_score"], reverse=True)
    return candidates

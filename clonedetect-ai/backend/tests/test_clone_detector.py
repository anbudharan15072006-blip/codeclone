import unittest
import math
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.services.parser import extract_functions, normalize_code
from app.services.embeddings import (
    calculate_cosine_similarity,
    compute_deterministic_code_vector,
    detect_clone_candidates
)

class TestCloneDetector(unittest.TestCase):

    def test_python_function_extraction_valid(self):
        code = """
def compute_area(radius):
    '''Calculate area of circle'''
    pi = 3.14159
    return pi * radius * radius

class Geometry:
    def perimeter(self, r):
        return 2 * 3.14159 * r
"""
        result = extract_functions(code, "test.py")
        self.assertTrue(result["success"])
        self.assertEqual(len(result["functions"]), 2)
        self.assertEqual(result["functions"][0]["name"], "compute_area")
        self.assertEqual(result["functions"][1]["name"], "Geometry.perimeter")
        self.assertEqual(result["functions"][0]["start_line"], 2)
        self.assertEqual(result["functions"][0]["end_line"], 5)

    def test_syntax_error_handling(self):
        invalid_code = "def broken_fn(x, y: return x +"
        result = extract_functions(invalid_code, "broken.py")
        self.assertFalse(result["success"])
        self.assertGreater(len(result["errors"]), 0)

    def test_empty_source_file(self):
        result = extract_functions("", "empty.py")
        self.assertTrue(result["success"])
        self.assertEqual(len(result["functions"]), 0)

    def test_cosine_similarity_identical_vectors(self):
        v1 = [0.5, 0.5, 0.5, 0.5]
        sim = calculate_cosine_similarity(v1, v1)
        self.assertAlmostEqual(sim, 1.0, places=5)

    def test_cosine_similarity_orthogonal_vectors(self):
        v1 = [1.0, 0.0]
        v2 = [0.0, 1.0]
        sim = calculate_cosine_similarity(v1, v2)
        self.assertAlmostEqual(sim, 0.0, places=5)

    def test_cosine_similarity_zero_vectors(self):
        v1 = [0.0, 0.0]
        v2 = [1.0, 2.0]
        sim = calculate_cosine_similarity(v1, v2)
        self.assertEqual(sim, 0.0)

    def test_cosine_similarity_incompatible_dimensions(self):
        v1 = [1.0, 2.0]
        v2 = [1.0, 2.0, 3.0]
        sim = calculate_cosine_similarity(v1, v2)
        self.assertEqual(sim, 0.0)

    def test_duplicate_pair_prevention(self):
        units = [
            {"id": "u1", "embedding": [1.0, 0.0], "source_code": "def a(): pass", "normalized_code": "def a(): pass"},
            {"id": "u2", "embedding": [1.0, 0.0], "source_code": "def b(): pass", "normalized_code": "def b(): pass"},
            {"id": "u3", "embedding": [0.0, 1.0], "source_code": "def c(): pass", "normalized_code": "def c(): pass"}
        ]
        candidates = detect_clone_candidates(units, threshold=0.5)
        self.assertEqual(len(candidates), 1)
        pair = candidates[0]
        self.assertEqual(pair["code_unit_a"]["id"], "u1")
        self.assertEqual(pair["code_unit_b"]["id"], "u2")

    def test_similarity_threshold_filtering(self):
        units = [
            {"id": "u1", "embedding": [1.0, 0.0], "source_code": "def a(): pass", "normalized_code": "def a(): pass"},
            {"id": "u2", "embedding": [0.7071, 0.7071], "source_code": "def b(): pass", "normalized_code": "def b(): pass"}
        ]
        self.assertEqual(len(detect_clone_candidates(units, threshold=0.8)), 0)
        self.assertEqual(len(detect_clone_candidates(units, threshold=0.7)), 1)

if __name__ == "__main__":
    unittest.main()

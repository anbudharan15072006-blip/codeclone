import os
import json
from typing import Dict, Any, Optional

def verify_clone_pair_with_llm(code_a: str, code_b: str, similarity: float) -> Dict[str, Any]:
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key or api_key == "MY_GEMINI_API_KEY":
        return {
            "success": False,
            "error": "LLM verification is unavailable. Configure the backend LLM provider to enable semantic verification."
        }

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)
        prompt = f"""Compare these two Python functions to verify if they are semantic clones:
FUNCTION A:
{code_a}

FUNCTION B:
{code_b}

Calculated Embedding Similarity: {similarity}

Respond ONLY in strict JSON format:
{{
  "is_semantic_clone": true or false,
  "confidence": 0.0 to 1.0,
  "explanation": "concise description of similarities and differences",
  "differences": ["list of functional differences"],
  "potential_clone_type": "Type 1" | "Type 2" | "Type 3" | "Type 4" | "Not a Clone"
}}
"""
        response = client.models.generate_content(
            model="gemini-3.8-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )
        data = json.loads(response.text)
        return {
            "success": True,
            "verification": data
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"LLM verification error: {str(e)}"
        }

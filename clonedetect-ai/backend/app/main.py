from fastapi import FastAPI, UploadFile, File, Form, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
import csv
import io
import os
import zipfile
from datetime import datetime
from typing import List, Optional

from app.services.parser import extract_functions
from app.services.embeddings import compute_deterministic_code_vector, detect_clone_candidates, calculate_cosine_similarity
from app.services.llm_verifier import verify_clone_pair_with_llm

app = FastAPI(
    title="CloneDetect AI API",
    description="LLM-Assisted Code Clone Detection Using Code Embeddings (B.Tech CSE Mini Project)",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for projects
projects_db = {}
files_db = {}
code_units_db = {}
clone_pairs_db = {}

@app.get("/api/health")
def health_check():
    api_key = os.getenv("GEMINI_API_KEY", "")
    has_gemini = bool(api_key and api_key != "MY_GEMINI_API_KEY")
    return {
        "status": "healthy",
        "title": "CloneDetect AI - LLM-Assisted Code Clone Detection",
        "providers": {
            "embedding": {
                "configured": has_gemini,
                "provider": "gemini-embedding-2-preview" if has_gemini else "Deterministic Code Vectorizer (Local Fallback)"
            },
            "llm": {
                "configured": has_gemini,
                "message": "LLM verifier active" if has_gemini else "LLM verification is unavailable. Configure the backend LLM provider to enable semantic verification."
            }
        }
    }

@app.post("/api/projects")
def create_project(name: str = Form(...), description: Optional[str] = Form("")):
    p_id = f"proj_{len(projects_db) + 1}_{int(datetime.now().timestamp())}"
    project = {
        "id": p_id,
        "name": name,
        "description": description or "",
        "created_at": datetime.now().isoformat()
    }
    projects_db[p_id] = project
    files_db[p_id] = []
    code_units_db[p_id] = []
    clone_pairs_db[p_id] = []
    return {"project": project}

@app.get("/api/projects")
def list_projects():
    return {"projects": list(projects_db.values())}

@app.post("/api/projects/{project_id}/upload")
async def upload_files(project_id: str, files: List[UploadFile] = File(...)):
    if project_id not in projects_db:
        raise HTTPException(status_code=404, detail="Project not found")

    new_files = []
    for f in files:
        filename = f.filename
        # Path traversal guard
        if ".." in filename or filename.startswith("/"):
            continue

        content_bytes = await f.read()

        if filename.endswith(".zip"):
            try:
                with zipfile.ZipFile(io.BytesIO(content_bytes)) as z:
                    for entry in z.namelist():
                        if ".." in entry or entry.startswith("/") or not entry.endswith(".py"):
                            continue
                        if any(ignored in entry for ignored in ["node_modules", ".git", "__pycache__"]):
                            continue
                        py_content = z.read(entry).decode("utf-8", errors="ignore")
                        new_files.append({
                            "id": f"file_{len(new_files) + 1}",
                            "file_name": os.path.basename(entry),
                            "file_path": entry,
                            "content": py_content
                        })
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Corrupt ZIP archive: {str(e)}")
        elif filename.endswith(".py"):
            new_files.append({
                "id": f"file_{len(new_files) + 1}",
                "file_name": os.path.basename(filename),
                "file_path": filename,
                "content": content_bytes.decode("utf-8", errors="ignore")
            })

    if not new_files:
        raise HTTPException(status_code=400, detail="No valid Python (.py) files found.")

    files_db[project_id].extend(new_files)
    return {"success": True, "files_count": len(files_db[project_id])}

@app.post("/api/projects/{project_id}/analyze")
def analyze_project(project_id: str, threshold: float = 0.75):
    if project_id not in projects_db:
        raise HTTPException(status_code=404, detail="Project not found")

    project_files = files_db.get(project_id, [])
    extracted_units = []

    for f in project_files:
        res = extract_functions(f["content"], f["file_name"])
        if res["success"]:
            for fn in res["functions"]:
                unit = {
                    "id": f"cu_{len(extracted_units) + 1}",
                    "file_name": f["file_name"],
                    "function_name": fn["name"],
                    "start_line": fn["start_line"],
                    "end_line": fn["end_line"],
                    "line_count": fn["line_count"],
                    "args": fn["args"],
                    "docstring": fn["docstring"],
                    "source_code": fn["source_code"],
                    "normalized_code": fn["normalized_code"],
                    "embedding": compute_deterministic_code_vector(fn["source_code"], fn["line_count"], len(fn["args"]))
                }
                extracted_units.append(unit)

    code_units_db[project_id] = extracted_units

    if not extracted_units:
        return {
            "success": True,
            "message": "No functions found",
            "files_scanned": len(project_files),
            "functions_extracted": 0,
            "candidate_pairs_found": 0,
            "candidate_pairs": []
        }

    candidates = detect_clone_candidates(extracted_units, threshold)
    clone_pairs_db[project_id] = candidates

    return {
        "success": True,
        "files_scanned": len(project_files),
        "functions_extracted": len(extracted_units),
        "candidate_pairs_found": len(candidates),
        "candidate_pairs": candidates
    }

@app.get("/api/projects/{project_id}/results")
def get_results(project_id: str):
    if project_id not in projects_db:
        raise HTTPException(status_code=404, detail="Project not found")
    return {
        "project": projects_db[project_id],
        "files": files_db.get(project_id, []),
        "code_units": code_units_db.get(project_id, []),
        "clone_pairs": clone_pairs_db.get(project_id, [])
    }

@app.post("/api/clones/{clone_id}/verify")
def verify_clone(clone_id: str):
    # Find candidate pair
    found = None
    for p_id, pairs in clone_pairs_db.items():
        for p in pairs:
            if p["id"] == clone_id:
                found = p
                break
        if found:
            break

    if not found:
        raise HTTPException(status_code=404, detail="Clone candidate not found")

    res = verify_clone_pair_with_llm(
        found["code_unit_a"]["source_code"],
        found["code_unit_b"]["source_code"],
        found["similarity_score"]
    )

    if not res["success"]:
        return {"success": False, "error": res["error"]}

    found["verification_status"] = "verified_clone" if res["verification"].get("is_semantic_clone") else "verified_not_clone"
    found["llm_verification"] = res["verification"]
    found["clone_type"] = res["verification"].get("potential_clone_type", found["clone_type"])

    return {"success": True, "pair": found}

@app.get("/api/projects/{project_id}/export")
def export_csv(project_id: str):
    if project_id not in projects_db:
        raise HTTPException(status_code=404, detail="Project not found")

    pairs = clone_pairs_db.get(project_id, [])
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Pair ID", "Function A", "File A", "Lines A",
        "Function B", "File B", "Lines B", "Cosine Similarity", "Clone Type", "Verification Status"
    ])

    for p in pairs:
        writer.writerow([
            p["id"],
            p["code_unit_a"]["function_name"],
            p["code_unit_a"]["file_name"],
            f"{p['code_unit_a']['start_line']}-{p['code_unit_a']['end_line']}",
            p["code_unit_b"]["function_name"],
            p["code_unit_b"]["file_name"],
            f"{p['code_unit_b']['start_line']}-{p['code_unit_b']['end_line']}",
            p["similarity_score"],
            p["clone_type"],
            p["verification_status"]
        ])

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=project_{project_id}_clones.csv"}
    )

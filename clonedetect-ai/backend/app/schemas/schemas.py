from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""

class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = ""
    created_at: str
    updated_at: str

class CodeUnitResponse(BaseModel):
    id: str
    file_id: str
    file_name: str
    function_name: str
    start_line: int
    end_line: int
    line_count: int
    args: List[str]
    docstring: str
    source_code: str
    normalized_code: str

class ClonePairResponse(BaseModel):
    id: str
    project_id: str
    code_unit_a_id: str
    code_unit_b_id: str
    code_unit_a: CodeUnitResponse
    code_unit_b: CodeUnitResponse
    similarity_score: float
    clone_type: str
    verification_status: str
    llm_verification: Optional[Dict[str, Any]] = None
    reviewed_status: Optional[str] = "pending"

class AnalysisRequest(BaseModel):
    similarity_threshold: Optional[float] = 0.75

class AnalysisResponse(BaseModel):
    success: bool
    message: str
    files_scanned: int
    functions_extracted: int
    candidate_pairs_found: int
    candidate_pairs: List[ClonePairResponse]

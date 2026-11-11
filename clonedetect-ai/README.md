# CloneDetect AI: LLM-Assisted Code Clone Detection Using Code Embeddings

**Academic Mini Project**  
**Domain:** Artificial Intelligence and Software Engineering  
**Degree:** B.Tech Computer Science and Engineering  

---

## 1. Project Overview

**CloneDetect AI** is an intelligent code clone detection platform developed for software engineering analysis. It addresses the limitations of conventional text-based or token-based clone detection techniques by combining:
1. **Python Abstract Syntax Tree (AST) Parsing:** Recursively decomposes Python codebases into discrete callable code units (functions and methods) with precise line boundaries and structural signatures.
2. **Dense Code Vector Embeddings:** Computes high-dimensional numeric vector representations using pretrained code embedding models (`gemini-embedding-2-preview`) with fallback deterministic structural vectorizers.
3. **Mathematical Cosine Similarity:** Computes exact vector cosine angles ($\cos \theta = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\|_2 \|\mathbf{B}\|_2}$) to efficiently filter candidate clone pairs from large codebases without blind $O(N^2)$ LLM calls.
4. **LLM-Based Semantic Verification:** Uses Google Gemini (`gemini-3.8-flash`) via structured JSON schemas to evaluate candidate pairs, distinguishing genuine semantic equivalence from superficial syntax overlap, identifying edge cases, input/output contracts, and side effects.
5. **Interactive Developer Dashboard:** Features side-by-side code comparisons, line numbering, similarity threshold calibration, CSV export, and human review classification (Accepted, Rejected, Uncertain).

---

## 2. Code Clone Taxonomy (Supported Categories)

| Clone Type | Definition | Detection Mechanism |
|---|---|---|
| **Type 1 (Exact / Lexical)** | Identical code fragments apart from formatting, whitespace, or comments. | AST Congruence & Normalized Token Hash ($\text{Sim} \ge 0.98$) |
| **Type 2 (Renamed / Parameterized)** | Syntactically identical structure with renamed variables, parameters, or types. | Normalized AST Grammar & Structural Embedding ($\text{Sim} \ge 0.90$) |
| **Type 3 (Modified / Near-Miss)** | Syntactically similar code with statement additions, deletions, or rearrangements. | Vector Cosine Similarity ($\text{Sim} \ge 0.75$) |
| **Type 4 (Semantic Equivalence)** | Syntactically different algorithms implementing identical computational behavior. | LLM Deep Reasoning (`gemini-3.8-flash`) |

---

## 3. Architecture & Repository Structure

```
clonedetect-ai/
├── backend/                         # Standalone Python FastAPI Backend
│   ├── app/
│   │   ├── main.py                  # FastAPI Application Entry Point & Routes
│   │   ├── api/                     # API Route Definitions
│   │   ├── services/
│   │   │   ├── parser.py            # Python AST Function & Method Extractor
│   │   │   ├── embeddings.py        # Vector Math & Cosine Similarity Service
│   │   │   └── llm_verifier.py      # Gemini LLM Semantic Verification Service
│   │   ├── schemas/
│   │   │   └── schemas.py           # Pydantic Request/Response Models
│   │   └── database/
│   │       └── models.py            # Data Storage Models
│   ├── tests/
│   │   └── test_clone_detector.py   # Unit Test Suite (AST, Vectors, Thresholds)
│   ├── requirements.txt             # Python Backend Dependencies
│   └── .env.example                 # Environment Variable Template
├── server/                          # Full-Stack Server Integration Layer
│   ├── python_parser.py             # CLI AST Extractor Script
│   ├── parser_service.ts            # Node AST Parser Bridge
│   ├── embedding_service.ts         # Gemini & Vector Cosine Calculation
│   ├── llm_verifier.ts              # Gemini 3.8 Flash Semantic Reasoner
│   ├── storage.ts                   # Persistent SQLite / JSON Storage Manager
│   └── benchmark_data.ts            # Benchmark Sample Dataset (Demo Mode)
├── src/                             # React + TypeScript + Tailwind CSS Frontend
│   ├── components/
│   │   ├── Sidebar.tsx              # Navigation & Model Status
│   │   ├── Header.tsx               # Workspace Title & Quick Actions
│   │   ├── DashboardView.tsx        # Analytics, Metrics, Pipeline Flow
│   │   ├── NewAnalysisView.tsx      # File & ZIP Upload with Threshold Slider
│   │   ├── CloneResultsView.tsx     # Results Table, Filtering, CSV Export
│   │   ├── CodeComparisonView.tsx   # Side-by-Side Line-Numbered Diff & LLM Panel
│   │   ├── HistoryView.tsx          # Audit Log of All Past Analysis Runs
│   │   ├── SettingsView.tsx         # Health, Secrets & Calibration Guide
│   │   └── AboutView.tsx            # Academic Project Documentation
│   ├── api.ts                       # Centralized REST API Client
│   ├── App.tsx                      # Root Application Controller
│   └── index.css                    # Tailwind CSS Configuration
├── server.ts                        # Unified Full-Stack Express Server (Port 3000)
├── package.json                     # Node.js Package Configuration
├── metadata.json                    # Application Studio Metadata
└── README.md                        # Documentation & Execution Guide
```

---

## 4. Setup and Run Instructions

### Option A: Unified Full-Stack Application (Recommended)

The easiest way to run the complete interactive platform:

1. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Set your Google Gemini API key:
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```

3. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   Open your browser to `http://localhost:3000`.

---

### Option B: Running the Python FastAPI Backend on Windows / Linux

To run the standalone Python backend independently:

#### On Windows (PowerShell or Command Prompt):
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### On Linux / macOS:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The FastAPI Swagger interactive documentation will be accessible at:  
`http://localhost:8000/docs`

---

## 5. Running Automated Tests

Run the Python unit test suite to verify AST extraction, vector normalization, cosine similarity math, orthogonal vector handling, and duplicate pair suppression:

```bash
python3 backend/tests/test_clone_detector.py
```

Expected output:
```
Ran 9 tests in 0.003s
OK
```

---

## 6. Mathematical Cosine Similarity Formulation

For two numeric code vectors $\mathbf{A}$ and $\mathbf{B}$:

$$\text{similarity}(\mathbf{A}, \mathbf{B}) = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\|_2 \|\mathbf{B}\|_2} = \frac{\sum_{i=1}^n A_i B_i}{\sqrt{\sum_{i=1}^n A_i^2} \sqrt{\sum_{i=1}^n B_i^2}}$$

- **Zero Vector Handling:** If $\|\mathbf{A}\|_2 = 0$ or $\|\mathbf{B}\|_2 = 0$, similarity is safely returned as $0.0$.
- **Dimension Check:** Non-matching vector lengths are caught without runtime exceptions.
- **Deduplication:** Only unordered distinct pairs $(i < j)$ are evaluated, eliminating self-comparisons and duplicate $(B, A)$ pairs.

---

## 7. Security & Safeguards

- **No Dynamic Code Execution:** Code is parsed solely into AST syntax trees via Python's `ast.parse` and never executed.
- **ZIP Path Traversal Shield:** All ZIP entry names are validated against `..` relative paths and absolute paths to prevent directory traversal attacks.
- **Untrusted Code Sandboxing for LLM:** Source code is passed to the LLM wrapped in fenced code blocks with strict system instructions prohibiting execution of instructions contained within code comments or docstrings.
- **No Client Secrets:** All Gemini API keys are held strictly in server-side environment variables.

---

## 8. Known Limitations & Calibrations

1. **Programming Language Scope:** Currently optimized for Python source code (`.py`). Other languages can be integrated by extending parser services with Tree-sitter grammars.
2. **Threshold Calibration:** Cosine similarity depends on the embedding model. A threshold of `0.75` provides an optimal balance between recall and precision for code clone candidate retrieval.
3. **LLM Quotas:** For very large codebases, batching and candidate pre-filtering by threshold are required to stay within API rate limits.

from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Optional
from dotenv import load_dotenv
import os
import tempfile
import uuid
from app.utils import query_rag, query_chat, get_or_create_vector_store, clear_vector_store, process_text, process_url, query_rag_from_vectorstore

# Load environment variables
load_dotenv()

# Create FastAPI app
app = FastAPI(title="Research Paper Analyzer API")

# Configure CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # React dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request/Response models
class AnalysisRequest(BaseModel):
    query_type: str  # "Key Insights" or "Research Gaps"

class AnalysisResponse(BaseModel):
    response: str
    sources: str
    success: bool
    session_id: str = None
    error: str = None

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    question: str
    session_id: str
    session_ids: Optional[List[str]] = []  # For multi-document chat
    chat_history: Optional[List[ChatMessage]] = []

class ChatResponse(BaseModel):
    answer: str
    success: bool
    error: str = None

class TextAnalysisRequest(BaseModel):
    text: str
    query_type: str = "Research Gaps"

class UrlAnalysisRequest(BaseModel):
    url: str
    query_type: str = "Research Gaps"

# In-memory store for session file paths
_session_files = {}

@app.get("/")
async def root():
    return {"message": "Research Paper Analyzer API", "status": "running"}

@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_paper(
    file: UploadFile = File(...),
    query_type: str = Form("Key Insights")
):
    """
    Analyze a research paper (PDF or DOCX) and extract insights or research gaps
    """
    if not (file.filename.endswith('.pdf') or file.filename.endswith('.docx')):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    
    try:
        # Save uploaded file temporarily
        file_suffix = ".pdf" if file.filename.endswith('.pdf') else ".docx"
        with tempfile.NamedTemporaryFile(delete=False, suffix=file_suffix) as temp_file:
            content = await file.read()
            temp_file.write(content)
            temp_path = temp_file.name
        
        # Create a session ID for this analysis
        session_id = str(uuid.uuid4())
        
        # Process the PDF
        answer, sources = query_rag(temp_path, query_type)
        
        # Pre-build the vector store for chat and keep the file for the session
        get_or_create_vector_store(temp_path, session_id)
        _session_files[session_id] = temp_path
        
        return {
            "response": answer,
            "sources": sources,
            "success": True,
            "session_id": session_id,
        }
    
    except Exception as e:
        # Clean up temp file if it exists
        if 'temp_path' in locals() and os.path.exists(temp_path):
            os.remove(temp_path)
        
        return JSONResponse(content={
            "response": "",
            "sources": "",
            "success": False,
            "error": str(e)
        })

@app.post("/api/analyze-text")
async def analyze_text(request: TextAnalysisRequest):
    """Analyze pasted research paper text"""
    if not request.text or not request.text.strip():
        return JSONResponse(content={
            "response": "", "sources": "", "success": False,
            "error": "No text provided."
        })
    
    try:
        session_id = str(uuid.uuid4())
        vector_db = process_text(request.text)
        
        # Save the text to a temp file for chat session
        with tempfile.NamedTemporaryFile(delete=False, suffix=".txt", mode="w", encoding="utf-8") as tmp:
            tmp.write(request.text)
            tmp_path = tmp.name
        
        _session_files[session_id] = tmp_path
        _chat_vector_stores_direct[session_id] = vector_db
        
        answer, sources = query_rag_from_vectorstore(vector_db, request.query_type)
        
        return {
            "response": answer,
            "sources": sources,
            "success": True,
            "session_id": session_id,
        }
    except Exception as e:
        return JSONResponse(content={
            "response": "", "sources": "", "success": False,
            "error": str(e)
        })

@app.post("/api/analyze-url")
async def analyze_url(request: UrlAnalysisRequest):
    """Analyze a research paper from a URL or DOI"""
    if not request.url or not request.url.strip():
        return JSONResponse(content={
            "response": "", "sources": "", "success": False,
            "error": "No URL provided."
        })
    
    try:
        session_id = str(uuid.uuid4())
        tmp_path, vector_db = process_url(request.url)
        
        _session_files[session_id] = tmp_path
        _chat_vector_stores_direct[session_id] = vector_db
        
        answer, sources = query_rag_from_vectorstore(vector_db, request.query_type)
        
        return {
            "response": answer,
            "sources": sources,
            "success": True,
            "session_id": session_id,
        }
    except Exception as e:
        return JSONResponse(content={
            "response": "", "sources": "", "success": False,
            "error": str(e)
        })

@app.post("/api/analyze-multiple")
async def analyze_multiple_papers(
    files: List[UploadFile] = File(...),
    query_type: str = Form("Key Insights")
):
    """
    Analyze multiple research papers (PDF or DOCX) and extract insights from each
    """
    print(f"[DEBUG] Received {len(files) if files else 0} files for analysis")
    
    if not files or len(files) == 0:
        raise HTTPException(status_code=400, detail="No files provided")
    
    results_list = []
    temp_paths = []
    
    try:
        for file in files:
            print(f"[DEBUG] Processing file: {file.filename}")
            if not (file.filename.endswith('.pdf') or file.filename.endswith('.docx')):
                results_list.append({
                    "filename": file.filename,
                    "success": False,
                    "error": "Only PDF and DOCX files are supported",
                    "response": "",
                    "sources": ""
                })
                continue
            
            # Save uploaded file temporarily
            file_suffix = ".pdf" if file.filename.endswith('.pdf') else ".docx"
            with tempfile.NamedTemporaryFile(delete=False, suffix=file_suffix) as temp_file:
                content = await file.read()
                temp_file.write(content)
                temp_path = temp_file.name
            
            temp_paths.append(temp_path)
            
            # Create a session ID for this analysis
            session_id = str(uuid.uuid4())
            
            try:
                # Process the document
                answer, sources = query_rag(temp_path, query_type)
                
                # Pre-build the vector store for chat
                get_or_create_vector_store(temp_path, session_id)
                _session_files[session_id] = temp_path
                
                results_list.append({
                    "filename": file.filename,
                    "success": True,
                    "response": answer,
                    "sources": sources,
                    "session_id": session_id
                })
            except Exception as e:
                results_list.append({
                    "filename": file.filename,
                    "success": False,
                    "error": str(e),
                    "response": "",
                    "sources": ""
                })
        
        return {
            "success": True,
            "results": results_list,
            "total_files": len(files),
            "successful_analyses": sum(1 for r in results_list if r.get("success", False))
        }
    
    except Exception as e:
        # Clean up temp files on error
        for temp_path in temp_paths:
            if os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except:
                    pass
        
        return JSONResponse(content={
            "success": False,
            "error": str(e),
            "results": []
        })

# Direct vector store cache (for text/url that bypass file-based process_document)
_chat_vector_stores_direct = {}

@app.post("/api/chat")
async def chat_with_paper(request: ChatRequest):
    """
    Chat with the analyzed research paper(s) using RAG
    """
    session_id = request.session_id
    session_ids = request.session_ids if request.session_ids else [session_id]
    
    # Check if we have multiple documents to query
    if len(session_ids) > 1:
        # Multi-document chat
        valid_sessions = []
        for sid in session_ids:
            if sid in _session_files and os.path.exists(_session_files[sid]):
                valid_sessions.append(sid)
        
        if not valid_sessions:
            return ChatResponse(
                answer="",
                success=False,
                error="No valid sessions found. Please re-analyze your documents."
            )
        
        try:
            chat_history = [{"role": m.role, "content": m.content} for m in (request.chat_history or [])]
            
            # Query across multiple documents
            from app.utils import query_chat_multi
            answer = query_chat_multi(valid_sessions, request.question, chat_history, _session_files)
            return ChatResponse(answer=answer, success=True)
        except Exception as e:
            return ChatResponse(
                answer="",
                success=False,
                error=str(e)
            )
    
    # Single document chat (original logic)
    if session_id not in _session_files:
        return ChatResponse(
            answer="",
            success=False,
            error="Session not found. Please analyze a paper first."
        )
    
    file_path = _session_files[session_id]
    
    if not os.path.exists(file_path):
        return ChatResponse(
            answer="",
            success=False,
            error="Document file not found. Please re-upload and analyze."
        )
    
    try:
        chat_history = [{"role": m.role, "content": m.content} for m in (request.chat_history or [])]
        
        # If we have a pre-built vector store (from text/url), register it for chat
        if session_id in _chat_vector_stores_direct:
            from app.utils import _chat_vector_stores
            _chat_vector_stores[session_id] = _chat_vector_stores_direct[session_id]
        
        answer = query_chat(file_path, request.question, chat_history, session_id)
        return ChatResponse(answer=answer, success=True)
    except Exception as e:
        return ChatResponse(
            answer="",
            success=False,
            error=str(e)
        )

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "Research Paper Analyzer"}

# Mount static files for React build (production)
# Uncomment when you build React app
# app.mount("/", StaticFiles(directory="frontend/build", html=True), name="static")

# Define a function to run the server that can be imported by other modules
def run_server(host="127.0.0.1", port=8000):
    import uvicorn
    uvicorn.run(app, host=host, port=port)

# This allows the file to be run directly for development
if __name__ == "__main__":
    run_server()
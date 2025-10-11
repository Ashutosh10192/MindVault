from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import shutil
import pytesseract
from PIL import Image
import fitz
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from sentence_transformers import SentenceTransformer, util
import torch

# --- Tesseract Path Configuration ---
# Specifies the installation path for the Tesseract OCR engine.
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

# --- AI Model Loading ---

# 1. Specialist Model for High-Quality Question Generation
qg_model_path = "BeIR/query-gen-msmarco-t5-base-v1"
qg_tokenizer = AutoTokenizer.from_pretrained(qg_model_path)
qg_model = AutoModelForSeq2SeqLM.from_pretrained(qg_model_path)

# 2. Model for Smart Scoring (Semantic Similarity)
# This model understands the meaning of sentences.
scoring_model = SentenceTransformer('all-MiniLM-L6-v2')

# --- FastAPI Application Setup ---
app = FastAPI()

# --- CORS (Cross-Origin Resource Sharing) Middleware ---
# Allows the frontend (running on a different port) to communicate with this backend.
origins = [
    "http://localhost",
    "http://localhost:5173",
    "http://localhost:3000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],  # Allows all HTTP methods (GET, POST, etc.)
    allow_headers=["*"], # Allows all headers
)

# --- Pydantic Data Models ---
# Defines the structure of the data coming from the frontend for answer evaluation.
class AnswerPayload(BaseModel):
    question: str
    answer: str
    context: str

# --- API Endpoints ---

@app.post("/upload/")
async def create_upload_file(file: UploadFile):
    """
    Handles file upload, extracts text from it (PDF or Image),
    and generates a relevant question using the AI model.
    """
    file_path = f"{file.filename}"
    # Save the uploaded file locally
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Extract text based on file type
    extracted_text = ""
    if file.filename.lower().endswith(".pdf"):
        doc = fitz.open(file_path)
        for page in doc:
            extracted_text += page.get_text()
        doc.close()
    else:
        extracted_text = pytesseract.image_to_string(Image.open(file_path))

    # Prepare the input for the question generation model
    input_text = extracted_text
    
    # Tokenize the text and generate a question
    input_ids = qg_tokenizer.encode(input_text, return_tensors='pt', max_length=512, truncation=True)
    
    # --- YEH SECTION AB THEEK HAI: QUALITY + DIVERSITY ---
    # Using sampling for diverse and creative questions
    output_ids = qg_model.generate(
        input_ids,
        max_length=64,
        do_sample=True,
        top_k=50,
        top_p=0.95,
        num_return_sequences=1
    )
    
    generated_question = qg_tokenizer.decode(output_ids[0], skip_special_tokens=True)

    return {"filename": file.filename, "context": extracted_text, "generated_question": generated_question}


@app.post("/evaluate-answer")
async def evaluate_answer(payload: AnswerPayload):
    """
    Evaluates the user's answer based on its semantic similarity to the source context.
    """
    # Convert the user's answer and the source context into numerical representations (embeddings)
    user_answer_embedding = scoring_model.encode(payload.answer, convert_to_tensor=True)
    context_embedding = scoring_model.encode(payload.context, convert_to_tensor=True)

    # Calculate the cosine similarity score between the two embeddings
    cosine_score = util.cos_sim(user_answer_embedding, context_embedding)
    
    # Convert the similarity score (from 0-1) to a 100-point scale
    final_score = round(cosine_score.item() * 100)
    
    # Determine if the answer is "correct" based on a threshold (e.g., >60% similarity)
    is_correct = True if final_score > 60 else False

    print(f"User Answer: {payload.answer}, Similarity Score: {final_score}, Correct: {is_correct}")

    return {"is_correct": is_correct, "score": final_score}


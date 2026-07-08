# PoketLoya — AI Legal Assistant for Cameroon

PoketLoya is a project that makes Cameroonian law accessible to ordinary citizens. It exposes a REST API backed by a Retrieval-Augmented Generation (RAG) pipeline: user questions are matched against structured extracts of Cameroonian legal texts, and a language model returns plain-English answers with precise legal citations.

---

## The Problem

Legal aid in Cameroon is largely inaccessible due to cost, language barriers, and the complexity of the legal system. Most citizens cannot look up their rights under the Labour Code, Penal Code, or OHADA business law regulations. PoketLoya bridges that gap.

---

## Tech Stack

| Layer              | Technology                                          |
| ------------------ | --------------------------------------------------- |
| API framework      | Django 6.0.4 + Django REST Framework 3.17.1         |
| Language model     | OpenAI API                                          |
| Vector database    | Qdrant 1.17.1                                       |
| Embeddings         | OpenAI text-embedding-ada-002 (via tiktoken 0.12.0) |
| PDF extraction     | pdfplumber                                          |
| OCR (scanned PDFs) | pdf2image + pytesseract (Tesseract 5.x)             |
| Database (dev)     | SQLite                                              |
| Environment        | Python 3.12+, virtualenv                            |

---

## Legal Documents Covered

| Document             | Jurisdiction        | Entries        | Notes                             |
| -------------------- | ------------------- | -------------- | --------------------------------- |
| Cameroon Labour Code | Cameroon            | ~176 sections  | Text-based PDF                    |
| Cameroon Penal Code  | Cameroon            | ~395 sections  | Scanned PDF — OCR required        |
| OHADA Uniform Acts   | OHADA Member States | ~2099 articles | 22 instruments, 9-level hierarchy |

---

## Project Structure

```
poket-loya-backend/
├── core/                        # Django project settings, URLs, WSGI
│   ├── settings.py
│   └── urls.py
│
├── ai_app/
│   ├── ingestion/               # PDF ingestion pipeline
│   │   ├── engine.py            # Generic hierarchy engine (HierarchyEngine)
│   │   ├── base_reader.py       # Abstract base class for all readers
│   │   ├── labour_reader.py     # Cameroon Labour Code reader
│   │   ├── ohada_reader.py      # OHADA Uniform Acts reader
│   │   ├── penal_reader.py      # Cameroon Penal Code reader (OCR)
│   │   ├── factory.py           # ReaderFactory — maps doc_type → reader class
│   │   └── ingest.py            # Orchestration: read → chunk → embed → upload
│   │
│   ├── rag/                     # RAG pipeline
│   │   ├── chunking.py          # Text chunking with overlap
│   │   ├── embeddings.py        # OpenAI embedding generation
│   │   ├── qdrant_db.py         # Qdrant collection management
│   │   ├── retriever.py         # Semantic search against Qdrant
│   │   ├── prompts.py           # System and user prompt templates
│   │   ├── generator.py         # LLM response generation
│   │   └── pipeline.py          # End-to-end RAG orchestration
│   │
│   ├── data/
│   │   ├── raw/                 # ⚠️  PDF source files — see note below
│   │   ├── processed/           # Reader output JSON (generated)
│   │   ├── chunks/              # Chunked text JSON (generated)
│   │   └── logs/                # Ingestion logs (generated)
│   │
│   ├── views.py                 # POST /api/ask/ endpoint
│   ├── serializers.py
│   └── urls.py
│
├── manage.py
├── requirements.txt
└── test_readers.txt             # Ready-to-run test commands for all 3 readers
```

---

## Ingestion Architecture

The ingestion system uses a **generic hierarchy engine** instead of separate parsing logic per document. Each reader defines its heading hierarchy as an ordered list of `HeadingLevel` configs and delegates all ancestor resolution to `HierarchyEngine`.

```
PDF file
  └── Reader (load → extract → clean → parse)
        └── HierarchyEngine
              ├── Pre-scans full text once and indexes all heading positions
              └── resolve_ancestors(position) → backward binary search
                    returns: {part_number, part_title, chapter_number, ...}
```

When an article or section is detected, the engine scans backward through the pre-built index to reconstruct its full legal ancestry — instrument, book, part, title, chapter, section, etc. — without re-scanning the document on every lookup.

This makes adding a new legal document a config-only task: define the hierarchy levels and their regex patterns, no new parsing logic required.

---

## Setup

### 1. Clone and create virtualenv

```bash
git clone <repo-url>
cd poket-loya-backend
python3 -m venv env
source env/bin/activate
pip install -r requirements.txt
```

### 2. Install system dependencies (macOS)

```bash
brew install tesseract poppler
```

For Ubuntu/Debian:

```bash
apt-get install tesseract-ocr poppler-utils
```

### 3. Add the raw PDF files

The source PDFs are not included in this repository due to their size. Place the following files in `ai_app/data/raw/` before running the ingestion pipeline:

| Filename                                       | Document                                             |
| ---------------------------------------------- | ---------------------------------------------------- |
| `cameroon_labour_code.pdf`                     | Cameroon Labour Code                                 |
| `cameroon_penal_code .pdf`                     | Cameroon Penal Code (note the space in the filename) |
| `jo-ohada-se-nov2016-official-translation.pdf` | OHADA Uniform Acts (official English translation)    |

### 4. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in:

```env
OPENAI_API_KEY=your_openai_api_key
QDRANT_HOST=localhost
QDRANT_PORT=6333
QDRANT_API_KEY=your_qdrant_api_key        # only needed for Qdrant Cloud
SECRET_KEY=your_django_secret_key
DEBUG=True
```

### 5. Run migrations

```bash
python manage.py migrate
```

---

## Testing the Ingestion Readers

All test commands are in `test_readers.txt`. Run from the project root with the virtualenv active.

**Labour Code** (~5 seconds):

```bash
# copy and run the command under "1. LABOUR CODE READER" in test_readers.txt
```

**OHADA** (~30 seconds):

```bash
# copy and run the command under "2. OHADA READER"
```

**Penal Code** (~3 minutes, OCR):

```bash
# copy and run the command under "3. PENAL CODE READER"
```

Expected output:

| Reader      | Expected entries |
| ----------- | ---------------- |
| Labour Code | 176              |
| OHADA       | ~2099            |
| Penal Code  | 395              |

---

## API Usage

Once the ingestion pipeline has run and vectors are uploaded to Qdrant:

```bash
POST /api/ask/
Content-Type: application/json

{
  "question": "What are my rights if my employer dismisses me without notice?"
}
```

The response includes the model's answer plus the specific legal articles used as sources.

---

## License

This project is developed as a final-year academic project. All legal texts used are official public-domain documents issued by the Government of Cameroon and the OHADA Secretariat.

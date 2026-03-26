# Blog Writing Agent

AI-powered full-stack blog generation app with a React frontend and FastAPI backend. It creates research-backed technical blog posts using a multi-step LangGraph workflow, live progress streaming, markdown preview, optional image generation, and support for MongoDB and Cloudinary.

## Features

- React + Vite frontend with component-based structure
- FastAPI backend with modular service layout
- LangGraph-powered blog generation workflow
- Live node-by-node progress streaming
- Plan, Evidence, Preview, Images, and Logs tabs
- Optional Gemini image generation
- Optional MongoDB persistence for blogs and metadata
- Optional Cloudinary image hosting
- Light and dark theme support

## Project Structure

```text
blog-writing-agent/
├─ backend/
│  ├─ app.py
│  ├─ blog_files.py
│  ├─ config.py
│  ├─ database.py
│  ├─ graph_service.py
│  ├─ graph_workflow.py
│  ├─ media_service.py
│  └─ schemas.py
├─ frontend/
│  ├─ src/
│  │  ├─ components/
│  │  ├─ pages/
│  │  ├─ utils/
│  │  ├─ api.js
│  │  ├─ App.jsx
│  │  └─ styles.css
├─ api.py
├─ bwa_backend.py
├─ requirements.txt
└─ README.md
```

## How It Works

The backend runs a LangGraph workflow with these stages:

1. `router`
   Decides whether the topic needs live research.
2. `research`
   Collects and normalizes evidence from Tavily search.
3. `orchestrator`
   Builds a structured blog plan.
4. `worker`
   Writes blog sections in parallel.
5. `reducer`
   Merges markdown, plans optional images, and inserts generated visuals.

The frontend consumes the streaming API and updates the workflow UI while the graph is running.

## Workflow Diagram

```mermaid
flowchart TD
    A["User Enters Topic In React UI"] --> B["FastAPI /api/generate/stream"]
    B --> C["Router Node"]
    C --> D{"Needs Research?"}
    D -- "Yes" --> E["Research Node"]
    D -- "No" --> F["Orchestrator Node"]
    E --> F
    F --> G["Fanout To Worker Nodes"]
    G --> H["Worker 1..N Generate Sections"]
    H --> I["Merge Content"]
    I --> J["Decide Images"]
    J --> K["Generate And Place Images"]
    K --> L["Final Markdown + Metadata"]
    L --> M["Stream Updates Back To React"]
```

## Architecture Diagram

```mermaid
flowchart LR
    U["User Browser"] --> FE["React + Vite Frontend"]
    FE --> API["FastAPI Backend"]
    API --> LG["LangGraph Workflow"]
    LG --> OAI["OpenAI Model"]
    LG --> TV["Tavily Search"]
    LG --> GM["Gemini Image Model"]
    API --> MDB["MongoDB Atlas (Optional)"]
    API --> CLD["Cloudinary (Optional)"]
    API --> FS["Local Filesystem Fallback"]
```

## Frontend Structure Diagram

```mermaid
flowchart TD
    A["App.jsx"] --> B["BlogDashboardPage"]
    B --> C["BlogSidebar"]
    B --> D["HeroSection"]
    B --> E["SummaryStrip"]
    B --> F["PlanTab"]
    B --> G["EvidenceTab"]
    B --> H["PreviewTab"]
    B --> I["ImagesTab"]
    B --> J["LogsTab"]
    B --> K["utils/blog.js"]
    B --> L["api.js"]
```

## Environment Variables

Create a `.env` file in the project root:

```env
OPENAI_API_KEY=your_openai_key
TAVILY_API_KEY=your_tavily_key
GOOGLE_API_KEY=your_google_key

MONGODB_URI=your_mongodb_uri
MONGODB_DB_NAME=blog_writing_agent
MONGODB_COLLECTION=blogs

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

Notes:

- MongoDB and Cloudinary are optional.
- If they are not configured, the app falls back to local file-based behavior.
- Rotate any exposed secrets before deploying.

## Backend Setup

```powershell
cd "C:\Users\satya\Desktop\blog -writting- agent\blog-writing-agent"
& "C:\Users\satya\Desktop\blog -writting- agent\.venv\Scripts\Activate.ps1"
pip install -r requirements.txt
uvicorn api:api --reload
```

The backend runs on:

```text
http://127.0.0.1:8000
```

## Frontend Setup

```powershell
cd "C:\Users\satya\Desktop\blog -writting- agent\blog-writing-agent\frontend"
npm install
npm run dev
```

The frontend usually runs on:

```text
http://localhost:5173
```

## Deployment

Recommended setup:

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Media: Cloudinary

Suggested backend start command:

```bash
uvicorn api:api --host 0.0.0.0 --port $PORT
```

Frontend env var for deployment:

```env
VITE_API_BASE=https://your-backend-url.onrender.com
```

## Interview Highlights

This project demonstrates:

- full-stack application design
- AI workflow orchestration with LangGraph
- streaming UI updates
- modular frontend and backend architecture
- external service integration
- production-style separation of concerns

## License

This project is for learning, experimentation, and portfolio/demo use.

# 🧠 2nd-Mind: Intelligent Link Repository & RAG Second Brain

2nd-Mind is a modern, high-performance web application designed to act as your personal "Second Brain." It allows you to save links, articles, PDFs, and repository pages, automatically scrapes and parses their text content, computes vector embeddings, and enables semantic search and Q&A over your curated knowledge base (Retrieval-Augmented Generation / RAG).

The application features a beautifully designed modern dashboard using Glassmorphism aesthetics, fluid micro-animations, and full dark/light mode customization.

---

## ✨ Key Features

### 🔐 1. Authentication & Security
- Secure registration and login using **JWT (JSON Web Tokens)**.
- Encrypted password hashing using **bcryptjs**.
- Fully isolated and private workspace pages for logged-in users.

### 🌐 2. Intelligent Content Scraping
The backend detects the source type and scrapes context using customized parsers:
- **YouTube watch links**: Fetches metadata (title, author) via OEmbed and scrapes description text.
- **GitHub repositories**: Automatically fetches repository details and reads raw README.md files (supporting `main` and `master` branches), parsing out raw text.
- **PDF files**: Downloads and extracts text contents on-the-fly using `pdf-parse`.
- **Twitter & LinkedIn posts**: Extracts Open Graph headers (OG tags) to retrieve post content.
- **Generic webpages**: Cleans navigation menus, scripts, footers, and styles, parsing readable text content using `cheerio`.

### 🧠 3. Local ONNX & Cloud Vector Embeddings
- Auto-chunks scraped text recursively using sentence and paragraph boundary detection.
- Generates high-quality vector embeddings.
- **Zero-Setup Local Embeddings**: Automatically downloads and runs a local feature extraction pipeline via `@xenova/transformers` using the `Xenova/all-MiniLM-L6-v2` model.
- **Cloud Provider Support**: Supports high-performance cloud embeddings from **Google Gemini** (`text-embedding-004`) or **OpenAI** (`text-embedding-3-small`).

### 🤖 4. AI Metadata & Retrieval-Augmented Generation (RAG)
- **Automatic Curation**: Classifies saved items (e.g. YouTube, GitHub, Documentation, Article, website) and extracts smart tags, key takeaways, and concise summaries.
- **Semantic Chat Assistant**: Ask natural language questions against your second brain. It finds relevant chunks via cosine similarity, passes them as context to the LLM (Gemini 1.5 Flash / GPT-4o Mini), and renders an answer with inline citations linking back to your saved resources.
- **Heuristic Fallback**: Includes local rule-based heuristics so the application continues to function offline or without cloud API keys.

### 🌍 5. Public Profiles & Social Sharing
- Every user gets a shareable profile page (e.g., `/u/username`).
- Toggle public sharing on individual saved links to make them appear on your public profile.
- Visitors can view your public links and **chat directly with your public knowledge base** via a public-facing RAG endpoint!

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19, Vite, TypeScript
- **State Management**: TanStack React Query (for server-state caching)
- **Styling**: TailwindCSS, CSS Variables (for seamless theme switching)
- **Animations**: Framer Motion (micro-animations, layout transitions)
- **Icons**: Lucide React
- **Routing**: React Router DOM (v6)

### Backend
- **Runtime**: Node.js, Express, TypeScript
- **Database**: 
  - MongoDB (Mongoose)
  - **Local Fallback**: Automatically saves database items to a local JSON file (`db.json`) if MongoDB is unavailable.
- **AI Integrations**: Google Generative AI SDK, OpenAI SDK, Xenova Transformers (local ONNX runtime)
- **Scraping**: Axios, Cheerio, pdf-parse
- **Validation**: Zod (for request body structure validation)

---

## 📁 Repository Structure

```
Ragnalink(hcl)/
├── backend/
│   ├── src/
│   │   ├── controllers/      # Request handlers (auth, links, chat, dashboard)
│   │   ├── middleware/       # JWT Auth middleware
│   │   ├── models/           # Mongoose schemas & TypeScript type interfaces
│   │   ├── routes/           # Express API endpoints
│   │   ├── services/         # Scraper, DB layer, and AI embedding/RAG pipelines
│   │   └── index.ts          # Server entry point
│   ├── .env.example          # Environment variables template
│   ├── package.json
│   └── tsconfig.json
└── frontend/
    ├── src/
    │   ├── assets/           # Static images & resources
    │   ├── components/       # Reusable components (GlassCard, Sidebar)
    │   ├── layouts/          # Dashboard layout shell with theme switching
    │   ├── pages/            # View pages (Auth, Dashboard, Links, Chat, Public Profile)
    │   ├── services/         # API client layer (Fetch requests)
    │   ├── App.tsx           # React routes and Query providers
    │   ├── index.css         # Design tokens & Tailwind imports
    │   └── main.tsx          # Client entry point
    ├── package.json
    └── tailwind.config.js
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [npm](https://www.npmjs.com/)
- (Optional) [MongoDB](https://www.mongodb.com/) (If not provided, the server defaults to a local file database: `db.json`)

---

### Step 1: Clone and Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

### Step 2: Configure Environment Variables

1. Go to the `backend/` directory.
2. Copy the `.env.example` file to create a `.env` file:
   ```bash
   cp .env.example .env
   ```
3. Edit the `.env` file as needed:
   - To use a local JSON file database, leave `MONGO_URI` blank.
   - Set `AI_PROVIDER` to `local`, `gemini`, or `openai`.
   - Provide your `GEMINI_API_KEY` or `OPENAI_API_KEY` if using a cloud model.

---

### Step 3: Run the Project in Development Mode

You need to run both the backend and frontend servers:

#### 1. Start the Backend:
```bash
cd backend
npm run dev
```
The backend server will run on `http://localhost:5000`.

#### 2. Start the Frontend:
```bash
cd frontend
npm run dev
```
The frontend dev server will launch on `http://localhost:5173`. Open this URL in your browser to interact with the application.

---

### Step 4: Building for Production

To create production-ready bundles:

#### Backend:
```bash
cd backend
npm run build
```
This compiles TypeScript to JavaScript in the `dist` directory. Start the server using `npm start`.

#### Frontend:
```bash
cd frontend
npm run build
```
This generates the optimized static assets inside the `dist` directory, ready to be served or hosted.

---

## 🛡️ API Endpoints

### Authentication
* `POST /api/auth/register` - Create a new user account.
* `POST /api/auth/login` - Authenticate and get a JWT token.
* `GET /api/auth/profile` - Fetch current user profile details (protected).

### Links
* `POST /api/links` - Scrape, analyze, embed, and save a link (protected).
* `GET /api/links` - Retrieve user's links (with category/tag/search filters) (protected).
* `GET /api/links/:id` - Fetch link details (protected).
* `PUT /api/links/:id` - Update link metadata (protected).
* `DELETE /api/links/:id` - Delete link and its vector embeddings (protected).
* `GET /api/links/:id/recommendations` - Get similar links based on embedding similarity (protected).

### Dashboard & Analytics
* `GET /api/dashboard/stats` - Fetch overall stats, recent links, and activity logs (protected).

### Chat (RAG)
* `POST /api/chat` - Query personal knowledge base using vector search (protected).
* `GET /api/chat/history` - Fetch private chat history (protected).

### Public Shared Assets (No Auth Required)
* `GET /api/public/profile/:username` - Fetch public profile details and shared links.
* `POST /api/public/profile/:username/chat` - Visitor Q&A with the user's public knowledge base.

---

## 🎨 Design Theme & Styling
The application layout uses vanilla styling combined with Tailwind CSS utility classes:
- **Glassmorphism**: Backdrop blurs (`backdrop-blur-md`), semi-transparent borders, and radial gradients for active visual hierarchy.
- **Ambient Blurs**: Interactive background nodes that pulse slowly to create modern aesthetic gradients.
- **Dark Mode Support**: Reads user system preferences and toggles dark themes dynamically with CSS custom properties.

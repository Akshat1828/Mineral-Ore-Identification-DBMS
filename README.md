# Mineral/Ore Identification DBMS 💎

A comprehensive Database Management System for identifying and exploring 3,112 minerals with photorealistic 3D WebGL visualizations.

> [!NOTE]
> **AI/Agent Setup Guide**: This README is structured for automated setup. Any LLM-based agent can follow the "Automation Protocol" below to deploy this project localy.

## 🚀 Key Capabilities
- **3D Crystal Viewer**: Real-time WebGL rendering of crystal lattices.
- **Dynamic Physics**: Density and other properties calculated via PostgreSQL generated columns.
- **Advanced Filtering**: Parity between main search and dataset preview for 12+ scientific parameters.
- **Market Data**: Heuristic-based pricing in INR with dynamic formatting.

## 🤖 Automation Protocol (For AI Agents)
If you are an AI assistant tasked with running this project, follow these sequential steps:

### 1. Project Initialization
- Ensure Python 3.10+ and Node.js 18+ are installed.
- Repository includes:
  - Root: Python automation scripts (`import_data.py`, `enrich_data.py`, `estimate_ri.py`).
  - `/frontend`: Next.js 15 application.
  - `schema.sql`: Database definition.
  - `Minerals_Database.csv`: Source dataset.

### 2. Database Layer (Supabase)
- **Step A**: Create a new Supabase project.
- **Step B**: Execute the contents of `schema.sql` in the Supabase SQL Editor to create the `minerals` table.
- **Step C**: Add the following generated column via SQL to enable dynamic density:
  ```sql
  ALTER TABLE minerals ADD COLUMN IF NOT EXISTS calculated_density 
  NUMERIC GENERATED ALWAYS AS (molar_mass / NULLIF(molar_volume, 0)) STORED;
  ```

### 3. Data Ingestion (Python)
- Install requirements: `pip install pandas supabase`
- Use `.env.example` to create a root `.env` with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
- Run scripts in order:
  1. `python import_data.py` (Uploads 3,112 raw rows).
  2. `python enrich_data.py` (Normalizes NULLs and adds Wikidata metadata).
  3. `python estimate_ri.py` (Calculates missing Refractive Index values).

### 4. Frontend Layer (Next.js)
- Navigate to `/frontend`.
- Create `.env.local`:
  ```bash
  NEXT_PUBLIC_SUPABASE_URL=your_url
  NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
  ```
- Install: `npm install`
- Start: `npm run dev`

## 📊 Repository Structure
```text
.
├── frontend/                # Next.js App
│   ├── src/components/      # 3D and UI Components
│   ├── src/hooks/           # useMineralSearch, filterMinerals logic
│   └── .env.example         # Frontend Env Template
├── Minerals_Database.csv    # Source Data
├── schema.sql               # Database Schema
├── import_data.py           # Bulk Upsert Script
├── enrich_data.py           # Metadata & Cleanup Script
└── .env.example             # Root Env Template
```

## 🔒 Security Note
Private keys (`.env.local`) are excluded by `.gitignore`. Always use templates for sharing.

---
Built for scientific exploration and DBMS academic demonstration.

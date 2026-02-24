# Mineral/Ore Identification DBMS 💎

A comprehensive Database Management System for identifying and exploring 3,112 minerals with photorealistic 3D WebGL visualizations.

## 🚀 Features
- **3D Crystal Viewer**: Interactive 3D lattice rendering using Three.js and React Three Fiber.
- **Dynamic Data Logic**: PostgreSQL generated columns calculate physical properties (like Density) on the fly.
- **Live Search**: Debounced Supabase search with fuzzy matching across scientific names and aliases.
- **Comparison Engine**: Side-by-side juxtaposition of multiple minerals with a dynamic data matrix.
- **Enriched Dataset**: Includes market pricing (INR), optical properties, and crystal systems.

## 🛠 Tech Stack
- **Frontend**: Next.js 15, Tailwind CSS, GSAP (Animations)
- **3D Engine**: Three.js, @react-three/fiber, @react-three/drei
- **Backend**: Supabase (PostgreSQL)
- **Data Pipeline**: Python (pandas, supabase-py)

## 📦 Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/Akshat1828/Mineral-Ore-Identification-DBMS.git
cd Mineral-Ore-Identification-DBMS
```

### 2. Configure Environment
Copy `.env.example` to `.env.local` inside the `frontend` directory and add your Supabase credentials:
```bash
cp .env.example frontend/.env.local
```

### 3. Install Dependencies
```bash
cd frontend
npm install
```

### 4. Run Locally
```bash
npm run dev
```

## 📊 Database Schema
The database requires a `minerals` table. You can find the schema in `schema.sql` and the ingestion scripts in the root directory.

---
Built for scientific exploration and DBMS academic demonstration.

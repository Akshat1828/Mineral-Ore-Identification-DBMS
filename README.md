<!--
Core file role:
- Purpose: Root documentation and project overview.
- Behavior: Outlines tech stack, features, and setup instructions.
- Cross references: docs/CORE_CODE_MAP.md, PROJECT_REPORT_OUTLINE.md.
-->

# The Mineral Database 💎

An interactive, comprehensive web application for querying, visualizing, and comparing over 3,000 distinct minerals, gemstones, and elements.

## ✨ Key Features

- **Extensive Database**: Search across 3000+ records by scientific name, common name (e.g., Ruby, Sapphire, Emerald), crystal system, or chemical elements.
- **Advanced Parameter Filtering**: Dial in exact physical properties with dual-slider range filters for:
  - Mohs Hardness & Specific Gravity
  - Density & Molar Mass/Volume
  - Refractive Index (Includes dynamically calculated fallback values)
- **Comparative Engine**: Add multiple minerals to a side-by-side analysis table or view them as comparative summary cards.
- **Interactive 3D Crystallography**: See high-performance, physically based 3D representations of each mineral's crystal structure (Cubic, Hexagonal, Trigonal, Triclinic, etc.). The models dynamically inherit the mineral's actual color and index of refraction (IOR) for extreme realism.
- **Dataset Virtualization**: View and sort the raw underlying data instantly without browser lag, utilizing deep React component memoization.

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router) & React 18
- **Styling**: Tailwind CSS & Lucide Icons
- **3D WebGL**: React Three Fiber & Drei (`@react-three/fiber`)
- **Animations**: GSAP (GreenSock)
- **Database & Backend**: Supabase (PostgreSQL)

## 📊 About the Data

The dataset combines open-source mineralogical and geological aggregations, heavily refined to improve query consistency.

- **High-Quality Records**: Denotes minerals with extensive physical datasets on record.
- **Calculated Refractive Indices**: When strict empirical optical data is missing, the application automatically falls back to an estimated Refractive Index derived using the Gladstone-Dale equation (Density-based compatibility), displaying a precise ±0.X variance accuracy rating.
- **General Names**: Famous gemstone varieties (e.g., Amethyst, Citrine) map seamlessly to their scientific root minerals (e.g., Quartz).

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Active Supabase Project for database hosting

### Installation

1. **Clone the repository**

   ```bash
   git clone <your-repository-url>
   cd "DBMS Project"
   ```
2. **Setup the Frontend**

   ```bash
   cd frontend
   npm install
   ```
3. **Configure Environment Variables**
   Create a `.env.local` file inside the `/frontend` directory containing your Supabase keys:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   ```
4. **Start the Development Server**

   ```bash
   npm run dev
   ```
   *Navigate to [http://localhost:3000](http://localhost:3000) to view the application.*

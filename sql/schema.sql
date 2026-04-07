-- Core file role:
-- Purpose: Global relational schema defining the "Mineral Database" structure.
-- Behavior: Creates core tables, enforces uniqueness, calculates "dynamic" fields, and optimizes with B-Tree indexes.
-- Cross references: sql/add_columns.sql (Enrichment), scripts/python/import_data.py (Ingestion).

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: industries
-- Purpose: Stores industrial/economic sectors (e.g. "Electronics", "Construction", "Jewelry").
-- Part of: Many-to-Many relationship with minerals.
CREATE TABLE IF NOT EXISTS industries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL
);

-- Table: minerals
-- Purpose: The central entity of the DBMS. Stores physical, chemical, and optical data.
-- Design Note: Uses NUMERIC(p, s) for precision in scientific data (Mohs, Density, Mass).
CREATE TABLE IF NOT EXISTS minerals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL, -- Logical Key: No two minerals can share a name
    crystal_structure TEXT,    -- Coded (1-8) for visualization mapping
    
    -- Physical Properties
    mohs_hardness NUMERIC(5, 3),    -- Scratch resistance (1.0 - 10.0)
    specific_gravity NUMERIC(8, 3),  -- Measured density relative to water
    refractive_index TEXT,           -- Text field to accommodate ranges/optical axes
    
    -- Chemical/Mathematical Properties
    molar_mass NUMERIC(10, 3),      -- Atomic weight sum (g/mol)
    molar_volume NUMERIC(10, 3),    -- Space occupied per mole (cm³/mol)
    calculated_density NUMERIC(8, 3), -- Ideal density based on unit cell
    
    -- Generated Column: dynamic_density
    -- Behavior: Automatically computes ρ = m/V if both are present in the record.
    -- Advantage: Ensures data consistency without external compute.
    dynamic_density NUMERIC(8, 3) GENERATED ALWAYS AS (
        CASE 
            WHEN molar_volume IS NOT NULL AND molar_volume != 0 THEN ROUND((molar_mass / molar_volume), 3)
            ELSE NULL
        END
    ) STORED,

    -- Property: crystal_lattice (JSONB)
    -- Purpose: Flex-field for Three.js 3D lattice parameters (a, b, c, alpha, beta, gamma).
    crystal_lattice JSONB
);

-- Table: mineral_industries (Junction Table)
-- Purpose: Resolves the M:N relationship where one mineral has many uses and vice-versa.
-- Referential Integrity: CASCADE deletes ensure no orphaned relationship records.
CREATE TABLE IF NOT EXISTS mineral_industries (
    mineral_id UUID REFERENCES minerals(id) ON DELETE CASCADE,
    industry_id UUID REFERENCES industries(id) ON DELETE CASCADE,
    PRIMARY KEY (mineral_id, industry_id)
);

-- Performance Tiling: B-Tree Indexes
-- Purpose: Accelerates common WHERE clauses in the Search UI.
CREATE INDEX idx_minerals_name ON minerals (name);
CREATE INDEX idx_minerals_hardness ON minerals (mohs_hardness);
CREATE INDEX idx_minerals_density ON minerals (calculated_density);

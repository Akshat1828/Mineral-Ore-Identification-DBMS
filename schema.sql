CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table for Industries (for the Many-to-Many feature)
CREATE TABLE IF NOT EXISTS industries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL
);

-- Main Minerals Table
CREATE TABLE IF NOT EXISTS minerals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    crystal_structure TEXT,
    
    -- Numeric Physical Properties (cleaned and formatted to 3 decimal places)
    mohs_hardness NUMERIC(5, 3),
    specific_gravity NUMERIC(8, 3),
    refractive_index TEXT, -- Stored as text because it's often a range or multiple axes (e.g. "nω = 1.544 nε = 1.553")
    
    -- Chemical Properties
    molar_mass NUMERIC(10, 3),
    molar_volume NUMERIC(10, 3),
    calculated_density NUMERIC(8, 3),
    
    -- We can dynamically calculate missing density from mass and volume
    dynamic_density NUMERIC(8, 3) GENERATED ALWAYS AS (
        CASE 
            WHEN molar_volume IS NOT NULL AND molar_volume != 0 THEN ROUND((molar_mass / molar_volume), 3)
            ELSE NULL
        END
    ) STORED,

    -- JSONB Crystal Lattice for 3D Viewer
    crystal_lattice JSONB
);

-- Junction Table for Minerals <-> Industries
CREATE TABLE IF NOT EXISTS mineral_industries (
    mineral_id UUID REFERENCES minerals(id) ON DELETE CASCADE,
    industry_id UUID REFERENCES industries(id) ON DELETE CASCADE,
    PRIMARY KEY (mineral_id, industry_id)
);

-- Indexes for ultra-fast searching
CREATE INDEX idx_minerals_name ON minerals (name);
CREATE INDEX idx_minerals_hardness ON minerals (mohs_hardness);
CREATE INDEX idx_minerals_density ON minerals (calculated_density);

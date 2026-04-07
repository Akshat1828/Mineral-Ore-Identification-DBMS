"""
Core file role:
- Purpose: Adds/imports non-base columns from the CSV into the DB model.
- Behavior: Maps CSV fields to safe database column names and pushes missing attributes.
- Cross references: sql/add_columns.sql, scripts/python/import_data.py, frontend/src/types/mineral.ts.
"""

import pandas as pd
import numpy as np
import math
import time
from supabase import create_client, Client

url = "https://meqibxzgsmtjexccioyy.supabase.co"
key = "sb_publishable_2XKzLuBno3JtM-w26g-hIA_PoL4v1KL"
supabase: Client = create_client(url, key)

# ── Read CSV ──────────────────────────────────────────────
print("Reading CSV...")
df = pd.read_csv('Minerals_Database.csv')
print(f"CSV has {len(df)} rows, {len(df.columns)} columns")
print(f"Columns: {list(df.columns)}")

# ── Columns that already exist in Supabase ────────────────
EXISTING_COLS = {
    'Name', 'Crystal Structure', 'Mohs Hardness', 'Specific Gravity',
    'Refractive Index', 'Molar Mass', 'Molar Volume', 'Calculated Density',
    'Unnamed: 0'
}

# ── Columns to import (everything not already in the DB) ──
MISSING_COLS = [c for c in df.columns if c not in EXISTING_COLS]
print(f"\n{len(MISSING_COLS)} columns to import:")
for c in MISSING_COLS:
    print(f"  - {c}")

# ── Map CSV column names → safe DB column names ──────────
def to_db_col(csv_col: str) -> str:
    """Convert CSV column name to a safe snake_case Postgres column name."""
    s = csv_col.strip().lower()
    s = s.replace(' ', '_').replace('-', '_')
    # Handle reserved words
    if s == 'count':
        s = 'element_count'
    return s

col_mapping = {csv: to_db_col(csv) for csv in MISSING_COLS}
print(f"\nColumn mapping (CSV → DB):")
for csv, db in col_mapping.items():
    print(f"  {csv} → {db}")

# ── Step 1: Add missing columns via Supabase RPC or direct SQL ──
# Since we can't run raw DDL through the REST API, we'll use the
# supabase client's rpc if available, or we can just try updating
# with the new columns and let the enrichment handle it.
# ACTUALLY: The Supabase REST API will reject columns that don't exist.
# So we need to add them first. Let's use the Supabase Management API
# or just do it through a direct REST call.

# Alternative approach: We'll just try to update each mineral with ALL
# columns. If the column doesn't exist, Supabase will ignore it with 
# the right settings. But typically it errors out.

# Best approach for now: Build ALTER TABLE statements and print them
# so the user can run them, OR use supabase-py's admin capabilities.

# Let's try the update approach first - Supabase REST API with PATCH
# should ignore unknown columns silently.

def clean_value(val):
    """Clean a pandas value for Supabase."""
    if pd.isna(val):
        return None
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating,)):
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return None
        if f == 0.0:
            return None
        return round(f, 6)
    s = str(val).strip()
    if s == '' or s == '0' or s == '0.0':
        return None
    return s

# ── Generate ALTER TABLE SQL ──────────────────────────────
print("\n" + "="*60)
print("STEP 1: Run this SQL in your Supabase SQL Editor to add columns")
print("="*60)

# Elements are numeric (composition percentages), others are text
ELEMENT_NAMES = [
    'Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon',
    'Nitrogen', 'Oxygen', 'Fluorine', 'Neon', 'Sodium', 'Magnesium',
    'Aluminium', 'Silicon', 'Phosphorus', 'Sulfur', 'Chlorine', 'Argon',
    'Potassium', 'Calcium', 'Scandium', 'Titanium', 'Vanadium', 'Chromium',
    'Manganese', 'Iron', 'Cobalt', 'Nickel', 'Copper', 'Zinc', 'Gallium',
    'Germanium', 'Arsenic', 'Selenium', 'Bromine', 'Krypton', 'Rubidium',
    'Strontium', 'Yttrium', 'Zirconium', 'Niobium', 'Molybdenum',
    'Technetium', 'Ruthenium', 'Rhodium', 'Palladium', 'Silver', 'Cadmium',
    'Indium', 'Tin', 'Antimony', 'Tellurium', 'Iodine', 'Xenon', 'Cesium',
    'Barium', 'Lanthanum', 'Cerium', 'Praseodymium', 'Neodymium',
    'Promethium', 'Samarium', 'Europium', 'Gadolinium', 'Terbium',
    'Dysprosium', 'Holmium', 'Erbium', 'Thulium', 'Ytterbium', 'Lutetium',
    'Hafnium', 'Tantalum', 'Tungsten', 'Rhenium', 'Osmium', 'Iridium',
    'Platinum', 'Gold', 'Mercury', 'Thallium', 'Lead', 'Bismuth',
    'Polonium', 'Astatine', 'Radon', 'Francium', 'Radium', 'Actinium',
    'Thorium', 'Protactinium', 'Uranium', 'Neptunium', 'Plutonium',
    'Americium', 'Curium', 'Berkelium', 'Californium', 'Einsteinium',
    'Fermium', 'Mendelevium', 'Nobelium', 'Lawrencium', 'Rutherfordium',
    'Dubnium', 'Seaborgium', 'Bohrium', 'Hassium', 'Meitnerium',
    'Darmstadtium', 'Roentgenium', 'Copernicium', 'Nihonium', 'Flerovium',
    'Moscovium', 'Livermorium', 'Tennessine', 'Oganesson'
]

TEXT_COLS = ['Diaphaneity', 'Optical', 'Dispersion', 'Cyanide', 'Nitrate',
            'Hydroxyl', 'Acetate', 'Phosphate', 'Sulphate', 'Carbonate',
            'Ammonium', 'Hydrated Water']

alter_statements = []
for csv_col in MISSING_COLS:
    db_col = col_mapping[csv_col]
    if csv_col in ELEMENT_NAMES or csv_col == 'count':
        alter_statements.append(f"ALTER TABLE minerals ADD COLUMN IF NOT EXISTS {db_col} NUMERIC(10,6);")
    elif csv_col in TEXT_COLS:
        alter_statements.append(f"ALTER TABLE minerals ADD COLUMN IF NOT EXISTS {db_col} TEXT;")
    else:
        alter_statements.append(f"ALTER TABLE minerals ADD COLUMN IF NOT EXISTS {db_col} TEXT;")

sql = "\n".join(alter_statements)
print(sql)

# Save SQL to file for easy copy-paste
with open('add_columns.sql', 'w') as f:
    f.write("-- Auto-generated: Add all missing CSV columns to the minerals table\n\n")
    f.write(sql)
    f.write("\n")
print(f"\nSQL saved to add_columns.sql")

# ── Step 2: After columns are added, update data ─────────
print("\n" + "="*60)
print("STEP 2: Once columns are added, run this script again with --update flag")
print("="*60)

import sys
if '--update' in sys.argv:
    print("\nStarting data update...")
    
    # Fetch all minerals from Supabase to get their IDs
    print("Fetching existing minerals from Supabase...")
    all_minerals = []
    offset = 0
    limit = 1000
    while True:
        data = supabase.table('minerals').select('id,name').range(offset, offset + limit - 1).execute().data
        all_minerals.extend(data)
        if len(data) < limit:
            break
        offset += limit
    print(f"Found {len(all_minerals)} minerals in Supabase")
    
    # Build name → id lookup
    name_to_id = {m['name'].lower().strip(): m['id'] for m in all_minerals}
    
    updated = 0
    skipped = 0
    errors = 0
    
    for idx, row in df.iterrows():
        name = str(row.get('Name', '')).strip()
        if not name:
            skipped += 1
            continue
            
        mineral_id = name_to_id.get(name.lower().strip())
        if not mineral_id:
            skipped += 1
            continue
        
        # Build update payload with only the missing columns
        update = {}
        for csv_col in MISSING_COLS:
            db_col = col_mapping[csv_col]
            val = clean_value(row.get(csv_col))
            if val is not None:
                update[db_col] = val
        
        if not update:
            skipped += 1
            continue
        
        try:
            supabase.table('minerals').update(update).eq('id', mineral_id).execute()
            updated += 1
            if updated % 200 == 0:
                print(f"  Updated {updated} minerals...")
        except Exception as e:
            errors += 1
            if errors <= 5:
                print(f"  Error updating {name}: {e}")
    
    print(f"\nDone! Updated: {updated}, Skipped: {skipped}, Errors: {errors}")
else:
    print("\nTo update data after adding columns, run:")
    print("  python import_missing_columns.py --update")

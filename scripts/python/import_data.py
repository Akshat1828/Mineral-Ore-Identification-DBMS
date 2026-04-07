"""
Core file role:
- Purpose: Base CSV ingestion and chunked upsert into Supabase.
- Behavior: Cleans source fields and writes core mineral records in batches.
- Cross references: sql/schema.sql, scripts/python/import_missing_columns.py, scripts/python/enrich_data.py.
"""

import pandas as pd
import numpy as np
from supabase import create_client, Client
import os
import math

# Supabase configuration
url = "https://meqibxzgsmtjexccioyy.supabase.co"
key = "sb_publishable_2XKzLuBno3JtM-w26g-hIA_PoL4v1KL" # Using the safe publishable key
supabase: Client = create_client(url, key)

def clean_float(val):
    if pd.isna(val):
        return None
    try:
        f_val = float(val)
        if f_val == 0.0 or math.isnan(f_val):
            return None
        return round(f_val, 3)
    except:
        return None

def clean_text(val):
    if pd.isna(val) or str(val).strip() == '':
        return None
    return str(val).strip()

def import_data():
    """Main ETL Function: Core Mineral Data Ingestion"""
    print("Reading CSV...")
    df = pd.read_csv('Minerals_Database.csv')
    
    print(f"Found {len(df)} rows. Packaging for bulk import...")
    
    batch = []
    
    # 1. Pipeline Transformations: Clean strings and normalize floating points
    for index, row in df.iterrows():
        name = clean_text(row.get('Name'))
        if not name: continue
            
        mineral_data = {
            "name": name,
            "crystal_structure": clean_text(row.get('Crystal Structure')),
            "mohs_hardness": clean_float(row.get('Mohs Hardness')),
            "specific_gravity": clean_float(row.get('Specific Gravity')),
            "refractive_index": clean_text(row.get('Refractive Index')),
            "molar_mass": clean_float(row.get('Molar Mass')),
            "molar_volume": clean_float(row.get('Molar Volume')),
            "calculated_density": clean_float(row.get('Calculated Density'))
        }
        batch.append(mineral_data)

    print(f"Prepared {len(batch)} minerals for import.")
    
    # 2. Batch Processor: Upsert logic (Insert on new name, Update on existing name)
    # Using batching (500) prevents HTTP timeouts and minimizes round-trips to Supabase.
    chunk_size = 500
    for i in range(0, len(batch), chunk_size):
        chunk = batch[i:i + chunk_size]
        try:
            print(f"Uploading chunk {i} to {i+len(chunk)}...")
            # Supabase .upsert() uses the 'name' unique constraint as the conflict target.
            supabase.table('minerals').upsert(chunk).execute()
            print("Chunk processed.")
        except Exception as e:
            print(f"Fatal error on chunk {i}: {e}")

if __name__ == "__main__":
    import_data()

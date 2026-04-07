"""
Core file role:
- Purpose: One-off patch utility for ensuring a canonical Diamond record.
- Behavior: Removes duplicate entries and inserts a curated Diamond row.
- Cross references: scripts/python/import_data.py, frontend/src/types/mineral.ts.
"""

from supabase import create_client, Client
import traceback

url = "https://meqibxzgsmtjexccioyy.supabase.co"
key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1lcWlieHpnc210amV4Y2Npb3l5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2OTU3ODEsImV4cCI6MjA4NzI3MTc4MX0.l6E5Iz75s8Mr70bTV1paFYk59WfVPJGDZGTaKWujzPM"
supabase: Client = create_client(url, key)

try:
    # Delete existing Diamond to avoid duplicates if any
    res_delete = supabase.table("minerals").delete().eq("name", "Diamond").execute()
    print("Deleted existing diamonds:", res_delete.data)

    res = supabase.table("minerals").insert({
        "name": "Diamond",
        "general_name": "Diamond",
        "crystal_structure": "7",
        "refractive_index": "2.418",
        "mohs_hardness": 10.0,
        "specific_gravity": 3.52,
        "color": "Colorless",
        "transparency": "Transparent",
        "luster": "Adamantine",
        "streak": "White",
        "molar_mass": 12.01,
        "formula": "C",
        "aliases": "Bort, Carbonado",
        "price_live_inr": 350000.0,
        "price_estimate_inr": 385000.0
    }).execute()

    print("Insertion successful:", res.data)
except Exception as e:
    print("Error occurred!")
    print(e)
    traceback.print_exc()

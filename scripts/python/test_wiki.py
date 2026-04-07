"""
Core file role:
- Purpose: SPARQL/Wikidata connectivity smoke test.
- Behavior: Executes a limited enrichment query and prints sample rows for validation.
- Cross references: scripts/python/enrich_data.py.
"""

"""
Execution: python test_wiki.py
Validates SPARQL endpoint and JSON structure for our mineral labels.
"""

import requests
import json

# SPARQL Query for Wikidata
# Fetches: Label, Aliases, Colors, Lusters, Streaks, Transparency, Image
query = """
SELECT ?mineralLabel
       (GROUP_CONCAT(DISTINCT ?alias; separator=", ") AS ?aliases)
       (GROUP_CONCAT(DISTINCT ?colorLabel; separator=", ") AS ?colors)
       (GROUP_CONCAT(DISTINCT ?lusterLabel; separator=", ") AS ?lusters)
       (GROUP_CONCAT(DISTINCT ?streakLabel; separator=", ") AS ?streaks)
       (GROUP_CONCAT(DISTINCT ?diaphaneityLabel; separator=", ") AS ?diaphaneities)
       (SAMPLE(?image) AS ?imageUrl)
WHERE {
  ?mineral wdt:P31/wdt:P279* wd:Q7946.
  
  OPTIONAL { ?mineral skos:altLabel ?alias . FILTER(LANG(?alias) = "en") }
  OPTIONAL { ?mineral wdt:P462 ?color . ?color rdfs:label ?colorLabel . FILTER(LANG(?colorLabel) = "en") }
  OPTIONAL { ?mineral wdt:P2085 ?luster . ?luster rdfs:label ?lusterLabel . FILTER(LANG(?lusterLabel) = "en") }
  OPTIONAL { ?mineral wdt:P2082 ?streak . ?streak rdfs:label ?streakLabel . FILTER(LANG(?streakLabel) = "en") }
  OPTIONAL { ?mineral wdt:P2087 ?diaphaneity . ?diaphaneity rdfs:label ?diaphaneityLabel . FILTER(LANG(?diaphaneityLabel) = "en") }
  OPTIONAL { ?mineral wdt:P18 ?image }
  
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} 
GROUP BY ?mineralLabel
LIMIT 50
"""

# Custom User-Agent (Required per Wikidata API policy)
headers = {
    "User-Agent": "Antigravity/1.0 (MineralDatabase; python-requests)",
    "Accept": "application/json"
}

print("Running Wikidata query...")
try:
    resp = requests.get("https://query.wikidata.org/sparql", params={'query': query}, headers=headers)
    resp.raise_for_status()
    data = resp.json()
    
    # 1. Verification of JSON bindings
    bindings = data.get('results', {}).get('bindings', [])
    print(f"Got {len(bindings)} results. Showing first 3:")
    for b in bindings[:3]:
        print("Name:", b.get('mineralLabel', {}).get('value'))
        print(" Aliases:", b.get('aliases', {}).get('value'))
        print(" Colors:", b.get('colors', {}).get('value'))
        print(" Luster:", b.get('lusters', {}).get('value'))
        print(" Streak:", b.get('streaks', {}).get('value'))
        print(" Diaph:", b.get('diaphaneities', {}).get('value'))
        print(" Image:", b.get('imageUrl', {}).get('value'))
        print("-" * 40)
except Exception as e:
    print(f"Error: {e}")
    if hasattr(e, 'response') and e.response is not None:
        print(e.response.text)

/*
Core file role:
- Purpose: Search and filter engine over cached mineral records.
- Behavior: Applies text, numeric, categorical, and element filters with debounced input.
- Cross references: src/context/MineralContext.tsx, src/hooks/useDebounce.ts, src/app/page.tsx, src/components/DatasetPreviewModal.tsx.
*/

"use client";

import { useState, useEffect } from 'react';
import { useDebounce } from './useDebounce';
import { Mineral } from '@/types/mineral';
import { useMineralCache } from '@/context/MineralContext';

export interface SearchFilters {
    minHardness?: number;
    maxHardness?: number;
    minDensity?: number;
    maxDensity?: number;
    minRI?: number;
    maxRI?: number;
    minMolarMass?: number;
    maxMolarMass?: number;
    minMolarVolume?: number;
    maxMolarVolume?: number;
    minSpecificGravity?: number;
    maxSpecificGravity?: number;
    crystalSystem?: string;
    element?: string;          // kept for backwards compat
    elements?: string[];       // multi-select elements
    highQuality?: boolean;
    hasElements?: boolean;
    includeNulls?: boolean;
}

// Crystal system name → code mapping for search
const CRYSTAL_SYSTEM_NAMES: Record<string, string> = {
    'triclinic': '1', 'monoclinic': '2', 'orthorhombic': '3',
    'tetragonal': '4', 'hexagonal': '5', 'trigonal': '6', 'cubic': '7', 'amorphous': '8',
    'unknown': '0',
};

// Element name → mineral field key mapping for search
export const ELEMENT_SEARCH: [string, keyof Mineral][] = [
    ['hydrogen', 'hydrogen'], ['helium', 'helium'], ['lithium', 'lithium'], ['beryllium', 'beryllium'],
    ['boron', 'boron'], ['carbon', 'carbon'], ['nitrogen', 'nitrogen'], ['oxygen', 'oxygen'],
    ['fluorine', 'fluorine'], ['sodium', 'sodium'], ['magnesium', 'magnesium'], ['aluminium', 'aluminium'],
    ['aluminum', 'aluminium'], ['silicon', 'silicon'], ['phosphorus', 'phosphorus'], ['sulfur', 'sulfur'],
    ['chlorine', 'chlorine'], ['potassium', 'potassium'], ['calcium', 'calcium'], ['titanium', 'titanium'],
    ['chromium', 'chromium'], ['manganese', 'manganese'], ['iron', 'iron'], ['cobalt', 'cobalt'],
    ['nickel', 'nickel'], ['copper', 'copper'], ['zinc', 'zinc'], ['arsenic', 'arsenic'],
    ['selenium', 'selenium'], ['bromine', 'bromine'], ['silver', 'silver'], ['tin', 'tin'],
    ['antimony', 'antimony'], ['barium', 'barium'], ['tungsten', 'tungsten'], ['platinum', 'platinum'],
    ['gold', 'gold'], ['mercury', 'mercury'], ['lead', 'lead'], ['bismuth', 'bismuth'],
    ['thorium', 'thorium'], ['uranium', 'uranium'],
];

export function filterMinerals(allMinerals: Mineral[], searchTerm: string, filters?: SearchFilters): Mineral[] {
    let filtered = allMinerals;

    // Phase 1: Text-Based Search (Logical "OR" across Name, Alias, Category, and Crystal System)
    if (searchTerm) {
        const lowerSearch = searchTerm.toLowerCase().trim();

        // Step 1.1: Fuzzy Crystal System Match
        // If user types "hex", we want to find all minerals with crystal_structure '5' (Hexagonal).
        const matchedSystemCodes = lowerSearch.length >= 3
            ? Object.entries(CRYSTAL_SYSTEM_NAMES)
                .filter(([name]) => name.startsWith(lowerSearch))
                .map(([, code]) => code)
            : Object.entries(CRYSTAL_SYSTEM_NAMES)
                .filter(([name]) => name === lowerSearch)
                .map(([, code]) => code);

        // Step 1.2: Predicate Mapping
        filtered = filtered.filter(m => {
            // Check direct mineral name (e.g. "Quartz")
            if (m.name && m.name.toLowerCase().includes(lowerSearch)) return true;
            
            // Check gemological category (e.g. "Ruby" maps to Corundum)
            if (m.general_name && m.general_name.toLowerCase().includes(lowerSearch)) return true;
            
            // Check chemical/alternative aliases
            if (m.aliases && m.aliases.toLowerCase().includes(lowerSearch)) return true;
            
            // Link search string to numeric crystal system categories
            if (matchedSystemCodes.length > 0 && m.crystal_structure && matchedSystemCodes.includes(m.crystal_structure)) return true;
            
            return false;
        });
    }

    // Phase 2: Numeric & Scalar Range Filtering (Logical "AND")
    
    // Step 2.1: Mohs Hardness (Scratch Resistance)
    if (filters?.minHardness !== undefined) {
        filtered = filtered.filter(m => m.mohs_hardness !== null && m.mohs_hardness >= filters.minHardness!);
    }
    if (filters?.maxHardness !== undefined && filters.maxHardness < 10) {
        filtered = filtered.filter(m => m.mohs_hardness !== null && m.mohs_hardness <= filters.maxHardness!);
    }
    
    // Step 2.2: Crystal Symmetry Grouping
    if (filters?.crystalSystem && filters.crystalSystem !== 'All') {
        const lowerSystem = filters.crystalSystem.toLowerCase();
        const code = CRYSTAL_SYSTEM_NAMES[lowerSystem];
        if (code) {
            filtered = filtered.filter(m => m.crystal_structure === code);
        } else {
            // Fallback for non-standard system strings
            filtered = filtered.filter(m => m.crystal_structure && m.crystal_structure.toLowerCase().includes(lowerSystem));
        }
    }
    
    // Step 2.3: Chemical Composition (Element Presence)
    if (filters?.element && filters.element !== 'All') {
        const lowerElement = filters.element.toLowerCase();
        const matchedElementTuple = ELEMENT_SEARCH.find(([name]) => name === lowerElement);
        if (matchedElementTuple) {
            const [, key] = matchedElementTuple;
            filtered = filtered.filter(m => {
                const val = m[key] as number | null | undefined;
                return val && val > 0; // Value > 0 indicates weight % or presence of the element
            });
        }
    }
    
    // Step 2.4: Data Integrity (High Quality Flag)
    // Curated filter for records with valid physical constants (Hardness, RI, Density).
    if (filters?.highQuality) {
        filtered = filtered.filter(m => {
            const d = m.specific_gravity || (m.calculated_density ? m.calculated_density / 1000 : null);
            return m.mohs_hardness && m.refractive_index && m.refractive_index !== '0' && m.refractive_index !== '0.0' && d && d >= 1 && d <= 5;
        });
    }

    // Phase 3: Physical Constant Range Filtering (Density, RI, Mass, Volume)
    
    // Density (Specific Gravity fallback to calculated density)
    if (filters?.minDensity !== undefined && filters.minDensity > 0) {
        filtered = filtered.filter(m => {
            const d = m.specific_gravity || (m.calculated_density ? m.calculated_density / 1000 : null);
            if (d === null || d === undefined) return !!filters.includeNulls;
            return d >= filters.minDensity!;
        });
    }
    if (filters?.maxDensity !== undefined && filters.maxDensity < 25) {
        filtered = filtered.filter(m => {
            const d = m.specific_gravity || (m.calculated_density ? m.calculated_density / 1000 : null);
            if (d === null || d === undefined) return !!filters.includeNulls;
            return d <= filters.maxDensity!;
        });
    }

    // Optical Refractive Index (Includes estimated RI fallbacks)
    if (filters?.minRI !== undefined && filters.minRI > 0) {
        filtered = filtered.filter(m => {
            let ri = m.refractive_index ? parseFloat(m.refractive_index) : null;
            if (!ri || ri === 0) ri = m.estimated_refractive_index || null; // Support Gladstone-Dale estimates
            if (ri === null || ri === 0) return !!filters.includeNulls;
            return ri >= filters.minRI!;
        });
    }
    if (filters?.maxRI !== undefined && filters.maxRI < 5) {
        filtered = filtered.filter(m => {
            let ri = m.refractive_index ? parseFloat(m.refractive_index) : null;
            if (!ri || ri === 0) ri = m.estimated_refractive_index || null;
            if (ri === null || ri === 0) return !!filters.includeNulls;
            return ri <= filters.maxRI!;
        });
    }

    // Scalar Chemistry: Molar Mass & Volume
    if (filters?.minMolarMass !== undefined && filters.minMolarMass > 0) {
        filtered = filtered.filter(m => {
            if (m.molar_mass === null || m.molar_mass === undefined) return !!filters.includeNulls;
            return m.molar_mass >= filters.minMolarMass!;
        });
    }
    if (filters?.maxMolarMass !== undefined && filters.maxMolarMass < 2000) {
        filtered = filtered.filter(m => {
            if (m.molar_mass === null || m.molar_mass === undefined) return !!filters.includeNulls;
            return m.molar_mass <= filters.maxMolarMass!;
        });
    }

    // Step 2.5: Multi-Element Selection logic ("Must contain ALL selected elements")
    if (filters?.elements && filters.elements.length > 0) {
        filtered = filtered.filter(m => {
            return filters.elements!.every(el => {
                const lowerEl = el.toLowerCase();
                const matchedTuple = ELEMENT_SEARCH.find(([name]) => name === lowerEl);
                if (!matchedTuple) return false;
                const val = m[matchedTuple[1]] as number | null | undefined;
                return val !== null && val !== undefined && val > 0;
            });
        });
    }
    // Single element filter (backwards compat)
    if (filters?.element && filters.element !== 'All' && (!filters.elements || filters.elements.length === 0)) {
        const lowerElement = filters.element.toLowerCase();
        const matchedElementTuple = ELEMENT_SEARCH.find(([name]) => name === lowerElement);
        if (matchedElementTuple) {
            const [, key] = matchedElementTuple;
            filtered = filtered.filter(m => {
                const val = m[key] as number | null | undefined;
                return val && val > 0;
            });
        }
    }
    if (filters?.hasElements) {
        filtered = filtered.filter(m => m.element_count && m.element_count > 0);
    }

    return filtered;
}

export function useMineralSearch(searchTerm: string, filters?: SearchFilters) {
    const { allMinerals, loading } = useMineralCache();
    const [results, setResults] = useState<Mineral[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const debouncedSearch = useDebounce(searchTerm, 300);
    const [exactMatch, setExactMatch] = useState<Mineral | null>(null);

    useEffect(() => {
        setIsLoading(true);

        if (loading) {
            return;
        }

        // Exact match prioritization
        if (debouncedSearch) {
            const lowerSearch = debouncedSearch.toLowerCase().trim();
            const exact = allMinerals.find(m =>
                m.name.toLowerCase() === lowerSearch ||
                (m.general_name && m.general_name.toLowerCase().includes(lowerSearch))
            );
            setExactMatch(exact || null);
        } else {
            setExactMatch(null);
        }

        const filtered = filterMinerals(allMinerals, debouncedSearch, filters);

        // Prepend exact match to the list and remove duplicates
        const finalResults = exactMatch
            ? [exactMatch, ...filtered.filter(m => m.id !== exactMatch.id)]
            : filtered;

        setTotalCount(filtered.length);
        setResults(finalResults);
        setIsLoading(false);

    }, [debouncedSearch, filters, allMinerals, loading, exactMatch]);

    return { results, isLoading, exactMatch, totalCount };
}


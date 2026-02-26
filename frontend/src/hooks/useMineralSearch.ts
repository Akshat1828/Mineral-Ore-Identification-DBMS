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

    if (searchTerm) {
        const lowerSearch = searchTerm.toLowerCase().trim();

        // 2. Check if the search term partially matches a crystal system name
        const matchedSystemCodes = lowerSearch.length >= 3
            ? Object.entries(CRYSTAL_SYSTEM_NAMES)
                .filter(([name]) => name.startsWith(lowerSearch))
                .map(([, code]) => code)
            : Object.entries(CRYSTAL_SYSTEM_NAMES)
                .filter(([name]) => name === lowerSearch)
                .map(([, code]) => code);

        // 4. Filter via name, aliases, general_name, crystal system name

        filtered = filtered.filter(m => {
            // Name match
            if (m.name && m.name.toLowerCase().includes(lowerSearch)) return true;
            // General name match (e.g. Ruby, Sapphire, Emerald)
            if (m.general_name && m.general_name.toLowerCase().includes(lowerSearch)) return true;
            // Alias match
            if (m.aliases && m.aliases.toLowerCase().includes(lowerSearch)) return true;
            // Crystal system name match (e.g. searching "hexa" finds all hexagonal minerals)
            if (matchedSystemCodes.length > 0 && m.crystal_structure && matchedSystemCodes.includes(m.crystal_structure)) return true;
            return false;
        });

        // Exact match prioritization is handled in the hook, not here, to keep logic simple
    }

    // Apply Hard Filters
    if (filters?.minHardness !== undefined) {
        filtered = filtered.filter(m => m.mohs_hardness !== null && m.mohs_hardness >= filters.minHardness!);
    }
    if (filters?.maxHardness !== undefined && filters.maxHardness < 10) {
        filtered = filtered.filter(m => m.mohs_hardness !== null && m.mohs_hardness <= filters.maxHardness!);
    }
    if (filters?.crystalSystem && filters.crystalSystem !== 'All') {
        const lowerSystem = filters.crystalSystem.toLowerCase();
        const code = CRYSTAL_SYSTEM_NAMES[lowerSystem];
        if (code) {
            filtered = filtered.filter(m => m.crystal_structure === code);
        } else {
            filtered = filtered.filter(m => m.crystal_structure && m.crystal_structure.toLowerCase().includes(lowerSystem));
        }
    }
    if (filters?.element && filters.element !== 'All') {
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
    if (filters?.highQuality) {
        filtered = filtered.filter(m => {
            const d = m.specific_gravity || (m.calculated_density ? m.calculated_density / 1000 : null);
            return m.mohs_hardness && m.refractive_index && m.refractive_index !== '0' && m.refractive_index !== '0.0' && d && d >= 1 && d <= 5;
        });
    }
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
    // Refractive Index range
    if (filters?.minRI !== undefined && filters.minRI > 0) {
        filtered = filtered.filter(m => {
            let ri = m.refractive_index ? parseFloat(m.refractive_index) : null;
            if (!ri || ri === 0) ri = m.estimated_refractive_index || null;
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
    // Molar Mass range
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
    // Molar Volume range
    if (filters?.minMolarVolume !== undefined && filters.minMolarVolume > 0) {
        filtered = filtered.filter(m => {
            if (m.molar_volume === null || m.molar_volume === undefined) return !!filters.includeNulls;
            return m.molar_volume >= filters.minMolarVolume!;
        });
    }
    if (filters?.maxMolarVolume !== undefined && filters.maxMolarVolume < 1) {
        filtered = filtered.filter(m => {
            if (m.molar_volume === null || m.molar_volume === undefined) return !!filters.includeNulls;
            return m.molar_volume <= filters.maxMolarVolume!;
        });
    }
    // Specific Gravity range
    if (filters?.minSpecificGravity !== undefined && filters.minSpecificGravity > 0) {
        filtered = filtered.filter(m => {
            if (m.specific_gravity === null || m.specific_gravity === undefined) return !!filters.includeNulls;
            return m.specific_gravity >= filters.minSpecificGravity!;
        });
    }
    if (filters?.maxSpecificGravity !== undefined && filters.maxSpecificGravity < 25) {
        filtered = filtered.filter(m => {
            if (m.specific_gravity === null || m.specific_gravity === undefined) return !!filters.includeNulls;
            return m.specific_gravity <= filters.maxSpecificGravity!;
        });
    }
    // Multi-element filter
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


/*
Core file role:
- Purpose: Side-by-side mineral comparison surface.
- Behavior: Builds normalized comparison rows and renders virtualized table/card comparison views.
- Cross references: src/app/page.tsx, src/components/CrystalViewer.tsx, src/types/mineral.ts.
*/

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import CrystalViewer from './CrystalViewer';
import { Mineral } from '@/types/mineral';
import { TableProperties, Columns3, Eye, EyeOff, RotateCcw } from 'lucide-react';

interface CompareProps {
    minerals: Mineral[];
    onReset?: () => void;
}

// Crystal system name mapping (same as MineralModal)
const CRYSTAL_SYSTEM_MAP: Record<string, string> = {
    '0': 'Unknown', '1': 'Triclinic', '2': 'Monoclinic', '3': 'Orthorhombic',
    '4': 'Tetragonal', '5': 'Hexagonal', '6': 'Trigonal', '7': 'Cubic', '8': 'Amorphous',
};

const CRYSTAL_SHAPE_MAP: Record<string, string> = {
    '1': 'Irregular Prism', '2': 'Elongated Prism', '3': 'Bipyramid',
    '4': 'Elongated Bipyramid', '5': 'Hexagonal Prism', '6': 'Rhombohedron',
    '7': 'Octahedron', '8': 'Amorphous Blob',
};

const GEOMETRY_MAP: Record<string, string> = {
    '1': 'triclinic', '2': 'monoclinic', '3': 'orthorhombic',
    '4': 'tetragonal', '5': 'hexagonal', '6': 'trigonal', '7': 'cubic', '8': 'amorphous',
};

function getCrystalSystemName(cs: string | null): string {
    if (!cs) return 'Unknown';
    return CRYSTAL_SYSTEM_MAP[cs.trim()] || cs;
}

function getCrystalShapeName(cs: string | null): string {
    if (!cs) return 'N/A';
    return CRYSTAL_SHAPE_MAP[cs.trim()] || 'N/A';
}

function getGeometryType(cs: string | null): string {
    if (!cs) return 'unknown';
    return GEOMETRY_MAP[cs.trim()] || 'unknown';
}

// Element symbol → mineral key mapping
const ELEMENT_SYMBOLS: [string, keyof Mineral][] = [
    ['H', 'hydrogen'], ['He', 'helium'], ['Li', 'lithium'], ['Be', 'beryllium'], ['B', 'boron'], ['C', 'carbon'],
    ['N', 'nitrogen'], ['O', 'oxygen'], ['F', 'fluorine'], ['Ne', 'neon'], ['Na', 'sodium'], ['Mg', 'magnesium'],
    ['Al', 'aluminium'], ['Si', 'silicon'], ['P', 'phosphorus'], ['S', 'sulfur'], ['Cl', 'chlorine'], ['Ar', 'argon'],
    ['K', 'potassium'], ['Ca', 'calcium'], ['Sc', 'scandium'], ['Ti', 'titanium'], ['V', 'vanadium'], ['Cr', 'chromium'],
    ['Mn', 'manganese'], ['Fe', 'iron'], ['Co', 'cobalt'], ['Ni', 'nickel'], ['Cu', 'copper'], ['Zn', 'zinc'],
    ['Ga', 'gallium'], ['Ge', 'germanium'], ['As', 'arsenic'], ['Se', 'selenium'], ['Br', 'bromine'],
    ['Rb', 'rubidium'], ['Sr', 'strontium'], ['Y', 'yttrium'], ['Zr', 'zirconium'], ['Nb', 'niobium'], ['Mo', 'molybdenum'],
    ['Ag', 'silver'], ['Sn', 'tin'], ['Sb', 'antimony'], ['Te', 'tellurium'], ['I', 'iodine'],
    ['Ba', 'barium'], ['La', 'lanthanum'], ['Ce', 'cerium'], ['Nd', 'neodymium'],
    ['W', 'tungsten'], ['Pt', 'platinum'], ['Au', 'gold'], ['Hg', 'mercury'], ['Pb', 'lead'], ['Bi', 'bismuth'],
    ['Th', 'thorium'], ['U', 'uranium'],
];

function getElementsPresent(mineral: Mineral): string {
    const present: string[] = [];
    for (const [symbol, key] of ELEMENT_SYMBOLS) {
        const v = mineral[key] as number | null | undefined;
        if (v && v > 0) present.push(symbol);
    }
    return present.length > 0 ? present.join(', ') : '';
}

// All the attributes we want to compare
const COMPARE_ATTRIBUTES = [
    { key: 'general_name', label: 'General Name' },
    { key: 'crystal_system', label: 'Crystal System' },
    { key: 'crystal_shape', label: 'Crystal Shape' },
    { key: 'mohs_hardness', label: 'Mohs Hardness' },
    { key: 'specific_gravity', label: 'Specific Gravity' },
    { key: 'refractive_index', label: 'Refractive Index' },
    { key: 'calculated_density', label: 'Calculated Density' },
    { key: 'molar_mass', label: 'Molar Mass' },
    { key: 'molar_volume', label: 'Molar Volume' },
    { key: 'color', label: 'Color' },
    { key: 'luster', label: 'Luster' },
    { key: 'transparency', label: 'Transparency' },
    { key: 'streak', label: 'Streak' },
    { key: 'diaphaneity', label: 'Diaphaneity' },
    { key: 'optical', label: 'Optical Type' },
    { key: 'dispersion', label: 'Dispersion' },
    { key: 'cleavage', label: 'Cleavage' },
    { key: 'aliases', label: 'Aliases' },
    { key: 'elements_present', label: 'Elements Present' },
];

const COL_WIDTH = 180; // px per mineral column
const PROPERTY_COL_WIDTH = 200; // px for the property name column

export default function CompareSection({ minerals = [], onReset }: CompareProps) {
    const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
    const [hideUnknowns, setHideUnknowns] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [scrollLeft, setScrollLeft] = useState(0);
    const [containerWidth, setContainerWidth] = useState(1200);

    // Auto-switch to table when more than 3 minerals (MUST be before any early return)
    useEffect(() => {
        if (minerals.length > 3 && viewMode === 'cards') {
            setViewMode('table');
        }
    }, [minerals.length, viewMode]);

    // Track scroll position and container width for virtualization
    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        const onScroll = () => setScrollLeft(el.scrollLeft);
        const onResize = () => setContainerWidth(el.clientWidth);
        el.addEventListener('scroll', onScroll, { passive: true });
        const ro = new ResizeObserver(() => onResize());
        ro.observe(el);
        onResize();
        return () => {
            el.removeEventListener('scroll', onScroll);
            ro.disconnect();
        };
    }, [minerals.length]);

    const getMineralColor = (name: string) => {
        const lower = name.toLowerCase();
        if (lower.includes('ruby')) return '#ef4444';
        if (lower.includes('emerald') || lower.includes('malachite')) return '#10b981';
        if (lower.includes('sapphire') || lower.includes('lapis') || lower.includes('azurite')) return '#3b82f6';
        if (lower.includes('amethyst')) return '#8b5cf6';
        if (lower.includes('citrine') || lower.includes('topaz') || lower.includes('gold')) return '#eab308';
        if (lower.includes('rose quartz') || lower.includes('rhodonite')) return '#f472b6';
        if (lower.includes('moissanite') || lower.includes('quartz') || lower.includes('salt') || lower.includes('halite')) return '#ffffff';
        if (lower.includes('obsidian') || lower.includes('coal') || lower.includes('graphite')) return '#171717';
        return '#8b5cf6';
    };

    // Component Logic: Custom value getter that maps database fields (often numeric or raw strings)
    // to human-readable labels. This includes unit formatting and specialized logic for crystal systems.
    const getDisplayValue = (mineral: Mineral, key: string): string | number | null => {
        switch (key) {
            case 'crystal_system':
                // Bridge Case: Convert DB integer codes (1-8) to scientific system names (e.g., Cubic).
                return getCrystalSystemName(mineral.crystal_structure);
            case 'crystal_shape':
                // Geometric Mapping: Link the crystal system to a Three.js primitive shape name.
                return getCrystalShapeName(mineral.crystal_structure);
            case 'elements_present': {
                // Chemical Analysis: Iterate through the element presence columns to build a comma-separated list.
                const els = getElementsPresent(mineral);
                return els || null;
            }
            case 'refractive_index': {
                // Optical Logic: Prioritize the primary Refractive Index (RI).
                // If RI is missing, fallback to the Gladstone-Dale estimation ('(calc)') calculated in the Python ETL phase.
                const hasReal = mineral.refractive_index && mineral.refractive_index !== '0' && mineral.refractive_index !== '0.0';
                if (hasReal) {
                    const strVal = String(mineral.refractive_index).trim();
                    if (/^-?\d*\.?\d+$/.test(strVal)) {
                        const num = Number(strVal);
                        if (!isNaN(num)) return new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(num);
                    }
                    return mineral.refractive_index;
                }
                if (mineral.estimated_refractive_index) {
                    return mineral.estimated_refractive_index.toFixed(3) + ' (calc)';
                }
                return null;
            }
            default: {
                // Fallback: Default numeric formatting for physical properties like density and mass.
                const val = (mineral as any)[key];
                if (val === null || val === undefined || val === '' || val === 0 || val === '0.0') return null;

                // Format numbers up to 3 decimal places for scientific precision.
                const strVal = String(val).trim();
                if (key !== 'id' && key !== 'element_count' && key !== 'crystal_structure') {
                    if (/^-?\d*\.?\d+$/.test(strVal)) {
                        const num = Number(strVal);
                        if (!isNaN(num)) {
                            return new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(num);
                        }
                    }
                }

                return val;
            }
        }
    };

    // Performance Optimization: Precompute the display matrix using useMemo.
    // This transforms the raw mineral list into a attribute-first matrix for the table view,
    // avoiding expensive re-calculation on every horizontal scroll event.
    const displayMatrix = useMemo(() => {
        return COMPARE_ATTRIBUTES.map(attr => ({
            ...attr,
            values: minerals.map(m => getDisplayValue(m, attr.key)),
            isEmpty: minerals.every(m => getDisplayValue(m, attr.key) === null),
        }));
    }, [minerals]);

    // Virtualization Logic: Calculate visible column ranges for large datasets (3000+ records).
    // This allows smooth horizontal scrolling while keeping memory usage at O(visible_minerals).
    const totalWidth = PROPERTY_COL_WIDTH + minerals.length * COL_WIDTH;
    const startCol = Math.max(0, Math.floor((scrollLeft - PROPERTY_COL_WIDTH) / COL_WIDTH) - 2);
    const endCol = Math.min(minerals.length, Math.ceil((scrollLeft + containerWidth - PROPERTY_COL_WIDTH) / COL_WIDTH) + 2);
    const visibleMinerals = minerals.slice(startCol, endCol);

    const leftPad = startCol * COL_WIDTH;
    const rightPad = Math.max(0, (minerals.length - endCol) * COL_WIDTH);
    const visibleRows = displayMatrix.filter(row => !hideUnknowns || !row.isEmpty);

    if (minerals.length === 0) {
        return (
            <section className="w-full max-w-6xl mx-auto mt-32 relative z-10 px-4 text-center">
                <div className="glass-panel rounded-3xl p-12 flex flex-col items-center justify-center min-h-[400px]">
                    <h2 className="text-3xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
                        Comparative Engine
                    </h2>
                    <p className="text-white/60 mb-6 max-w-2xl mx-auto">
                        Add the + icon to compare the minerals. Side-by-side analysis of physical and optical properties.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="w-full max-w-7xl mx-auto mt-32 relative z-10 px-4">
            <div className="text-center mb-12">
                <h2 className="text-4xl font-bold md:text-5xl tracking-tight mb-4">
                    Comparative <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Engine</span>
                </h2>
                <p className="text-white/50">Select minerals using the + icon to see side-by-side analysis.</p>
            </div>

            {/* 3D Visualizer Grid — only show for 3 or fewer minerals */}
            {minerals.length <= 3 && (
                <div className={`grid gap-6 mb-8`} style={{ gridTemplateColumns: `repeat(${minerals.length}, minmax(0, 1fr))` }}>
                    {minerals.map((mineral) => {
                        const ri = mineral.refractive_index ? parseFloat(mineral.refractive_index.substring(0, 4)) || 1.5 : 1.5;
                        const color = getMineralColor(mineral.name);
                        const geoType = getGeometryType(mineral.crystal_structure) as any;

                        return (
                            <div key={mineral.id} className="glass-panel rounded-3xl p-6 flex flex-col h-[400px]">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className="text-2xl font-bold">{mineral.name}</h3>
                                        <p className="text-sm font-mono text-white/50">{getCrystalSystemName(mineral.crystal_structure)} System</p>
                                    </div>
                                    <span className="text-xs text-white/30 bg-white/5 px-2 py-1 rounded-lg">{getCrystalShapeName(mineral.crystal_structure)}</span>
                                </div>
                                <div className="flex-1 w-full relative rounded-2xl overflow-hidden bg-black/40 border border-white/5">
                                    <CrystalViewer properties={{ color, ior: ri, geometryType: geoType, transmission: 1, roughness: 0.1 }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            {minerals.length > 3 && (
                <div className="glass-panel rounded-2xl p-4 mb-8 text-center text-white/40 text-sm">
                    3D previews hidden for {minerals.length} minerals. Showing table comparison only.
                </div>
            )}

            {/* Controls Bar */}
            <div className="glass-panel rounded-2xl p-4 mb-6 flex justify-between items-center px-6">
                <div className="flex gap-2 bg-black/40 p-1 rounded-xl border border-white/10">
                    <button
                        onClick={() => setViewMode('table')}
                        aria-label="View as table"
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${viewMode === 'table' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'}`}
                    >
                        <TableProperties className="w-4 h-4" /> Table
                    </button>
                    {minerals.length <= 3 && (
                        <button
                            onClick={() => setViewMode('cards')}
                            aria-label="View as cards"
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${viewMode === 'cards' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'}`}
                        >
                            <Columns3 className="w-4 h-4" /> Cards
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    {minerals.length > 10 && (
                        <span className="text-xs text-white/30 font-mono">{minerals.length} minerals</span>
                    )}
                    <button
                        onClick={() => setHideUnknowns(!hideUnknowns)}
                        aria-label={hideUnknowns ? "Show Unknown Properties" : "Hide Unknown Properties"}
                        className={`flex items-center gap-2 text-sm px-4 py-2 rounded-xl transition-colors border ${hideUnknowns ? 'bg-primary/20 text-primary border-primary/30' : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10 hover:text-white'
                            }`}
                    >
                        {hideUnknowns ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        {hideUnknowns ? 'Hidden Unknowns' : 'Hide Unknowns'}
                    </button>
                    {onReset && (
                        <button
                            onClick={onReset}
                            aria-label="Clear all comparisons"
                            className="flex items-center gap-2 text-sm px-4 py-2 rounded-xl transition-colors border bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20 hover:text-red-300"
                        >
                            <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Data Section */}
            {viewMode === 'table' ? (
                <div className="glass-panel rounded-3xl overflow-hidden">
                    <div ref={scrollRef} className="overflow-x-auto will-change-scroll" style={{ contain: 'layout style' }}>
                        <table className="w-full text-left border-collapse" style={{ minWidth: `${totalWidth}px`, tableLayout: 'fixed' }}>
                            <colgroup>
                                <col style={{ width: `${PROPERTY_COL_WIDTH}px` }} />
                                {leftPad > 0 && <col style={{ width: `${leftPad}px` }} />}
                                {visibleMinerals.map(m => (
                                    <col key={m.id} style={{ width: `${COL_WIDTH}px` }} />
                                ))}
                                {rightPad > 0 && <col style={{ width: `${rightPad}px` }} />}
                            </colgroup>
                            <thead>
                                <tr className="bg-black/40 border-b border-white/10 text-xs uppercase tracking-widest text-white/50">
                                    <th className="p-4 font-medium sticky left-0 bg-black/80 z-10">Property</th>
                                    {leftPad > 0 && <th />}
                                    {visibleMinerals.map(m => (
                                        <th key={m.id} className="p-4 font-medium border-l border-white/5 truncate">{m.name}</th>
                                    ))}
                                    {rightPad > 0 && <th />}
                                </tr>
                            </thead>
                            <tbody>
                                {visibleRows.map(row => (
                                    <tr key={row.key} className="border-b border-white/5 hover:bg-white/[0.03]">
                                        <td className="p-4 text-white/70 sticky left-0 bg-[#0a0a0c]/90 z-10">{row.label}</td>
                                        {leftPad > 0 && <td />}
                                        {visibleMinerals.map((m, i) => {
                                            const val = row.values[startCol + i];
                                            return (
                                                <td key={m.id} className="p-4 font-mono text-sm border-l border-white/5 truncate">
                                                    {val === null ? <span className="text-white/30 italic">Unknown</span> : String(val)}
                                                </td>
                                            );
                                        })}
                                        {rightPad > 0 && <td />}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className={`grid gap-6`} style={{ gridTemplateColumns: `repeat(${minerals.length}, minmax(0, 1fr))` }}>
                    {minerals.map((mineral) => (
                        <div key={mineral.id} className="glass-panel rounded-3xl p-6">
                            <h4 className="font-bold text-xl border-b border-white/10 pb-4 mb-4">{mineral.name}</h4>
                            <div className="space-y-3">
                                {visibleRows.map(row => {
                                    const idx = minerals.indexOf(mineral);
                                    const val = row.values[idx];

                                    return (
                                        <div key={row.key} className="flex flex-col border-b border-white/5 pb-2 last:border-0">
                                            <span className="text-xs text-white/50 tracking-widest uppercase mb-1">{row.label}</span>
                                            <span className="font-mono text-sm">
                                                {val === null ? <span className="text-white/30 italic">Unknown</span> : String(val)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

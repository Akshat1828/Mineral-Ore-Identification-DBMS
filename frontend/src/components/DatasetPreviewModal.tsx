/*
Core file role:
- Purpose: High-volume dataset browsing modal with virtualization.
- Behavior: Reuses global filters/search, renders visible table window, and supports compare/export actions.
- Cross references: src/hooks/useMineralSearch.ts, src/context/MineralContext.tsx, src/app/page.tsx.
*/

import React, { useState, useMemo, useEffect, useRef, useCallback, memo } from 'react';
import { X, Database, Search, Maximize2, Minimize2, Loader2, Download, RefreshCw, SlidersHorizontal, RotateCcw, ChevronDown, Check, Plus, ChevronsUp, ListPlus, FileDown } from 'lucide-react';
import { useMineralCache } from '@/context/MineralContext';
import { SearchFilters, filterMinerals, ELEMENT_SEARCH } from '@/hooks/useMineralSearch';
import FilterDropdown from './FilterDropdown';
import StyledRange from './StyledRange';
import { Mineral } from '@/types/mineral';

interface DatasetPreviewModalProps {
    onClose: () => void;
    filters: SearchFilters;
    setFilters: (filters: SearchFilters) => void;
    searchTerm: string;
    setSearchTerm: (term: string) => void;
    onSelectMineral?: (mineral: Mineral) => void;
    compareList?: Mineral[];
    onToggleCompare?: (mineral: Mineral) => void;
    onBatchCompare?: (minerals: Mineral[], action: 'add' | 'remove') => void;
}

const HIDDEN_COLUMNS = new Set(['id', 'image_url', 'dynamic_density', 'ri_is_estimated']);

// Track if minerals were already cached across modal opens
let wasAlreadyCached = false;

// Display-friendly column name overrides
const COLUMN_LABELS: Record<string, string> = {
    crystal_structure: 'Crystal System (Code)',
    crystal_system_name: 'Crystal System',
    calculated_density: 'Calculated Density',
    estimated_refractive_index: 'Est. Refractive Index',
    mohs_hardness: 'Mohs Hardness',
    specific_gravity: 'Specific Gravity',
    refractive_index: 'Refractive Index',
    molar_mass: 'Molar Mass',
    molar_volume: 'Molar Volume',
    crystal_lattice: 'Crystal Lattice',
    notable_occurrences: 'Notable Occurrences',
    price_live_inr: 'Price (Live ₹)',
    price_estimate_inr: 'Price (Est. ₹)',
    element_count: 'Element Count',
    hydrated_water: 'Hydrated Water',
};

function formatKey(key: string): string {
    if (COLUMN_LABELS[key]) return COLUMN_LABELS[key];
    return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * formatCellValue: Scientific data formatter for the table cells.
 * Maps raw database values (JSON, Nulls, Floats) to human-readable strings.
 */
function formatCellValue(col: string, val: unknown): React.ReactNode {
    if (val === null || val === undefined || val === '' || val === 0 || val === '0.0') {
        return <span className="italic text-white/20">NULL</span>;
    }
    if (typeof val === 'object') return JSON.stringify(val);

    // Currency formatting (₹ INR for Indian Market context)
    if (col.includes('price')) {
        const num = Number(val);
        if (!isNaN(num) && num > 0) {
            return <span className="text-green-400 font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num)}</span>;
        }
    }

    // Precision formatting (3 decimal places for scientific measurements)
    const strVal = String(val).trim();
    if (col !== 'id' && col !== 'element_count' && col !== 'crystal_structure') {
        if (/^-?\d*\.?\d+$/.test(strVal)) {
            const num = Number(strVal);
            if (!isNaN(num)) {
                return new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(num);
            }
        }
    }

    return String(val);
}

// Virtual Window Configuration (Only 20-30 rows are DOM-alive at a time)
const BUFFER_ROWS = 10;
const ROW_HEIGHT = 42;

/**
 * MemoizedRow: Prevents unnecessary heavy re-renders in the 3,000-row list.
 * Only re-renders if selection state or compare status changes.
 */
const MemoizedRow = memo(function MemoizedRow({ mineral, index, columns, isInCompare, onToggleCompare, onSelectMineral }: {
    mineral: Mineral, index: number, columns: string[], isInCompare: boolean,
    onToggleCompare?: (m: Mineral) => void, onSelectMineral?: (m: Mineral) => void
}) {
    return (
        <tr className="hover:bg-white/[0.04] transition-colors group" style={{ height: ROW_HEIGHT }}>
            <td className="p-3 pl-5 text-white/20 font-mono text-xs">{index + 1}</td>
            {onToggleCompare && (
                <td className="p-3 border-l border-white/5">
                    <button
                        onClick={() => onToggleCompare(mineral)}
                        aria-label={isInCompare ? "Remove from Compare" : "Add to Compare"}
                        className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors border ${isInCompare ? 'bg-primary text-white border-primary' : 'bg-white/5 border-white/20 text-white/40 hover:bg-white/15 hover:text-white'}`}
                        title={isInCompare ? 'Remove from Compare' : 'Add to Compare'}
                    >
                        {isInCompare ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    </button>
                </td>
            )}
            {columns.map(col => {
                let colClass = "p-3 border-l border-white/5 max-w-[260px] truncate text-white/70";

                if (col === 'name') {
                    colClass = "p-3 border-l border-white/5 max-w-[260px] truncate font-bold text-primary group-hover:text-white transition-colors cursor-pointer hover:underline";
                } else if (col === 'general_name') {
                    colClass = "p-3 border-l border-white/5 max-w-[260px] truncate text-white/70";
                }

                return (
                    <td key={col}
                        className={colClass}
                        title={(mineral as any)[col] != null && (mineral as any)[col] !== '' ? String((mineral as any)[col]) : undefined}
                        onClick={col === 'name' && onSelectMineral ? () => onSelectMineral(mineral) : undefined}
                    >
                        {formatCellValue(col, (mineral as any)[col])}
                    </td>
                );
            })}
        </tr>
    );
});

export function DatasetPreviewModal({ onClose, filters, setFilters, searchTerm, setSearchTerm, onSelectMineral, compareList = [], onToggleCompare, onBatchCompare }: DatasetPreviewModalProps) {
    const { allMinerals, loading } = useMineralCache();
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showReady, setShowReady] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [isFirstLoad] = useState(() => !wasAlreadyCached);

    // Count active filters for badge
    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.minHardness) count++;
        if (filters.maxHardness !== undefined && filters.maxHardness < 10) count++;
        if (filters.minDensity) count++;
        if (filters.maxDensity !== undefined && filters.maxDensity < 25) count++;
        if (filters.minSpecificGravity) count++;
        if (filters.maxSpecificGravity !== undefined && filters.maxSpecificGravity < 25) count++;
        if (filters.minRI) count++;
        if (filters.maxRI !== undefined && filters.maxRI < 5) count++;
        if (filters.minMolarMass) count++;
        if (filters.maxMolarMass !== undefined && filters.maxMolarMass < 2000) count++;
        if (filters.minMolarVolume) count++;
        if (filters.maxMolarVolume !== undefined && filters.maxMolarVolume < 1) count++;
        if (filters.crystalSystem && filters.crystalSystem !== 'All') count++;
        if (filters.elements && filters.elements.length > 0) count++;
        if (filters.highQuality) count++;
        if (filters.includeNulls) count++;
        if (searchTerm.trim()) count++;
        return count;
    }, [filters, searchTerm]);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [scrollTop, setScrollTop] = useState(0);
    const [containerHeight, setContainerHeight] = useState(600);

    // Mark cache as ready
    useEffect(() => {
        if (!loading && allMinerals.length > 0) {
            wasAlreadyCached = true;
        }
    }, [loading, allMinerals]);

    // Prevent main page scroll bleed
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, []);

    // Loading animation timing
    useEffect(() => {
        if (!loading) {
            const delay = isFirstLoad ? 1500 : 400;
            const timer = setTimeout(() => setShowReady(true), delay);
            return () => clearTimeout(timer);
        }
    }, [loading, isFirstLoad]);

    const isDataReady = showReady && !loading;

    const filtered = useMemo(() => {
        return filterMinerals(allMinerals, searchTerm, filters);
    }, [searchTerm, filters, allMinerals]);


    const columns = useMemo(() => {
        if (allMinerals.length === 0) return [];
        const allKeys = Object.keys(allMinerals[0]).filter(k => !HIDDEN_COLUMNS.has(k));

        // Define preferred column order (priority columns first, rest follow naturally)
        const priorityOrder = [
            'name', 'general_name', 'crystal_structure', 'crystal_system_name', 'mohs_hardness',
            'specific_gravity', 'refractive_index', 'estimated_refractive_index',
            'molar_mass', 'molar_volume', 'calculated_density', 'crystal_lattice',
            'color', 'streak', 'luster', 'diaphaneity', 'transparency', 'optical',
            'dispersion', 'formula', 'aliases', 'notable_occurrences',
            'price_live_inr', 'price_estimate_inr',
            'hydrated_water', 'element_count',
            // Individual element columns follow naturally after this
        ];

        const ordered: string[] = [];
        for (const col of priorityOrder) {
            if (allKeys.includes(col)) ordered.push(col);
        }
        // Add remaining columns after priority ones
        for (const col of allKeys) {
            if (!ordered.includes(col)) ordered.push(col);
        }
        return ordered;
    }, [allMinerals]);

    // Scroll handler for virtualized table
    const handleScroll = useCallback(() => {
        if (scrollContainerRef.current) {
            setScrollTop(scrollContainerRef.current.scrollTop);
        }
    }, []);

    // Measure container height
    useEffect(() => {
        if (scrollContainerRef.current) {
            const ro = new ResizeObserver(entries => {
                setContainerHeight(entries[0].contentRect.height);
            });
            ro.observe(scrollContainerRef.current);
            return () => ro.disconnect();
        }
    }, [isDataReady]);

    // Calculate visible row range
    const totalTableHeight = filtered.length * ROW_HEIGHT;
    const headerHeight = 36; // sticky header height
    const startIdx = Math.max(0, Math.floor((scrollTop - headerHeight) / ROW_HEIGHT) - BUFFER_ROWS);
    const endIdx = Math.min(filtered.length, Math.ceil((scrollTop - headerHeight + containerHeight) / ROW_HEIGHT) + BUFFER_ROWS);
    const visibleRows = filtered.slice(startIdx, endIdx);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md" style={{ padding: isFullscreen ? 0 : undefined }}>

            {/* Loading/Download overlay */}
            {!isDataReady && (
                <div className="absolute inset-0 z-[200] flex flex-col items-center justify-center bg-black/90 backdrop-blur-lg">
                    <div className="relative mb-8">
                        <div className="w-20 h-20 rounded-full border-4 border-white/5 border-t-primary animate-spin" />
                        {isFirstLoad ? (
                            <Download className="w-8 h-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                        ) : (
                            <Database className="w-8 h-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                        )}
                    </div>

                    {isFirstLoad ? (
                        <>
                            <h3 className="text-xl font-bold text-white mb-2">Downloading Mineral Database</h3>
                            <p className="text-white/40 font-mono text-sm animate-pulse">Fetching 3,112 records from Supabase...</p>
                            <div className="mt-6 w-48 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-primary to-accent rounded-full" style={{ animation: 'downloadProgress 1.5s ease-in-out infinite' }} />
                            </div>
                            <style dangerouslySetInnerHTML={{
                                __html: `
                                @keyframes downloadProgress {
                                    0% { width: 10%; }
                                    50% { width: 75%; }
                                    100% { width: 95%; }
                                }
                            ` }} />
                        </>
                    ) : (
                        <>
                            <h3 className="text-xl font-bold text-white mb-2">Loading Dataset</h3>
                            <p className="text-white/40 font-mono text-sm animate-pulse">Preparing cached data...</p>
                        </>
                    )}

                    <div className="mt-4 flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                </div>
            )}

            <div className={`relative glass-panel overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-300 border border-white/20 transition-opacity ${isDataReady ? 'opacity-100' : 'opacity-0'} ${isFullscreen ? 'w-full h-full rounded-none' : 'w-[95vw] max-w-7xl h-[90vh] rounded-3xl m-4'}`}>
                {/* Header — single row, left-aligned */}
                <div className="flex items-center gap-3 p-4 border-b border-white/10 shrink-0 flex-wrap">
                    <div className="p-2 bg-primary/20 text-primary rounded-lg">
                        <Database className="w-5 h-5" />
                    </div>
                    <div className="mr-auto">
                        <h2 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent leading-tight">Dataset Preview</h2>
                        <p className="text-white/40 text-[10px] font-mono">
                            {loading ? 'Loading...' : `${filtered.length.toLocaleString()} / ${allMinerals.length.toLocaleString()} · ${columns.length} cols`}
                        </p>
                    </div>

                    {/* Search */}
                    <div className="bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 flex items-center gap-2 flex-1 min-w-[180px] max-w-xs">
                        <Search className="w-4 h-4 text-white/40" />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-transparent border-none outline-none text-sm w-full placeholder:text-white/20"
                        />
                    </div>

                    {/* Add All to Compare — uses batch function */}
                    {onBatchCompare && (
                        <button
                            onClick={() => {
                                const allInCompare = filtered.length > 0 && filtered.every((m: any) => compareList.some((c: Mineral) => c.id === m.id));
                                if (allInCompare) {
                                    onBatchCompare(filtered as Mineral[], 'remove');
                                } else {
                                    onBatchCompare(filtered as Mineral[], 'add');
                                }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border whitespace-nowrap ${compareList.length > 0 && filtered.length > 0 && filtered.every((m: any) => compareList.some((c: Mineral) => c.id === m.id))
                                ? 'bg-primary/20 text-primary border-primary/30'
                                : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10'
                                }`}
                            title="Add/Remove all filtered minerals to comparison"
                        >
                            <ListPlus className="w-3.5 h-3.5" />
                            {compareList.length > 0 && filtered.length > 0 && filtered.every((m: any) => compareList.some((c: Mineral) => c.id === m.id)) ? 'Remove All' : 'Add All'}
                        </button>
                    )}

                    {/* Export CSV */}
                    <button
                        onClick={() => {
                            if (filtered.length === 0) return;
                            const csvColumns = columns;
                            const header = csvColumns.map(c => formatKey(c)).join(',');
                            const rows = filtered.map((m: any) =>
                                csvColumns.map(col => {
                                    const val = m[col];
                                    if (val === null || val === undefined) return '';
                                    const str = String(val).replace(/"/g, '""');
                                    return `"${str}"`;
                                }).join(',')
                            );
                            const csv = [header, ...rows].join('\n');
                            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `minerals_${filtered.length}_records.csv`;
                            a.click();
                            URL.revokeObjectURL(url);
                        }}
                        aria-label="Export dataset to CSV"
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border bg-white/5 text-white/50 border-white/10 hover:bg-white/10 whitespace-nowrap"
                        title="Export currently filtered data as CSV"
                    >
                        <FileDown className="w-3.5 h-3.5" />
                        Export CSV
                    </button>

                    {/* Filters */}
                    <button
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        aria-label="Toggle advanced settings"
                        className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 relative border ${showAdvanced ? 'bg-primary border-primary text-white' : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'}`}
                    >
                        <SlidersHorizontal className="w-4 h-4" />
                        <span className="text-xs font-medium">Filters</span>
                        {activeFilterCount > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] flex items-center justify-center rounded-full bg-accent text-white text-[9px] font-bold px-0.5 shadow-lg shadow-accent/30">
                                {activeFilterCount}
                            </span>
                        )}
                    </button>

                    {/* Fullscreen */}
                    <button
                        onClick={() => setIsFullscreen(!isFullscreen)}
                        aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                        className="p-2 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white transition-colors"
                        title={isFullscreen ? 'Exit Fullscreen' : 'Go Fullscreen'}
                    >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>

                    {/* Close */}
                    <button
                        onClick={onClose}
                        aria-label="Close dataset view"
                        className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Advanced Filters Overlay / Row */}
                {showAdvanced && (
                    <div className="px-4 pb-4 shrink-0">
                        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 animate-in fade-in slide-in-from-top-2 max-h-[60vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(139,92,246,0.3)_transparent]">
                            <div className="flex justify-between items-center mb-5">
                                <h3 className="text-[10px] text-white/30 uppercase tracking-widest font-bold flex items-center gap-2">
                                    <SlidersHorizontal className="w-3 h-3 text-primary" />
                                    Advanced Dataset Filters
                                </h3>
                                <button onClick={() => { setFilters({}); setSearchTerm(''); }} className="text-[10px] text-white/30 hover:text-white flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/5 transition-colors uppercase tracking-widest border border-white/5 hover:border-white/10">
                                    <RotateCcw className="w-2.5 h-2.5" /> Reset All
                                </button>
                            </div>

                            {/* Section 1: Physical Property Ranges */}
                            <div className="mb-5">
                                <h4 className="text-[11px] text-white/50 uppercase tracking-widest mb-3 font-semibold flex items-center gap-2">
                                    <span className="w-3 h-px bg-white/20" />Physical Properties
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-5">
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-white/60 uppercase tracking-widest font-medium">Mohs Hardness</label>
                                            <span className="text-xs font-mono text-primary font-bold">{filters.minHardness || 0} – {filters.maxHardness ?? 10}</span>
                                        </div>
                                        <StyledRange min={0} max={10} step={0.5} value={filters.minHardness || 0} onChange={(v) => setFilters({ ...filters, minHardness: v })} className="mb-1.5" />
                                        <StyledRange min={0} max={10} step={0.5} value={filters.maxHardness ?? 10} onChange={(v) => setFilters({ ...filters, maxHardness: v })} />
                                        <div className="flex justify-between text-[10px] text-white/30 mt-1"><span>Soft (Talc)</span><span>Hard (Diamond)</span></div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-white/60 uppercase tracking-widest font-medium">Density <span className="normal-case text-white/30">(g/cm³)</span></label>
                                            <span className="text-xs font-mono text-primary font-bold">{filters.minDensity || 0} – {filters.maxDensity ?? 25}</span>
                                        </div>
                                        <StyledRange min={0} max={25} step={0.5} value={filters.minDensity || 0} onChange={(v) => setFilters({ ...filters, minDensity: v })} className="mb-1.5" />
                                        <StyledRange min={0} max={25} step={0.5} value={filters.maxDensity ?? 25} onChange={(v) => setFilters({ ...filters, maxDensity: v })} />
                                        <div className="flex justify-between text-[10px] text-white/30 mt-1"><span>Light</span><span>Ultra-dense</span></div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-white/60 uppercase tracking-widest font-medium">Specific Gravity</label>
                                            <span className="text-xs font-mono text-primary font-bold">{filters.minSpecificGravity || 0} – {filters.maxSpecificGravity ?? 25}</span>
                                        </div>
                                        <StyledRange min={0} max={25} step={0.5} value={filters.minSpecificGravity || 0} onChange={(v) => setFilters({ ...filters, minSpecificGravity: v })} className="mb-1.5" />
                                        <StyledRange min={0} max={25} step={0.5} value={filters.maxSpecificGravity ?? 25} onChange={(v) => setFilters({ ...filters, maxSpecificGravity: v })} />
                                        <div className="flex justify-between text-[10px] text-white/30 mt-1"><span>Low</span><span>High</span></div>
                                    </div>
                                </div>
                            </div>

                            {/* Section 2: Optical & Chemical Ranges */}
                            <div className="mb-5 pt-4 border-t border-white/5">
                                <h4 className="text-[11px] text-white/50 uppercase tracking-widest mb-3 font-semibold flex items-center gap-2">
                                    <span className="w-3 h-px bg-white/20" />Optical &amp; Chemical Ranges
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-5">
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-white/60 uppercase tracking-widest font-medium">Refractive Index</label>
                                            <span className="text-xs font-mono text-primary font-bold">{filters.minRI || 0} – {filters.maxRI ?? 5}</span>
                                        </div>
                                        <StyledRange min={0} max={5} step={0.05} value={filters.minRI || 0} onChange={(v) => setFilters({ ...filters, minRI: v })} className="mb-1.5" />
                                        <StyledRange min={0} max={5} step={0.05} value={filters.maxRI ?? 5} onChange={(v) => setFilters({ ...filters, maxRI: v })} />
                                        <div className="flex justify-between text-[10px] text-white/30 mt-1"><span>Low brilliance</span><span>High brilliance</span></div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-white/60 uppercase tracking-widest font-medium">Molar Mass <span className="normal-case text-white/30">(g/mol)</span></label>
                                            <span className="text-xs font-mono text-primary font-bold">{filters.minMolarMass || 0} – {filters.maxMolarMass ?? 2000}</span>
                                        </div>
                                        <StyledRange min={0} max={2000} step={10} value={filters.minMolarMass || 0} onChange={(v) => setFilters({ ...filters, minMolarMass: v })} className="mb-1.5" />
                                        <StyledRange min={0} max={2000} step={10} value={filters.maxMolarMass ?? 2000} onChange={(v) => setFilters({ ...filters, maxMolarMass: v })} />
                                        <div className="flex justify-between text-[10px] text-white/30 mt-1"><span>Simple formulae</span><span>Complex formulae</span></div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-white/60 uppercase tracking-widest font-medium">Molar Volume <span className="normal-case text-white/30">(L/mol)</span></label>
                                            <span className="text-xs font-mono text-primary font-bold">{filters.minMolarVolume || 0} – {filters.maxMolarVolume ?? 1}</span>
                                        </div>
                                        <StyledRange min={0} max={1} step={0.01} value={filters.minMolarVolume || 0} onChange={(v) => setFilters({ ...filters, minMolarVolume: v })} className="mb-1.5" />
                                        <StyledRange min={0} max={1} step={0.01} value={filters.maxMolarVolume ?? 1} onChange={(v) => setFilters({ ...filters, maxMolarVolume: v })} />
                                        <div className="flex justify-between text-[10px] text-white/30 mt-1"><span>Compact</span><span>Spacious</span></div>
                                    </div>
                                </div>
                            </div>

                            {/* Section 3: Dropdowns & Element Selection */}
                            <div className="pt-4 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-6 mb-5">
                                <div>
                                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Crystal System</label>
                                    <FilterDropdown
                                        value={filters.crystalSystem || 'All'}
                                        onChange={(val) => setFilters({ ...filters, crystalSystem: val })}
                                        options={[
                                            { value: 'All', label: 'All Systems' },
                                            { value: 'Triclinic', label: 'Triclinic' },
                                            { value: 'Monoclinic', label: 'Monoclinic' },
                                            { value: 'Orthorhombic', label: 'Orthorhombic' },
                                            { value: 'Tetragonal', label: 'Tetragonal' },
                                            { value: 'Hexagonal', label: 'Hexagonal' },
                                            { value: 'Trigonal', label: 'Trigonal' },
                                            { value: 'Cubic', label: 'Cubic / Isometric' },
                                            { value: 'Amorphous', label: 'Amorphous' },
                                            { value: 'Unknown', label: 'Unknown' },
                                        ]}
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">
                                        Contains Elements {filters.elements && filters.elements.length > 0 && <span className="text-primary">({filters.elements.length} selected)</span>}
                                    </label>
                                    <FilterDropdown
                                        value="All"
                                        onChange={(v) => {
                                            if (v === 'All') return;
                                            const current = filters.elements || [];
                                            if (!current.includes(v)) {
                                                setFilters({ ...filters, elements: [...current, v] });
                                            }
                                        }}
                                        options={[
                                            { value: 'All', label: 'Add element...' },
                                            { value: 'Oxygen', label: 'Oxygen (O)', group: 'Common' },
                                            { value: 'Silicon', label: 'Silicon (Si)', group: 'Common' },
                                            { value: 'Iron', label: 'Iron (Fe)', group: 'Common' },
                                            { value: 'Calcium', label: 'Calcium (Ca)', group: 'Common' },
                                            { value: 'Aluminium', label: 'Aluminium (Al)', group: 'Common' },
                                            { value: 'Magnesium', label: 'Magnesium (Mg)', group: 'Common' },
                                            { value: 'Sodium', label: 'Sodium (Na)', group: 'Common' },
                                            { value: 'Potassium', label: 'Potassium (K)', group: 'Common' },
                                            { value: 'Hydrogen', label: 'Hydrogen (H)', group: 'Common' },
                                            { value: 'Carbon', label: 'Carbon (C)', group: 'Common' },
                                            { value: 'Sulfur', label: 'Sulfur (S)', group: 'Non-metals' },
                                            { value: 'Fluorine', label: 'Fluorine (F)', group: 'Non-metals' },
                                            { value: 'Phosphorus', label: 'Phosphorus (P)', group: 'Non-metals' },
                                            { value: 'Chlorine', label: 'Chlorine (Cl)', group: 'Non-metals' },
                                            { value: 'Nitrogen', label: 'Nitrogen (N)', group: 'Non-metals' },
                                            { value: 'Boron', label: 'Boron (B)', group: 'Non-metals' },
                                            { value: 'Selenium', label: 'Selenium (Se)', group: 'Non-metals' },
                                            { value: 'Arsenic', label: 'Arsenic (As)', group: 'Non-metals' },
                                            { value: 'Bromine', label: 'Bromine (Br)', group: 'Non-metals' },
                                            { value: 'Titanium', label: 'Titanium (Ti)', group: 'Transition Metals' },
                                            { value: 'Manganese', label: 'Manganese (Mn)', group: 'Transition Metals' },
                                            { value: 'Chromium', label: 'Chromium (Cr)', group: 'Transition Metals' },
                                            { value: 'Copper', label: 'Copper (Cu)', group: 'Transition Metals' },
                                            { value: 'Zinc', label: 'Zinc (Zn)', group: 'Transition Metals' },
                                            { value: 'Cobalt', label: 'Cobalt (Co)', group: 'Transition Metals' },
                                            { value: 'Nickel', label: 'Nickel (Ni)', group: 'Transition Metals' },
                                            { value: 'Tungsten', label: 'Tungsten (W)', group: 'Transition Metals' },
                                            { value: 'Silver', label: 'Silver (Ag)', group: 'Transition Metals' },
                                            { value: 'Gold', label: 'Gold (Au)', group: 'Transition Metals' },
                                            { value: 'Platinum', label: 'Platinum (Pt)', group: 'Transition Metals' },
                                            { value: 'Mercury', label: 'Mercury (Hg)', group: 'Transition Metals' },
                                            { value: 'Lead', label: 'Lead (Pb)', group: 'Heavy Metals' },
                                            { value: 'Tin', label: 'Tin (Sn)', group: 'Heavy Metals' },
                                            { value: 'Bismuth', label: 'Bismuth (Bi)', group: 'Heavy Metals' },
                                            { value: 'Antimony', label: 'Antimony (Sb)', group: 'Heavy Metals' },
                                            { value: 'Barium', label: 'Barium (Ba)', group: 'Heavy Metals' },
                                            { value: 'Uranium', label: 'Uranium (U)', group: 'Rare & Radioactive' },
                                            { value: 'Thorium', label: 'Thorium (Th)', group: 'Rare & Radioactive' },
                                            { value: 'Lithium', label: 'Lithium (Li)', group: 'Rare & Radioactive' },
                                            { value: 'Beryllium', label: 'Beryllium (Be)', group: 'Rare & Radioactive' },
                                        ]}
                                    />
                                    {/* Selected element pills */}
                                    {filters.elements && filters.elements.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 mt-2">
                                            {filters.elements.map(el => (
                                                <span key={el} className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-full border border-primary/30">
                                                    {el}
                                                    <button onClick={() => setFilters({ ...filters, elements: filters.elements!.filter(e => e !== el) })} className="hover:text-white transition-colors">×</button>
                                                </span>
                                            ))}
                                            <button onClick={() => setFilters({ ...filters, elements: [] })} className="text-[10px] text-white/30 hover:text-white/60 px-1">clear all</button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Section 4: Toggle Switches */}
                            <div className="pt-4 border-t border-white/5 flex flex-wrap items-center gap-6">
                                <label className="flex items-center gap-2 cursor-pointer text-sm" onClick={() => setFilters({ ...filters, highQuality: !filters.highQuality })}>
                                    <div className={`w-9 h-5 rounded-full transition-colors relative ${filters.highQuality ? 'bg-primary' : 'bg-white/10'}`}>
                                        <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${filters.highQuality ? 'left-[18px]' : 'left-0.5'}`} />
                                    </div>
                                    <span className="text-white/60">High Quality</span>
                                    <span className="text-[10px] text-white/25">(hardness + refractive index)</span>
                                </label>

                                <label className="flex items-center gap-2 cursor-pointer text-sm" onClick={() => setFilters({ ...filters, includeNulls: !filters.includeNulls })}>
                                    <div className={`w-9 h-5 rounded-full transition-colors relative ${filters.includeNulls ? 'bg-accent' : 'bg-white/10'}`}>
                                        <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${filters.includeNulls ? 'left-[18px]' : 'left-0.5'}`} />
                                    </div>
                                    <span className="text-white/60">Include Null Values</span>
                                    <span className="text-[10px] text-white/25">(show minerals with missing data)</span>
                                </label>
                            </div>

                        </div>
                    </div>
                )}


                {/* Virtualized Table */}
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="flex-1 overflow-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.1)_transparent]"
                    style={{ willChange: 'transform' }}
                >
                    {loading ? (
                        <div className="h-full w-full flex flex-col items-center justify-center gap-4">
                            <Loader2 className="w-10 h-10 text-primary animate-spin" />
                            <p className="text-white/50 font-mono text-sm animate-pulse">Caching 3,112 minerals into browser memory...</p>
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse whitespace-nowrap text-sm">
                            <thead className="sticky top-0 bg-black/90 backdrop-blur-xl z-20 shadow-lg">
                                <tr className="border-b border-white/10 text-[10px] uppercase tracking-widest text-white/40">
                                    <th className="p-3 pl-5 font-semibold w-10">#</th>
                                    {onToggleCompare && <th className="p-3 font-semibold border-l border-white/5 w-10" title="Add to Compare">⚡</th>}
                                    {columns.map(col => (
                                        <th key={col} className="p-3 font-semibold border-l border-white/5">
                                            {formatKey(col)}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {/* Top spacer for virtualization */}
                                {startIdx > 0 && (
                                    <tr><td style={{ height: startIdx * ROW_HEIGHT, padding: 0 }} colSpan={columns.length + (onToggleCompare ? 2 : 1)} /></tr>
                                )}
                                {visibleRows.map((r: any, i: number) => {
                                    const idx = startIdx + i;
                                    const isInCompare = compareList.some((m: Mineral) => m.id === r.id);
                                    return (
                                        <MemoizedRow
                                            key={r.id || idx}
                                            mineral={r}
                                            index={idx}
                                            columns={columns}
                                            isInCompare={isInCompare}
                                            onToggleCompare={onToggleCompare}
                                            onSelectMineral={onSelectMineral}
                                        />
                                    );
                                })}
                                {/* Bottom spacer */}
                                {endIdx < filtered.length && (
                                    <tr><td style={{ height: (filtered.length - endIdx) * ROW_HEIGHT, padding: 0 }} colSpan={columns.length + (onToggleCompare ? 2 : 1)} /></tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Slim status bar */}
                <div className="shrink-0 px-6 py-2 border-t border-white/5 bg-black/30 text-xs text-white/30 flex items-center justify-between">
                    <span>Scroll horizontally to see all {columns.length} columns · Vertically for all {filtered.length.toLocaleString()} rows</span>
                    <span className="font-mono">↑↓ scroll to browse</span>
                </div>
            </div>

            {/* Scroll to top inside dataset modal */}
            {
                scrollTop > 300 && (
                    <button
                        onClick={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                        className="absolute bottom-16 right-6 z-[150] w-10 h-10 rounded-full bg-primary/80 hover:bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/30 transition-all hover:scale-110 border border-white/20"
                        title="Scroll to Top"
                    >
                        <ChevronsUp className="w-4 h-4" />
                    </button>
                )
            }
        </div >
    );
}

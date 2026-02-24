import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { X, Database, Search, Maximize2, Minimize2, Loader2, Download, RefreshCw, SlidersHorizontal, RotateCcw, ChevronDown, Check } from 'lucide-react';
import { useMineralCache } from '@/context/MineralContext';
import { SearchFilters, filterMinerals, ELEMENT_SEARCH } from '@/hooks/useMineralSearch';
import FilterDropdown from './FilterDropdown';

interface DatasetPreviewModalProps {
    onClose: () => void;
    filters: SearchFilters;
    setFilters: (filters: SearchFilters) => void;
    searchTerm: string;
    setSearchTerm: (term: string) => void;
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

function formatCellValue(col: string, val: unknown): React.ReactNode {
    if (val === null || val === undefined || val === '' || val === 0 || val === '0.0') {
        return <span className="italic text-white/20">NULL</span>;
    }
    if (typeof val === 'object') return JSON.stringify(val);
    if (col.includes('price')) {
        const num = Number(val);
        if (!isNaN(num) && num > 0) {
            return <span className="text-green-400 font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num)}</span>;
        }
    }
    return String(val);
}

// Virtualized row renderer — only renders visible rows
const BUFFER_ROWS = 10;
const ROW_HEIGHT = 40; // px per row

export function DatasetPreviewModal({ onClose, filters, setFilters, searchTerm, setSearchTerm }: DatasetPreviewModalProps) {
    const { allMinerals, loading } = useMineralCache();
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showReady, setShowReady] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [isFirstLoad] = useState(() => !wasAlreadyCached);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [scrollTop, setScrollTop] = useState(0);
    const [containerHeight, setContainerHeight] = useState(600);

    // Mark cache as ready
    useEffect(() => {
        if (!loading && allMinerals.length > 0) {
            wasAlreadyCached = true;
        }
    }, [loading, allMinerals]);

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
            'name', 'crystal_structure', 'crystal_system_name', 'mohs_hardness',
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
                {/* Header */}
                <div className="flex flex-col p-6 border-b border-white/10 gap-4 shrink-0">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-primary/20 text-primary rounded-xl">
                                <Database className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Mineral Dataset Preview</h2>
                                <p className="text-white/50 text-sm mt-1">
                                    {loading ? 'Loading...' : `${filtered.length.toLocaleString()} of ${allMinerals.length.toLocaleString()} records · ${columns.length} columns`}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="bg-black/30 border border-white/10 rounded-xl px-4 py-2 flex items-center gap-2">
                                <Search className="w-4 h-4 text-white/50" />
                                <input
                                    type="text"
                                    placeholder="Search by name, element or crystal system..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="bg-transparent border-none outline-none text-sm w-56 placeholder:text-white/20"
                                />
                            </div>
                            <button
                                onClick={() => setShowAdvanced(!showAdvanced)}
                                className={`p-2.5 rounded-xl transition-colors flex items-center gap-2 relative border ${showAdvanced ? 'bg-primary border-primary text-white' : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'}`}
                            >
                                <SlidersHorizontal className="w-5 h-5" />
                                <span className="text-xs font-medium pr-1">Filters</span>
                            </button>
                            <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white/50 hover:text-white transition-colors" title={isFullscreen ? 'Exit Fullscreen' : 'Go Fullscreen'}>
                                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                            </button>
                            <button onClick={onClose} className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Advanced Filters Overlay / Row */}
                    {showAdvanced && (
                        <div className="mt-4 p-5 rounded-2xl bg-white/[0.03] border border-white/10 animate-in fade-in slide-in-from-top-2">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-[10px] text-white/30 uppercase tracking-widest font-bold flex items-center gap-2">
                                    <SlidersHorizontal className="w-3 h-3 text-primary" />
                                    Active Dataset Filters
                                </h3>
                                <button onClick={() => { setFilters({}); setSearchTerm(''); }} className="text-[10px] text-white/30 hover:text-white flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors uppercase tracking-widest">
                                    <RotateCcw className="w-2.5 h-2.5" /> Reset
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                {/* Column 1: Physical Basics */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[9px] text-white/30 uppercase tracking-widest block mb-1">Hardness ({filters.minHardness || 0} - {filters.maxHardness ?? 10})</label>
                                        <div className="flex flex-col gap-1.5">
                                            <input type="range" min="0" max="10" step="0.5" value={filters.minHardness || 0} onChange={(e) => setFilters({ ...filters, minHardness: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                            <input type="range" min="0" max="10" step="0.5" value={filters.maxHardness ?? 10} onChange={(e) => setFilters({ ...filters, maxHardness: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[9px] text-white/30 uppercase tracking-widest block mb-1">Density ({filters.minDensity || 0} - {filters.maxDensity ?? 25})</label>
                                        <div className="flex flex-col gap-1.5">
                                            <input type="range" min="0" max="25" step="0.5" value={filters.minDensity || 0} onChange={(e) => setFilters({ ...filters, minDensity: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                            <input type="range" min="0" max="25" step="0.5" value={filters.maxDensity ?? 25} onChange={(e) => setFilters({ ...filters, maxDensity: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                        </div>
                                    </div>
                                </div>

                                {/* Column 2: Optical & Mass */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[9px] text-white/30 uppercase tracking-widest block mb-1">Refractive Index ({filters.minRI || 0} - {filters.maxRI ?? 5})</label>
                                        <div className="flex flex-col gap-1.5">
                                            <input type="range" min="0" max="5" step="0.05" value={filters.minRI || 0} onChange={(e) => setFilters({ ...filters, minRI: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                            <input type="range" min="0" max="5" step="0.05" value={filters.maxRI ?? 5} onChange={(e) => setFilters({ ...filters, maxRI: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[9px] text-white/30 uppercase tracking-widest block mb-1">Molar Mass ({filters.minMolarMass || 0} - {filters.maxMolarMass ?? 2000})</label>
                                        <div className="flex flex-col gap-1.5">
                                            <input type="range" min="0" max="2000" step="10" value={filters.minMolarMass || 0} onChange={(e) => setFilters({ ...filters, minMolarMass: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                            <input type="range" min="0" max="2000" step="10" value={filters.maxMolarMass ?? 2000} onChange={(e) => setFilters({ ...filters, maxMolarMass: parseFloat(e.target.value) })} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary" />
                                        </div>
                                    </div>
                                </div>

                                {/* Column 3: Misc & Buttons */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[9px] text-white/30 uppercase tracking-widest block mb-1">Crystal System</label>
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
                                            ]}
                                        />
                                    </div>
                                    <div className="flex flex-wrap gap-3">
                                        <label className="flex items-center gap-2 cursor-pointer text-[10px]" onClick={() => setFilters({ ...filters, highQuality: !filters.highQuality })}>
                                            <div className={`w-7 h-4 rounded-full transition-colors relative ${filters.highQuality ? 'bg-primary' : 'bg-white/10'}`}>
                                                <div className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-all ${filters.highQuality ? 'left-[14px]' : 'left-0.5'}`} />
                                            </div>
                                            <span className="text-white/50 uppercase tracking-widest">HQ</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer text-[10px]" onClick={() => setFilters({ ...filters, includeNulls: !filters.includeNulls })}>
                                            <div className={`w-7 h-4 rounded-full transition-colors relative ${filters.includeNulls ? 'bg-accent' : 'bg-white/10'}`}>
                                                <div className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-all ${filters.includeNulls ? 'left-[14px]' : 'left-0.5'}`} />
                                            </div>
                                            <span className="text-white/50 uppercase tracking-widest">Nulls</span>
                                        </label>
                                    </div>
                                </div>

                                {/* Column 4: Element Selection (Compact) */}
                                <div>
                                    <div className="flex justify-between items-center mb-1.5">
                                        <label className="text-[9px] text-white/30 uppercase tracking-widest block">Elements ({filters.elements?.length || 0})</label>
                                        {filters.elements?.length ? <button onClick={() => setFilters({ ...filters, elements: [] })} className="text-[8px] text-primary hover:text-white uppercase transition-colors">Clear</button> : null}
                                    </div>
                                    <div className="flex flex-wrap gap-1 max-h-[90px] overflow-y-auto pr-1 custom-scrollbar pb-1">
                                        {ELEMENT_SEARCH.map(([name]) => {
                                            const elName = name.charAt(0).toUpperCase() + name.slice(1);
                                            const isSelected = filters.elements?.includes(elName);
                                            return (
                                                <button
                                                    key={name}
                                                    onClick={() => {
                                                        const newEls = isSelected
                                                            ? (filters.elements || []).filter(e => e !== elName)
                                                            : [...(filters.elements || []), elName];
                                                        setFilters({ ...filters, elements: newEls });
                                                    }}
                                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition-all ${isSelected ? 'bg-primary border-primary text-white scale-105 shadow-sm z-10' : 'bg-white/5 border-white/10 text-white/40 hover:border-white/20 hover:text-white/60'}`}
                                                >
                                                    {name.slice(0, 2).toUpperCase()}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                        </div>
                    )}
                </div>


                {/* Virtualized Table */}
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="flex-1 overflow-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.1)_transparent]"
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
                                    <tr><td style={{ height: startIdx * ROW_HEIGHT, padding: 0 }} colSpan={columns.length + 1} /></tr>
                                )}
                                {visibleRows.map((r: any, i: number) => {
                                    const idx = startIdx + i;
                                    return (
                                        <tr key={r.id || idx} className="hover:bg-white/[0.04] transition-colors group" style={{ height: ROW_HEIGHT }}>
                                            <td className="p-3 pl-5 text-white/20 font-mono text-xs">{idx + 1}</td>
                                            {columns.map(col => (
                                                <td key={col} className={`p-3 border-l border-white/5 max-w-[260px] truncate ${col === 'name' ? 'font-bold text-primary group-hover:text-white transition-colors' : 'text-white/70'}`}
                                                    title={r[col] != null && r[col] !== '' ? String(r[col]) : undefined}
                                                >
                                                    {formatCellValue(col, r[col])}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                                {/* Bottom spacer */}
                                {endIdx < filtered.length && (
                                    <tr><td style={{ height: (filtered.length - endIdx) * ROW_HEIGHT, padding: 0 }} colSpan={columns.length + 1} /></tr>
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
        </div>
    );
}

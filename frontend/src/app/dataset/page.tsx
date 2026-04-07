/*
Core file role:
- Purpose: Full raw dataset route for table-first browsing.
- Behavior: Reads cached minerals and renders all visible columns in a scrollable table.
- Cross references: src/context/MineralContext.tsx, src/components/DatasetPreviewModal.tsx, src/hooks/useMineralSearch.ts.
*/

"use client";

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Database, Loader2 } from 'lucide-react';
import { useMineralCache } from '@/context/MineralContext';

// Columns we want to hide from the table (internal or redundant)
const HIDDEN_COLUMNS = new Set(['id', 'image_url']);

// Pretty-print a snake_case or camelCase key
function formatKey(key: string): string {
    return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// Format a cell value for display
function formatValue(val: unknown): string {
    if (val === null || val === undefined || val === '' || val === 0 || val === '0.0' || val === '0') return '--';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
}

export default function DatasetPage() {
    const { allMinerals, loading } = useMineralCache();

    // Derive all column keys from the first row (excluding hidden ones)
    const columns = useMemo(() => {
        if (allMinerals.length === 0) return [];
        return Object.keys(allMinerals[0]).filter(k => !HIDDEN_COLUMNS.has(k));
    }, [allMinerals]);

    return (
        <main className="min-h-screen bg-[#050505] p-6 flex flex-col items-center">
            {/* Header */}
            <div className="w-full max-w-[1600px] mb-6 flex justify-between items-center glass-panel p-4 rounded-2xl">
                <div className="flex items-center gap-4">
                    <Link href="/" className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors">
                        <ArrowLeft className="w-5 h-5 text-white/70" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Database className="w-5 h-5 text-primary" />
                            Raw Database View
                        </h1>
                        <p className="text-sm text-white/50">Complete extraction of the `minerals` table — {columns.length} columns</p>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-xl font-mono text-primary font-bold">{loading ? '...' : allMinerals.length.toLocaleString()}</div>
                    <div className="text-xs uppercase tracking-widest text-white/40">Total Rows</div>
                </div>
            </div>

            {/* Data Table */}
            <div className="w-full max-w-[1600px] flex-1 bg-black/40 border border-white/10 rounded-2xl overflow-hidden shadow-2xl relative">
                {loading ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-10">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                            <p className="text-white/60 font-mono text-sm">Loading {`3,112`}+ rows from cache...</p>
                        </div>
                    </div>
                ) : null}

                <div className="w-full h-[calc(100vh-140px)] overflow-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.1)_transparent]">
                    <table className="w-full text-left whitespace-nowrap text-sm">
                        <thead className="sticky top-0 z-20 bg-black/90 backdrop-blur-md border-b border-white/10 shadow-lg">
                            <tr>
                                {/* Row number */}
                                <th className="p-3 pl-5 text-left font-bold text-white/30 uppercase tracking-wider text-xs w-12">#</th>
                                {columns.map(col => (
                                    <th key={col} className="p-3 text-left font-bold text-white/60 uppercase tracking-wider text-xs border-l border-white/5">
                                        {formatKey(col)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {allMinerals.map((mineral, idx) => {
                                const m = mineral as any;
                                return (
                                    <tr key={m.id || idx} className="hover:bg-white/5 transition-colors group">
                                        <td className="p-3 pl-5 text-white/20 font-mono text-xs">{idx + 1}</td>
                                        {columns.map(col => {
                                            const raw = m[col];
                                            const display = formatValue(raw);
                                            const isPrice = col.includes('price');
                                            const isEmpty = display === '--';
                                            const isName = col === 'name';
                                            const isNumeric = typeof raw === 'number';
                                            return (
                                                <td key={col} className={`p-3 border-l border-white/5 max-w-[250px] truncate ${isName ? 'font-bold text-emerald-400' : isPrice && !isEmpty ? 'text-green-400 font-mono' : isEmpty ? 'text-white/20 italic' : isNumeric ? 'font-mono text-white/80' : 'text-white/70'}`}
                                                    title={display !== '--' ? display : undefined}
                                                >
                                                    {display}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
    );
}

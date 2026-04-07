/*
Core file role:
- Purpose: Reusable dropdown control for filter selection.
- Behavior: Renders portal-based options list with smart positioning and outside-click close.
- Cross references: src/app/page.tsx, src/components/DatasetPreviewModal.tsx.
*/

'use client';

import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';

export interface DropdownOption {
    value: string;
    label: string;
    group?: string;
}

interface FilterDropdownProps {
    value: string;
    onChange: (value: string) => void;
    options: DropdownOption[];
    placeholder?: string;
}

export default function FilterDropdown({ value, onChange, options, placeholder = 'Select...' }: FilterDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number; openUp: boolean } | null>(null);

    // Close on outside click
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node) &&
                menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [isOpen]);

    // Calculate position synchronously before paint to prevent fly-in
    useLayoutEffect(() => {
        if (isOpen && ref.current) {
            const rect = ref.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const openUp = spaceBelow < 280 && rect.top > spaceBelow;
            setMenuPos({
                top: openUp ? rect.top : rect.bottom + 4,
                left: rect.left,
                width: rect.width,
                openUp,
            });
        } else {
            setMenuPos(null);
        }
    }, [isOpen]);

    const selectedLabel = options.find(o => o.value === value)?.label || placeholder;

    // Group options
    const groups: { label: string | null; options: DropdownOption[] }[] = [];
    let currentGroup: string | null = null;
    for (const opt of options) {
        if (opt.group !== currentGroup) {
            currentGroup = opt.group || null;
            groups.push({ label: currentGroup, options: [] });
        }
        groups[groups.length - 1].options.push(opt);
    }

    return (
        <div ref={ref} className="relative">
            {/* Selected Value Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between gap-2 bg-white/[0.03] border rounded-lg px-3 py-2.5 text-sm outline-none cursor-pointer transition-all ${isOpen
                    ? 'border-primary/60 ring-1 ring-primary/20 bg-white/[0.06]'
                    : 'border-white/10 hover:border-white/20 hover:bg-white/[0.05]'
                    }`}
            >
                <span className={value === 'All' ? 'text-white/40' : 'text-white'}>{selectedLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-white/40 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu — rendered via Portal, position calculated before paint */}
            {isOpen && menuPos && typeof document !== 'undefined' && createPortal(
                <div
                    ref={menuRef}
                    className="fixed rounded-xl overflow-hidden border border-white/10 shadow-2xl shadow-black/50 z-[9999]"
                    style={{
                        top: menuPos.openUp ? undefined : menuPos.top,
                        bottom: menuPos.openUp ? window.innerHeight - menuPos.top + 4 : undefined,
                        left: menuPos.left,
                        width: menuPos.width,
                        background: 'linear-gradient(180deg, rgba(20, 16, 40, 0.98) 0%, rgba(12, 10, 28, 0.98) 100%)',
                    }}
                >
                    <div className="max-h-60 overflow-y-auto py-1 [scrollbar-width:thin] [scrollbar-color:rgba(139,92,246,0.3)_transparent]">
                        {groups.map((group, gi) => (
                            <div key={gi}>
                                {group.label && (
                                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-widest text-primary/60 font-semibold sticky top-0" style={{ background: 'rgba(12, 10, 28, 0.95)' }}>
                                        {group.label}
                                    </div>
                                )}
                                {group.options.map(opt => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => { onChange(opt.value); setIsOpen(false); }}
                                        className={`w-full text-left px-3 py-2 text-sm transition-colors cursor-pointer ${opt.value === value
                                            ? 'bg-primary/20 text-primary font-medium'
                                            : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                                            }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

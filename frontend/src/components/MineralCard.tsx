/*
Core file role:
- Purpose: Compact mineral result card.
- Behavior: Displays key summary properties and emits compare/selection interactions.
- Cross references: src/app/page.tsx, src/types/mineral.ts, src/components/MineralModal.tsx.
*/

import { memo } from 'react';
import { Mineral } from '@/types/mineral';
import { Plus, Check } from 'lucide-react';

interface MineralCardProps {
    mineral: Mineral;
    isSelected?: boolean;
    onToggleCompare?: (e: React.MouseEvent) => void;
}

const MineralCard = memo(function MineralCard({ mineral, isSelected, onToggleCompare }: MineralCardProps) {
    return (
        <div className={`relative glass-panel p-5 rounded-2xl flex flex-col transition-colors cursor-pointer group ${isSelected ? 'ring-2 ring-primary bg-white/5' : 'hover:bg-white/10'}`}>

            {/* Header */}
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-xl font-bold text-white group-hover:text-primary transition-colors line-clamp-1">
                        {mineral.name}
                    </h3>
                    <div className="h-6 mt-1 flex items-center">
                        {mineral.general_name && (
                            <span className="text-xs font-normal px-2 py-0.5 rounded-md bg-white/10 text-white/80 border border-white/20 inline-block w-fit">
                                {mineral.general_name}
                            </span>
                        )}
                    </div>
                    <p className="text-sm font-mono text-white/50 mt-1">
                        {(() => {
                            const cs = mineral.crystal_structure;
                            if (!cs || cs === '0') return 'Structure Unknown';
                            const map: Record<string, string> = { '1': 'Triclinic', '2': 'Monoclinic', '3': 'Orthorhombic', '4': 'Tetragonal', '5': 'Hexagonal', '6': 'Trigonal', '7': 'Cubic', '8': 'Amorphous' };
                            return map[cs] || cs;
                        })()}
                    </p>
                </div>

                {/* Compare Button */}
                <div className="flex flex-col items-end gap-2 z-10">
                    {onToggleCompare && (
                        <button
                            onClick={onToggleCompare}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors border ${isSelected
                                ? 'bg-primary text-white border-primary hover:bg-primary/60 hover:border-primary/60'
                                : 'bg-white/5 border-white/20 text-white/50 hover:bg-white/20 hover:text-white'
                                }`}
                        >
                            {isSelected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        </button>
                    )}
                </div>

                {/* High Quality Badge — positioned to the left of the compare button */}
                {(() => {
                    const d = mineral.specific_gravity || (mineral.calculated_density ? mineral.calculated_density / 1000 : null);
                    const isHQ = mineral.mohs_hardness && mineral.refractive_index && mineral.refractive_index !== '0' && mineral.refractive_index !== '0.0' && d && d >= 1 && d <= 5;
                    return isHQ ? (
                        <span className="absolute top-6 right-16 px-2 py-0.5 bg-primary/20 text-primary text-[10px] rounded-md font-medium border border-primary/30 z-10 whitespace-nowrap">
                            High Quality
                        </span>
                    ) : null;
                })()}
            </div>

            {/* Bento Grid Properties */}
            <div className="grid grid-cols-2 gap-3 mt-auto">
                <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                    <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Hardness</p>
                    <p className="font-mono">{mineral.mohs_hardness || 'N/A'}</p>
                </div>

                <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                    <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Density (g/cm³)</p>
                    <p className="font-mono">{mineral.specific_gravity || (mineral.calculated_density ? (mineral.calculated_density / 1000).toFixed(2) : 'N/A')}</p>
                </div>

                <div className="bg-black/20 p-3 rounded-xl border border-white/5 col-span-2 flex justify-between items-center">
                    <div>
                        <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Refractive Index</p>
                        <p className="font-mono text-sm truncate max-w-[180px]">
                            {(() => {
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
                                return 'N/A';
                            })()}
                        </p>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary/40 to-accent/40 flex items-center justify-center border border-white/10" />
                </div>
            </div>

        </div>
    );
});

export default MineralCard;

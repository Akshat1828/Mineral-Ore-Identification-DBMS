/*
Core file role:
- Purpose: Detailed mineral information modal.
- Behavior: Presents extended attributes for the currently selected mineral record.
- Cross references: src/app/page.tsx, src/components/MineralCard.tsx, src/types/mineral.ts.
*/

import { useState, useEffect } from 'react';
import { X, EyeOff, Eye, Info } from 'lucide-react';
import { Mineral } from '@/types/mineral';

interface ModalProps {
    mineral: Mineral;
    onClose: () => void;
}

// Key maps for translating database codes to user-friendly terminology
const CRYSTAL_SYSTEM_MAP: Record<string, string> = {
    '0': 'Unknown', '1': 'Triclinic', '2': 'Monoclinic', '3': 'Orthorhombic',
    '4': 'Tetragonal', '5': 'Hexagonal', '6': 'Trigonal', '7': 'Cubic', '8': 'Amorphous',
};

// Maps crystal systems to their characteristic 3D geometric shapes
const CRYSTAL_SHAPE_MAP: Record<string, string> = {
    '1': 'Irregular Prism', '2': 'Elongated Prism', '3': 'Bipyramid',
    '4': 'Elongated Bipyramid', '5': 'Hexagonal Prism', '6': 'Rhombohedron',
    '7': 'Octahedron', '8': 'Amorphous Blob',
};

function getCrystalSystemName(cs: string | null): string {
    if (!cs) return 'Unknown';
    return CRYSTAL_SYSTEM_MAP[cs.trim()] || cs;
}

function getCrystalShapeName(cs: string | null): string {
    if (!cs) return 'N/A';
    return CRYSTAL_SHAPE_MAP[cs.trim()] || 'N/A';
}

/**
 * PropertyItem: Renders a single scientific attribute (Hardness, Density, etc.)
 * with formatting for null/zero values.
 */
function PropertyItem({ label, value, hideUnknown }: { label: string; value: string | undefined | null; hideUnknown?: boolean }) {
    const isNull = !value || value === '' || value === '0' || value === '0.0';
    if (hideUnknown && isNull) return null;

    return (
        <div className="flex flex-col p-4 rounded-xl bg-white/5 border border-white/5">
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">{label}</span>
            <span className="text-sm font-medium text-white/90">{isNull ? '--' : value}</span>
        </div>
    );
}

/**
 * DetailSection: Renders larger text blocks like Descriptions or Aliases.
 */
function DetailSection({ title, content, hideUnknown }: { title: string; content: string | null; hideUnknown?: boolean }) {
    const isNull = !content || content === '';
    if (hideUnknown && isNull) return null;
    return (
        <div className="bg-white/5 rounded-2xl p-6 border border-white/10 hover:bg-white/10 transition-colors">
            <h3 className="text-lg font-bold text-white mb-3">{title}</h3>
            <p className="text-white/70 leading-relaxed text-sm">{isNull ? 'Data not available' : content}</p>
        </div>
    );
}

export default function MineralModal({ mineral, onClose }: ModalProps) {
    const [hideUnknowns, setHideUnknowns] = useState(false);

    // Accessibility: Handle Escape key to close the modal
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    // UI: Prevent background scrolling when modal is active
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = 'unset'; };
    }, []);

    const crystalName = getCrystalSystemName(mineral.crystal_structure);
    const shapeName = getCrystalShapeName(mineral.crystal_structure);

    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-pointer animate-in fade-in" onClick={onClose} />

            <div className="relative w-full max-w-2xl bg-[#0a0a0c] border border-white/10 rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-white/10 glass-panel">
                    <div>
                        <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent flex items-center gap-3">
                            {mineral.name}
                            {mineral.general_name && (
                                <span className="text-sm font-normal px-2.5 py-1 rounded-md bg-white/10 text-white/90 border border-white/20 tracking-wide">
                                    {mineral.general_name}
                                </span>
                            )}
                        </h2>
                        <p className="text-white/50 font-mono text-sm mt-2">{crystalName} System</p>
                    </div>
                    <button onClick={onClose} aria-label="Close profile" className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                        <X className="w-5 h-5 text-white/50 hover:text-white" />
                    </button>
                </div>

                {/* Controls */}
                <div className="px-6 py-4 flex justify-between items-center bg-black/20 border-b border-white/5">
                    <h3 className="font-medium text-sm text-white/70 uppercase tracking-widest">Complete Scientific Profile</h3>
                    <button
                        onClick={() => setHideUnknowns(!hideUnknowns)}
                        className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full transition-colors border ${hideUnknowns ? 'bg-primary/20 text-primary border-primary/30' : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10 hover:text-white/80'}`}
                    >
                        {hideUnknowns ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {hideUnknowns ? 'Hidden Unknowns' : 'Hide Unknowns'}
                    </button>
                </div>

                {/* Scrolling Content */}
                <div className="p-6 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.1)_transparent] flex-1">
                    <div className="space-y-6">

                        {/* Crystallography */}
                        <div>
                            <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">Crystallography</h4>
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                                <PropertyItem label="Crystal System" value={crystalName} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Crystal Shape" value={shapeName} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Crystal Lattice" value={mineral.crystal_lattice ? JSON.stringify(mineral.crystal_lattice) : null} hideUnknown={hideUnknowns} />
                            </div>
                        </div>

                        {/* Physical Properties */}
                        <div>
                            <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">Physical Properties</h4>
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                <PropertyItem label="Mohs Hardness" value={mineral.mohs_hardness?.toString()} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Specific Gravity" value={mineral.specific_gravity?.toString()} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Calculated Density" value={mineral.calculated_density ? `${mineral.calculated_density}` : null} hideUnknown={hideUnknowns} />
                            </div>
                        </div>

                        {/* Optical Properties */}
                        <div>
                            <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">Optical Properties</h4>
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                {/* Refractive Index — with estimated fallback */}
                                {(() => {
                                    const hasReal = mineral.refractive_index && mineral.refractive_index !== '0' && mineral.refractive_index !== '0.0';
                                    if (hasReal) {
                                        return <PropertyItem label="Refractive Index" value={mineral.refractive_index} hideUnknown={hideUnknowns} />;
                                    }
                                    if (mineral.estimated_refractive_index) {
                                        // Determine accuracy based on density range
                                        const density = mineral.specific_gravity || (mineral.calculated_density ? mineral.calculated_density / 1000 : null);
                                        let accuracy = '±0.01';
                                        let accColor = 'text-emerald-400/70';
                                        let accLabel = 'Good';
                                        if (density && density > 5) {
                                            accuracy = '±0.1'; accColor = 'text-orange-400/70'; accLabel = 'Rough';
                                        } else if (density && density > 3) {
                                            accuracy = '±0.03'; accColor = 'text-yellow-400/70'; accLabel = 'Fair';
                                        }
                                        return (
                                            <div className="bg-white/[0.03] rounded-lg p-3 border border-white/5" title={`Estimated via Gladstone-Dale (density: ${density?.toFixed(1) ?? '?'} g/cm³, accuracy: ${accuracy})`}>
                                                <p className="text-[10px] uppercase tracking-widest text-white/30 mb-1">Refractive Index</p>
                                                <p className="text-sm font-bold text-white">
                                                    {mineral.estimated_refractive_index}
                                                    <span className="text-[10px] text-accent/70 ml-1 font-normal">(calc)</span>
                                                </p>
                                                <p className={`text-xs mt-1 ${accColor}`}>Accuracy ~ {accuracy}</p>
                                            </div>
                                        );
                                    }
                                    if (!hideUnknowns) return <PropertyItem label="Refractive Index" value={null} hideUnknown={false} />;
                                    return null;
                                })()}
                                <PropertyItem label="Luster" value={mineral.luster} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Transparency" value={mineral.transparency} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Diaphaneity" value={mineral.diaphaneity} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Optical Type" value={mineral.optical} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Dispersion" value={mineral.dispersion} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Color" value={mineral.color} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Streak" value={mineral.streak} hideUnknown={hideUnknowns} />
                            </div>
                        </div>

                        {/* Chemical Properties */}
                        <div>
                            <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">Chemical Composition</h4>
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                                <PropertyItem label="Molar Mass" value={mineral.molar_mass ? `${mineral.molar_mass} g/mol` : null} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Molar Volume" value={mineral.molar_volume ? `${mineral.molar_volume} cm³/mol` : null} hideUnknown={hideUnknowns} />
                                <PropertyItem label="Cleavage" value={mineral.cleavage} hideUnknown={hideUnknowns} />
                            </div>
                        </div>

                        {/* Element Composition - only show elements with data */}
                        {(() => {
                            const elements: { name: string; value: number }[] = [];
                            const elKeys: [string, keyof Mineral][] = [
                                ['H', 'hydrogen'], ['He', 'helium'], ['Li', 'lithium'], ['Be', 'beryllium'], ['B', 'boron'], ['C', 'carbon'],
                                ['N', 'nitrogen'], ['O', 'oxygen'], ['F', 'fluorine'], ['Ne', 'neon'], ['Na', 'sodium'], ['Mg', 'magnesium'],
                                ['Al', 'aluminium'], ['Si', 'silicon'], ['P', 'phosphorus'], ['S', 'sulfur'], ['Cl', 'chlorine'], ['Ar', 'argon'],
                                ['K', 'potassium'], ['Ca', 'calcium'], ['Sc', 'scandium'], ['Ti', 'titanium'], ['V', 'vanadium'], ['Cr', 'chromium'],
                                ['Mn', 'manganese'], ['Fe', 'iron'], ['Co', 'cobalt'], ['Ni', 'nickel'], ['Cu', 'copper'], ['Zn', 'zinc'],
                                ['Ga', 'gallium'], ['Ge', 'germanium'], ['As', 'arsenic'], ['Se', 'selenium'], ['Br', 'bromine'], ['Kr', 'krypton'],
                                ['Rb', 'rubidium'], ['Sr', 'strontium'], ['Y', 'yttrium'], ['Zr', 'zirconium'], ['Nb', 'niobium'], ['Mo', 'molybdenum'],
                                ['Tc', 'technetium'], ['Ru', 'ruthenium'], ['Rh', 'rhodium'], ['Pd', 'palladium'], ['Ag', 'silver'], ['Cd', 'cadmium'],
                                ['In', 'indium'], ['Sn', 'tin'], ['Sb', 'antimony'], ['Te', 'tellurium'], ['I', 'iodine'], ['Xe', 'xenon'],
                                ['Cs', 'cesium'], ['Ba', 'barium'], ['La', 'lanthanum'], ['Ce', 'cerium'], ['Pr', 'praseodymium'], ['Nd', 'neodymium'],
                                ['Pm', 'promethium'], ['Sm', 'samarium'], ['Eu', 'europium'], ['Gd', 'gadolinium'], ['Tb', 'terbium'],
                                ['Dy', 'dysprosium'], ['Ho', 'holmium'], ['Er', 'erbium'], ['Tm', 'thulium'], ['Yb', 'ytterbium'], ['Lu', 'lutetium'],
                                ['Hf', 'hafnium'], ['Ta', 'tantalum'], ['W', 'tungsten'], ['Re', 'rhenium'], ['Os', 'osmium'], ['Ir', 'iridium'],
                                ['Pt', 'platinum'], ['Au', 'gold'], ['Hg', 'mercury'], ['Tl', 'thallium'], ['Pb', 'lead'], ['Bi', 'bismuth'],
                                ['Po', 'polonium'], ['At', 'astatine'], ['Rn', 'radon'], ['Fr', 'francium'], ['Ra', 'radium'], ['Ac', 'actinium'],
                                ['Th', 'thorium'], ['Pa', 'protactinium'], ['U', 'uranium'], ['Np', 'neptunium'], ['Pu', 'plutonium'],
                            ];
                            for (const [symbol, key] of elKeys) {
                                const v = mineral[key] as number | null | undefined;
                                if (v && v > 0) elements.push({ name: `${symbol} (${key.charAt(0).toUpperCase() + key.slice(1)})`, value: v });
                            }
                            if (elements.length === 0 && hideUnknowns) return null;
                            if (elements.length === 0) return (
                                <div>
                                    <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">Element Composition</h4>
                                    <p className="text-sm text-white/30 px-1">No element data available</p>
                                </div>
                            );
                            return (
                                <div>
                                    <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">
                                        Element Composition <span className="text-white/30 font-normal">({elements.length} elements)</span>
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {elements.map(el => (
                                            <div key={el.name} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5">
                                                <span className="text-xs font-bold text-primary">{el.name.split(' ')[0]}</span>
                                                <span className="text-[10px] text-white/40">{el.name.split('(')[1]?.replace(')', '')}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Polyatomic Ion Content */}
                        {(() => {
                            const ions: { label: string; value: string }[] = [];
                            const ionKeys: [string, keyof Mineral][] = [
                                ['Carbonate (CO₃²⁻)', 'carbonate'], ['Sulphate (SO₄²⁻)', 'sulphate'],
                                ['Phosphate (PO₄³⁻)', 'phosphate'], ['Hydroxyl (OH⁻)', 'hydroxyl'],
                                ['Nitrate (NO₃⁻)', 'nitrate'], ['Cyanide (CN⁻)', 'cyanide'],
                                ['Acetate (CH₃COO⁻)', 'acetate'], ['Ammonium (NH₄⁺)', 'ammonium'],
                                ['Hydrated Water', 'hydrated_water'],
                            ];
                            for (const [label, key] of ionKeys) {
                                const v = mineral[key] as string | null | undefined;
                                if (v && v.trim() !== '') ions.push({ label, value: v });
                            }
                            if (ions.length === 0 && hideUnknowns) return null;
                            if (ions.length === 0) return null; // Silently hide if no ion data
                            return (
                                <div>
                                    <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">Polyatomic Ion Content</h4>
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                        {ions.map(ion => (
                                            <PropertyItem key={ion.label} label={ion.label} value={ion.value} hideUnknown={hideUnknowns} />
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Identity */}
                        <div>
                            <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-3 px-1">Identity</h4>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <PropertyItem label="Aliases / Common Names" value={mineral.aliases} hideUnknown={hideUnknowns} />
                            </div>
                        </div>

                        {/* Market Pricing */}
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                            <div className="flex justify-between items-center mb-3">
                                <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider">Market Data</h3>
                                <span className="px-2 py-1 text-[10px] font-medium tracking-wide uppercase bg-white/10 text-white/60 rounded-full">
                                    Values in INR
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-white/40 mb-1">Live Market Price</p>
                                    <p className="text-lg font-bold text-green-400">
                                        {mineral.price_live_inr
                                            ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(mineral.price_live_inr) + ' / ct'
                                            : '--'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-white/40 mb-1 flex items-center gap-1">
                                        Estimated Value
                                        <Info className="w-3 h-3 text-white/30" />
                                    </p>
                                    <p className="text-lg font-bold text-white/90">
                                        {mineral.price_estimate_inr
                                            ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(mineral.price_estimate_inr) + ' / ct'
                                            : '--'}
                                    </p>
                                </div>
                            </div>
                            <p className="mt-3 text-[10px] text-white/30 italic leading-snug">
                                * Disclaimer: Estimated values are calculated using a scientific heuristic based on Refractive Index (brilliance) and Mohs Hardness (durability). Actual market trades may differ significantly.
                            </p>
                        </div>

                        {/* Detailed Descriptions */}
                        <div className="space-y-4">
                            <DetailSection title="Notable Occurrences" content={mineral.notable_occurrences} hideUnknown={hideUnknowns} />
                            <DetailSection title="Uses" content={mineral.uses} hideUnknown={hideUnknowns} />
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}

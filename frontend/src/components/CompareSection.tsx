import { useState } from 'react';
import CrystalViewer from './CrystalViewer';
import { Mineral } from '@/types/mineral';
import { TableProperties, Columns3, Eye, EyeOff } from 'lucide-react';

interface CompareProps {
    minerals: Mineral[];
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

export default function CompareSection({ minerals = [] }: CompareProps) {
    const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
    const [hideUnknowns, setHideUnknowns] = useState(false);

    const getMineralColor = (name: string) => {
        const lower = name.toLowerCase();
        if (lower.includes('ruby')) return '#ef4444';
        if (lower.includes('emerald') || lower.includes('malachite')) return '#10b981';
        if (lower.includes('sapphire') || lower.includes('lapis') || lower.includes('azurite')) return '#3b82f6';
        if (lower.includes('amethyst')) return '#8b5cf6';
        if (lower.includes('citrine') || lower.includes('topaz') || lower.includes('gold')) return '#eab308';
        if (lower.includes('rose quartz') || lower.includes('rhodonite')) return '#f472b6';
        if (lower.includes('diamond') || lower.includes('moissanite') || lower.includes('quartz') || lower.includes('salt') || lower.includes('halite')) return '#ffffff';
        if (lower.includes('obsidian') || lower.includes('coal') || lower.includes('graphite')) return '#171717';
        return '#8b5cf6';
    };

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

    // Custom value getter that maps crystal_structure numbers to names
    const getDisplayValue = (mineral: Mineral, key: string): string | number | null => {
        switch (key) {
            case 'crystal_system':
                return getCrystalSystemName(mineral.crystal_structure);
            case 'crystal_shape':
                return getCrystalShapeName(mineral.crystal_structure);
            case 'elements_present': {
                const els = getElementsPresent(mineral);
                return els || null;
            }
            default: {
                const val = (mineral as any)[key];
                if (val === null || val === undefined || val === '' || val === 0 || val === '0.0') return null;
                return val;
            }
        }
    };

    // All the attributes we want to compare
    const compareAttributes = [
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

    const isRowEmpty = (key: string) => {
        return minerals.every(m => getDisplayValue(m, key) === null);
    };

    return (
        <section className="w-full max-w-6xl mx-auto mt-32 relative z-10 px-4">
            <div className="text-center mb-12">
                <h2 className="text-4xl font-bold md:text-5xl tracking-tight mb-4">
                    Comparative <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Engine</span>
                </h2>
                <p className="text-white/50">Select minerals using the + icon to see side-by-side analysis.</p>
            </div>

            {/* 3D Visualizer Grid */}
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

            {/* Controls Bar */}
            <div className="glass-panel rounded-2xl p-4 mb-6 flex justify-between items-center px-6">
                <div className="flex gap-2 bg-black/40 p-1 rounded-xl border border-white/10">
                    <button
                        onClick={() => setViewMode('table')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${viewMode === 'table' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'}`}
                    >
                        <TableProperties className="w-4 h-4" /> Table
                    </button>
                    <button
                        onClick={() => setViewMode('cards')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${viewMode === 'cards' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'}`}
                    >
                        <Columns3 className="w-4 h-4" /> Cards
                    </button>
                </div>

                <button
                    onClick={() => setHideUnknowns(!hideUnknowns)}
                    className={`flex items-center gap-2 text-sm px-4 py-2 rounded-xl transition-colors border ${hideUnknowns ? 'bg-primary/20 text-primary border-primary/30' : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10 hover:text-white'
                        }`}
                >
                    {hideUnknowns ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {hideUnknowns ? 'Hidden Unknowns' : 'Hide Unknowns'}
                </button>
            </div>

            {/* Data Section */}
            {viewMode === 'table' ? (
                <div className="glass-panel rounded-3xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-black/40 border-b border-white/10 text-xs uppercase tracking-widest text-white/50">
                                <th className="p-4 font-medium max-w-[200px]">Property</th>
                                {minerals.map(m => (
                                    <th key={m.id} className="p-4 font-medium border-l border-white/5 w-1/4">{m.name}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {compareAttributes.map(attr => {
                                if (hideUnknowns && isRowEmpty(attr.key)) return null;

                                return (
                                    <tr key={attr.key} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                        <td className="p-4 text-white/70 max-w-[200px]">{attr.label}</td>
                                        {minerals.map(m => {
                                            const val = getDisplayValue(m, attr.key);
                                            return (
                                                <td key={m.id} className="p-4 font-mono text-sm border-l border-white/5">
                                                    {val === null ? <span className="text-white/30 italic">Unknown</span> : String(val)}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className={`grid gap-6`} style={{ gridTemplateColumns: `repeat(${minerals.length}, minmax(0, 1fr))` }}>
                    {minerals.map((mineral) => (
                        <div key={mineral.id} className="glass-panel rounded-3xl p-6">
                            <h4 className="font-bold text-xl border-b border-white/10 pb-4 mb-4">{mineral.name}</h4>
                            <div className="space-y-3">
                                {compareAttributes.map(attr => {
                                    if (hideUnknowns && isRowEmpty(attr.key)) return null;

                                    const val = getDisplayValue(mineral, attr.key);

                                    return (
                                        <div key={attr.key} className="flex flex-col border-b border-white/5 pb-2 last:border-0">
                                            <span className="text-xs text-white/50 tracking-widest uppercase mb-1">{attr.label}</span>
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

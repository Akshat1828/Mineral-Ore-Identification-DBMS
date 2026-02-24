"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';

import { Search, Sparkles, Gem, ArrowRight, Activity, RotateCcw, Database, FileText, X, SlidersHorizontal, Loader2, CheckCircle2 } from 'lucide-react';
import CrystalViewer from '@/components/CrystalViewer';
import MineralCard from '@/components/MineralCard';
import CompareSection from '@/components/CompareSection';
import FilterDropdown from '@/components/FilterDropdown';
import MineralModal from '@/components/MineralModal';
import { DatasetPreviewModal } from '@/components/DatasetPreviewModal';
import { useMineralSearch, SearchFilters } from '@/hooks/useMineralSearch';
import { Mineral } from '@/types/mineral';

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMineral, setSelectedMineral] = useState<Mineral | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDatasetPreview, setShowDatasetPreview] = useState(false);
  const [compareList, setCompareList] = useState<Mineral[]>([]);

  const { results, isLoading, exactMatch, totalCount } = useMineralSearch(searchTerm, filters);
  const activeMineral = selectedMineral || exactMatch || (results.length > 0 ? results[0] : null);

  // Progressive loading for search results
  const [visibleCount, setVisibleCount] = useState(50);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Reset visible count when search results change
  useEffect(() => {
    setVisibleCount(50);
  }, [results]);

  // Observer to load more when scrolling to the end
  useEffect(() => {
    if (!loadMoreRef.current || visibleCount >= results.length) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setVisibleCount(prev => Math.min(prev + 50, results.length));
      }
    }, { threshold: 0.1 });

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [visibleCount, results.length]);

  // Heuristic Color Mapping since Kaggle dataset lacked a color column
  const getMineralColor = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('ruby')) return '#ef4444';
    if (lower.includes('emerald') || lower.includes('malachite')) return '#10b981';
    if (lower.includes('sapphire') || lower.includes('lapis') || lower.includes('azurite')) return '#3b82f6';
    if (lower.includes('amethyst')) return '#8b5cf6';
    if (lower.includes('citrine') || lower.includes('topaz') || lower.includes('gold')) return '#eab308';
    if (lower.includes('rose quartz') || lower.includes('rhodonite')) return '#f472b6';
    if (lower.includes('diamond') || lower.includes('moissanite') || lower.includes('quartz') || lower.includes('salt') || lower.includes('halite')) return '#ffffff'; // mapped as colorless/glass
    if (lower.includes('obsidian') || lower.includes('coal') || lower.includes('graphite')) return '#171717';
    return '#8b5cf6'; // Default generic purple fallback
  };

  // Map crystal_structure (numeric 0-8 or string) to Three.js geometry names
  // 1=Triclinic, 2=Monoclinic, 3=Orthorhombic, 4=Tetragonal, 5=Hexagonal, 6=Trigonal, 7=Cubic, 8=Amorphous, 0=Unknown
  const mapCrystalSystem = (system: string | null): string => {
    if (!system) return 'unknown';
    const s = system.toString().trim();

    // Numeric mapping
    const numericMap: Record<string, string> = {
      '0': 'unknown',
      '1': 'triclinic',
      '2': 'monoclinic',
      '3': 'orthorhombic',
      '4': 'tetragonal',
      '5': 'hexagonal',
      '6': 'trigonal',
      '7': 'cubic',
      '8': 'amorphous',
    };
    if (numericMap[s]) return numericMap[s];

    // String-based fallback
    const lower = s.toLowerCase();
    if (lower.includes('triclinic')) return 'triclinic';
    if (lower.includes('monoclinic')) return 'monoclinic';
    if (lower.includes('orthorhombic')) return 'orthorhombic';
    if (lower.includes('tetragonal')) return 'tetragonal';
    if (lower.includes('hexagonal')) return 'hexagonal';
    if (lower.includes('trigonal')) return 'trigonal';
    if (lower.includes('isometric') || lower.includes('cubic')) return 'cubic';
    if (lower.includes('amorphous')) return 'amorphous';
    return 'unknown';
  };

  const [crystalProps, setCrystalProps] = useState({
    color: '#8b5cf6',
    roughness: 0.1,
    transmission: 0.9,
    thickness: 2.0,
    ior: 1.5,
    geometryType: 'unknown' as any,
  });

  // Keep Crystal Viewer in sync when active mineral changes
  useEffect(() => {
    if (activeMineral) {
      setCrystalProps(prev => ({
        ...prev,
        ior: activeMineral.refractive_index ? parseFloat(activeMineral.refractive_index.substring(0, 4)) || 1.5 : 1.5,
        color: getMineralColor(activeMineral.name),
        geometryType: mapCrystalSystem(activeMineral.crystal_structure),
      }));
    }
  }, [activeMineral]);

  useEffect(() => {
    // We dynamically import gsap to avoid Next.js SSR issues
    import('gsap').then(({ gsap }) => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(".hero-bg-glow",
        { scale: 0.8, opacity: 0 },
        { scale: 1.2, opacity: 0.15, duration: 2, ease: "power2.out" }
      )
        .fromTo(".hero-title",
          { y: 50, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.2, force3D: true },
          "-=1.5"
        )
        .fromTo(".hero-subtitle",
          { y: 30, opacity: 0 },
          { y: 0, opacity: 1, duration: 1 },
          "-=0.8"
        )
        .fromTo(".hero-search",
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8 },
          "-=0.6"
        );

      // Only animate .hero-3d if it exists in the DOM
      const hero3d = document.querySelector('.hero-3d');
      if (hero3d) {
        gsap.fromTo(".hero-3d",
          { scale: 0.9, opacity: 0 },
          { scale: 1, opacity: 1, duration: 1.5, ease: "back.out(1.2)" }
        );
      }
    });
  }, []);

  return (
    <main className="min-h-screen relative overflow-hidden flex flex-col items-center justify-start pt-24 px-6 md:px-12" ref={heroRef}>

      {/* Background Glows */}
      <div className="hero-bg-glow absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary rounded-full blur-[120px] -z-10 mix-blend-screen" />
      <div className="hero-bg-glow absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-accent rounded-full blur-[150px] -z-10 mix-blend-screen" />

      {/* Hero Header */}
      <div className="text-center max-w-4xl w-full z-10 flex flex-col items-center">
        <button
          onClick={() => setShowDatasetPreview(true)}
          className="hero-title glass-pill px-4 py-1.5 mb-6 flex items-center gap-2 text-sm font-medium tracking-wide hover:bg-white/10 transition-colors cursor-pointer"
        >
          <Database className="w-4 h-4 text-primary" />
          <span>View the Dataset</span>
          {isLoading && <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />}
        </button>

        <h1 className="hero-title text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight">
          Explore the atomic <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
            architecture of Earth.
          </span>
        </h1>

        <p className="hero-subtitle text-lg md:text-xl text-white/60 mb-12 max-w-2xl">
          Search over 3,000+ minerals, gemstones, and crystals. Filter by physical properties, view comparative analysis, and manipulate interactive 3D lattices.
        </p>

        {/* Search Bar */}
        <div className="hero-search w-full max-w-2xl relative z-20">
          <div className="glass-panel rounded-2xl p-2 flex items-center gap-3 transition-all focus-within:ring-2 focus-within:ring-primary/50">
            <Search className="w-6 h-6 text-white/40 ml-3" />
            <input
              type="text"
              placeholder="Search by name, element, or crystal system (e.g. Quartz, Silicon, Cubic)..."
              className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-white/30 text-lg py-3"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {isLoading && <Activity className="w-5 h-5 text-primary animate-spin mr-3" />}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-3 rounded-xl transition-colors hidden sm:flex items-center gap-2 relative ${showFilters ? 'bg-primary text-white' : 'bg-white/5 hover:bg-white/10 text-white/60'}`}
            >
              <SlidersHorizontal className="w-5 h-5" />
              {(() => {
                const count = [
                  filters.minHardness && filters.minHardness > 0,
                  filters.maxHardness && filters.maxHardness < 10,
                  filters.minDensity && filters.minDensity > 0,
                  filters.maxDensity && filters.maxDensity < 25,
                  filters.minRI && filters.minRI > 0,
                  filters.maxRI && filters.maxRI < 5,
                  filters.minMolarMass && filters.minMolarMass > 0,
                  filters.maxMolarMass && filters.maxMolarMass < 2000,
                  filters.minMolarVolume && filters.minMolarVolume > 0,
                  filters.maxMolarVolume && filters.maxMolarVolume < 1,
                  filters.minSpecificGravity && filters.minSpecificGravity > 0,
                  filters.maxSpecificGravity && filters.maxSpecificGravity < 25,
                  filters.crystalSystem && filters.crystalSystem !== 'All',
                  filters.elements && filters.elements.length > 0,
                  filters.highQuality,
                  filters.hasElements,
                  filters.includeNulls,
                ].filter(Boolean).length;
                return count > 0 ? (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-white text-[10px] font-bold rounded-full flex items-center justify-center">{count}</span>
                ) : null;
              })()}
            </button>
            <button
              onClick={() => setShowDatasetPreview(true)}
              className="px-6 py-3 bg-primary hover:bg-primary-hover text-white rounded-xl font-medium transition-colors flex items-center gap-2"
            >
              <span>Explore</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Panel Dropdown */}
          {showFilters && (
            <div className="mt-4 glass-panel rounded-2xl p-6 animate-in fade-in slide-in-from-top-2 text-left">
              <div className="flex justify-between items-center mb-5">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-primary" />
                  Advanced Filters
                </h3>
                <button onClick={() => { setFilters({}); setSearchTerm(''); }} className="text-xs text-white/50 hover:text-white flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors">
                  <RotateCcw className="w-3 h-3" /> Reset All
                </button>
              </div>

              {/* Section 1: Primary Range Sliders (min row, then max row) */}
              <div className="mb-4">
                <h4 className="text-[10px] text-white/30 uppercase tracking-widest mb-3">Primary Ranges</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-1">
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Hardness</label>
                    <input type="range" min="0" max="10" step="0.5" value={filters.minHardness || 0} onChange={(e) => setFilters({ ...filters, minHardness: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minHardness || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Density (g/cm³)</label>
                    <input type="range" min="0" max="25" step="0.5" value={filters.minDensity || 0} onChange={(e) => setFilters({ ...filters, minDensity: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minDensity || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Refractive Index</label>
                    <input type="range" min="0" max="5" step="0.05" value={filters.minRI || 0} onChange={(e) => setFilters({ ...filters, minRI: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minRI || 0}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Hardness</label>
                    <input type="range" min="0" max="10" step="0.5" value={filters.maxHardness ?? 10} onChange={(e) => setFilters({ ...filters, maxHardness: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxHardness ?? 10}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Density (g/cm³)</label>
                    <input type="range" min="0" max="25" step="0.5" value={filters.maxDensity ?? 25} onChange={(e) => setFilters({ ...filters, maxDensity: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxDensity ?? 25}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Refractive Index</label>
                    <input type="range" min="0" max="5" step="0.05" value={filters.maxRI ?? 5} onChange={(e) => setFilters({ ...filters, maxRI: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxRI ?? 5}</div>
                  </div>
                </div>
              </div>

              {/* Section 2: Secondary Range Sliders */}
              <div className="mb-5 pt-4 border-t border-white/5">
                <h4 className="text-[10px] text-white/30 uppercase tracking-widest mb-3">Chemical Ranges</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-1">
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Molar Mass (g/mol)</label>
                    <input type="range" min="0" max="2000" step="10" value={filters.minMolarMass || 0} onChange={(e) => setFilters({ ...filters, minMolarMass: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minMolarMass || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Molar Volume (L/mol)</label>
                    <input type="range" min="0" max="1" step="0.01" value={filters.minMolarVolume || 0} onChange={(e) => setFilters({ ...filters, minMolarVolume: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minMolarVolume || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Specific Gravity</label>
                    <input type="range" min="0" max="25" step="0.5" value={filters.minSpecificGravity || 0} onChange={(e) => setFilters({ ...filters, minSpecificGravity: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minSpecificGravity || 0}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Molar Mass (g/mol)</label>
                    <input type="range" min="0" max="2000" step="10" value={filters.maxMolarMass ?? 2000} onChange={(e) => setFilters({ ...filters, maxMolarMass: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxMolarMass ?? 2000}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Molar Volume (L/mol)</label>
                    <input type="range" min="0" max="1" step="0.01" value={filters.maxMolarVolume ?? 1} onChange={(e) => setFilters({ ...filters, maxMolarVolume: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxMolarVolume ?? 1}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Specific Gravity</label>
                    <input type="range" min="0" max="25" step="0.5" value={filters.maxSpecificGravity ?? 25} onChange={(e) => setFilters({ ...filters, maxSpecificGravity: parseFloat(e.target.value) })} className="w-full cursor-pointer" />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxSpecificGravity ?? 25}</div>
                  </div>
                </div>
              </div>

              {/* Section 3: Dropdowns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5 pt-4 border-t border-white/5">
                <div>
                  <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Crystal System</label>
                  <FilterDropdown
                    value={filters.crystalSystem || 'All'}
                    onChange={(v) => setFilters({ ...filters, crystalSystem: v })}
                    placeholder="All Systems"
                    options={[
                      { value: 'All', label: 'All Systems' },
                      { value: 'Triclinic', label: 'Triclinic' },
                      { value: 'Monoclinic', label: 'Monoclinic' },
                      { value: 'Orthorhombic', label: 'Orthorhombic' },
                      { value: 'Tetragonal', label: 'Tetragonal' },
                      { value: 'Hexagonal', label: 'Hexagonal' },
                      { value: 'Trigonal', label: 'Trigonal' },
                      { value: 'Cubic', label: 'Cubic' },
                      { value: 'Amorphous', label: 'Amorphous' },
                      { value: 'Unknown', label: 'Unknown' },
                    ]}
                  />
                </div>

                {/* Multi-select Elements */}
                <div>
                  <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">
                    Contains Elements {filters.elements && filters.elements.length > 0 && <span className="text-primary">({filters.elements.length})</span>}
                  </label>
                  <div className="relative">
                    <FilterDropdown
                      value="All"
                      onChange={(v) => {
                        if (v === 'All') return;
                        const current = filters.elements || [];
                        if (!current.includes(v)) {
                          setFilters({ ...filters, elements: [...current, v] });
                        }
                      }}
                      placeholder="Add element..."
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
          )}
        </div>
      </div>

      {/* Live Search Results */}
      {results.length > 0 ? (
        <div className="w-full max-w-5xl mt-12 z-20 animate-in fade-in slide-in-from-bottom-8 duration-500">
          <div className="flex justify-between items-end mb-6 px-2">
            {(() => {
              const hasFilters = searchTerm || filters.minHardness || (filters.maxHardness && filters.maxHardness < 10) || (filters.minDensity && filters.minDensity > 0) || (filters.maxDensity && filters.maxDensity < 25) || (filters.minRI && filters.minRI > 0) || (filters.maxRI && filters.maxRI < 5) || (filters.minMolarMass && filters.minMolarMass > 0) || (filters.maxMolarMass && filters.maxMolarMass < 2000) || (filters.minMolarVolume && filters.minMolarVolume > 0) || (filters.maxMolarVolume && filters.maxMolarVolume < 1) || (filters.minSpecificGravity && filters.minSpecificGravity > 0) || (filters.maxSpecificGravity && filters.maxSpecificGravity < 25) || (filters.crystalSystem && filters.crystalSystem !== 'All') || (filters.elements && filters.elements.length > 0) || filters.highQuality || filters.hasElements;
              return <h2 className="text-2xl font-bold">{hasFilters ? 'Search Results' : 'Featured Minerals'}</h2>;
            })()}
            {(() => {
              const hasFilters = searchTerm || filters.minHardness || (filters.maxHardness && filters.maxHardness < 10) || (filters.minDensity && filters.minDensity > 0) || (filters.maxDensity && filters.maxDensity < 25) || (filters.minRI && filters.minRI > 0) || (filters.maxRI && filters.maxRI < 5) || filters.minMolarMass || filters.minMolarVolume || filters.minSpecificGravity || (filters.crystalSystem && filters.crystalSystem !== 'All') || (filters.elements && filters.elements.length > 0) || filters.highQuality || filters.hasElements;
              return hasFilters ? <span className="text-sm text-white/50">{totalCount.toLocaleString()} found</span> : null;
            })()}
          </div>

          {/* Horizontal Scroll / Swipe Container with progressive loading */}
          <div className="flex overflow-x-auto pb-4 gap-6 custom-scrollbar snap-x">
            {results.slice(0, visibleCount).map((mineral) => (
              <div key={mineral.id} className="min-w-[300px] md:min-w-[350px] snap-center shrink-0" onClick={() => {
                // Scroll to the 3D specimen section
                document.getElementById('specimen-viewer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setSelectedMineral(mineral);
              }}>
                <MineralCard
                  mineral={mineral}
                  isSelected={compareList.some(m => m.id === mineral.id)}
                  onToggleCompare={(e) => {
                    e.stopPropagation();
                    const handleCompareSelect = (mineral: Mineral) => {
                      if (compareList.find((m: Mineral) => m.id === mineral.id)) {
                        setCompareList(prev => prev.filter((m: Mineral) => m.id !== mineral.id));
                      } else {
                        if (compareList.length < 3) {
                          setCompareList(prev => [...prev, mineral]);
                        }
                      }
                    };
                    handleCompareSelect(mineral);
                  }}
                />
              </div>
            ))}
            {/* Sentinel for loading more */}
            {visibleCount < results.length && (
              <div ref={loadMoreRef} className="min-w-[200px] shrink-0 flex items-center justify-center">
                <div className="flex flex-col items-center gap-2 text-white/30">
                  <Loader2 className="w-6 h-6 animate-spin text-primary/50" />
                  <span className="text-xs">{results.length - visibleCount} more</span>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : searchTerm ? (
        <div className="w-full max-w-5xl mt-12 z-20 animate-in fade-in slide-in-from-bottom-8 duration-500">
          <div className="glass-panel rounded-3xl p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
              <Search className="w-7 h-7 text-white/30" />
            </div>
            <h3 className="text-xl font-bold text-white/70 mb-2">No minerals found</h3>
            <p className="text-white/40 text-sm">No results for &quot;{searchTerm}&quot;. Try a different search term.</p>
          </div>
        </div>
      ) : null}
      {/* 3D Crystal Showcase — only show when a mineral is active */}
      {activeMineral && (
        <div id="specimen-viewer" className="hero-3d w-full max-w-5xl mt-12 relative z-0 flex rounded-3xl overflow-hidden glass-panel border border-white/10">
          <div className="w-full relative h-[600px]">
            {/* Decorative UI Overlay */}
            <div className="absolute top-6 left-6 z-10 p-5 glass-panel rounded-2xl min-w-[280px] max-w-sm pointer-events-none">
              <h3 className="text-xs font-bold tracking-wider text-white/50 uppercase mb-2">Specimen Properties</h3>
              <p className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
                {activeMineral.name}
              </p>
              <p className="text-primary font-mono text-sm mt-1 mb-4">{crystalProps.geometryType === 'unknown' ? 'Unclassified System' : crystalProps.geometryType.charAt(0).toUpperCase() + crystalProps.geometryType.slice(1) + ' System'}</p>

              <button
                onClick={() => setShowModal(true)}
                className="pointer-events-auto w-full py-2.5 px-6 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium transition-colors flex justify-center items-center gap-2"
              >
                <FileText className="w-4 h-4 text-primary" />
                View Full Database Profile
              </button>
            </div>

            {/* Crystal System Label */}
            <div className="absolute top-6 right-6 z-10 p-3 px-5 glass-panel rounded-2xl bg-black/40">
              <span className="text-xs font-bold tracking-wider text-white/40 uppercase">Crystal System</span>
              <p className="text-sm font-medium text-white mt-0.5">
                {crystalProps.geometryType === 'unknown' ? 'Data not available' : crystalProps.geometryType.charAt(0).toUpperCase() + crystalProps.geometryType.slice(1)}
              </p>
            </div>

            <div className="absolute bottom-6 right-6 z-10 flex gap-4 pointer-events-none">
              <div className="p-4 glass-panel rounded-xl flex flex-col min-w-[100px]">
                <span className="text-xs text-white/50 uppercase tracking-widest mb-1">Hardness</span>
                <span className="font-mono text-xl">{activeMineral.mohs_hardness || 'N/A'}</span>
              </div>
              <div className="p-4 glass-panel rounded-xl flex flex-col min-w-[100px]">
                <span className="text-xs text-white/50 uppercase tracking-widest mb-1">Index (RI)</span>
                <span className="font-mono text-xl">{activeMineral.refractive_index ? activeMineral.refractive_index.substring(0, 5) : 'N/A'}</span>
              </div>
            </div>

            <CrystalViewer properties={crystalProps} />
          </div>
        </div>
      )}

      {/* Comparative Section (Dynamic) */}
      <CompareSection minerals={compareList} />

      {/* Modal */}
      {showModal && activeMineral && (
        <MineralModal mineral={activeMineral} onClose={() => setShowModal(false)} />
      )}

      {/* Dataset Preview Modal */}
      {showDatasetPreview && (
        <DatasetPreviewModal
          onClose={() => setShowDatasetPreview(false)}
          filters={filters}
          setFilters={setFilters}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
        />
      )}

      {/* Footer */}
      <footer className="w-full relative z-20 flex justify-center items-center py-8 mt-32 border-t border-white/5 text-white/40 text-sm text-center">
        <p>Built with Next.js, Supabase, and Three.js for the DBMS Project.</p>
      </footer>
    </main>
  );
}

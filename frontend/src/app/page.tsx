/*
Core file role:
- Purpose: Main UI orchestrator for search, filters, cards, compare, dataset modal, and 3D specimen viewer.
- Behavior: Coordinates app-level state and composes feature components around useMineralSearch results.
- Cross references: src/hooks/useMineralSearch.ts, src/context/MineralContext.tsx, src/components/*.
*/

"use client";

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import gsap from 'gsap';

import { Search, Sparkles, Gem, ArrowRight, Activity, RotateCcw, Database, FileText, X, SlidersHorizontal, Loader2, CheckCircle2, ChevronUp, ChevronsUp } from 'lucide-react';
import CrystalViewer from '@/components/CrystalViewer';
import MineralCard from '@/components/MineralCard';
import CompareSection from '@/components/CompareSection';
import FilterDropdown from '@/components/FilterDropdown';
import MineralModal from '@/components/MineralModal';
import { DatasetPreviewModal } from '@/components/DatasetPreviewModal';
import StyledRange from '@/components/StyledRange';
import { useMineralSearch, SearchFilters } from '@/hooks/useMineralSearch';
import { Mineral } from '@/types/mineral';

export default function Home() {
  // 1. App-Level UI States
  const heroRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMineral, setSelectedMineral] = useState<Mineral | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDatasetPreview, setShowDatasetPreview] = useState(false);
  const [compareList, setCompareList] = useState<Mineral[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  // 2. Data Hook Integration: useMineralSearch handles full reactive search/filter pipeline
  const { results, isLoading, exactMatch, totalCount } = useMineralSearch(searchTerm, filters);
  
  // Selection Logic: User click > Exact search match > Top result of list
  const activeMineral = selectedMineral || exactMatch || (results.length > 0 ? results[0] : null);

  // Reset selected mineral whenever search criteria changes
  useEffect(() => {
    setSelectedMineral(null);
  }, [searchTerm, filters]);

  // 3. UI Optimization: Progressive loading / Virtualization helpers
  // Prevents the DOM from choking on 3,000+ 3D-integrated cards at once.
  const EXPAND_TIERS = [90, 300, 900];
  const [visibleCount, setVisibleCount] = useState(90);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Horizontal Scroll Sentinel (Lazy Loading on Scroll)
  const [scrollVisibleCount, setScrollVisibleCount] = useState(100);
  const scrollSentinelRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Reset viewport virtualization on new search results
  useEffect(() => {
    setVisibleCount(90);
    setScrollVisibleCount(100);
  }, [results]);

  // Observer Pattern: Automatically load next 100 items when user scrolls to end of horizon
  useEffect(() => {
    if (!scrollSentinelRef.current || !scrollContainerRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setScrollVisibleCount(prev => Math.min(prev + 100, results.length));
        }
      },
      { root: scrollContainerRef.current, threshold: 0.1 }
    );
    observer.observe(scrollSentinelRef.current);
    return () => observer.disconnect();
  }, [results.length, scrollVisibleCount]);

  // 4. Heuristic Logic: Data fallback for missing columns in Kaggle dataset
  // Maps mineral name tokens (Ruby, Emerald, etc.) to Hex color codes for the 3D specimens.
  const getMineralColor = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('ruby')) return '#ef4444';
    if (lower.includes('emerald') || lower.includes('malachite')) return '#10b981';
    if (lower.includes('sapphire') || lower.includes('lapis') || lower.includes('azurite')) return '#3b82f6';
    if (lower.includes('amethyst')) return '#8b5cf6';
    if (lower.includes('citrine') || lower.includes('topaz') || lower.includes('gold')) return '#eab308';
    if (lower.includes('rose quartz') || lower.includes('rhodonite')) return '#f472b6';
    if (lower.includes('moissanite') || lower.includes('quartz') || lower.includes('salt') || lower.includes('halite')) return '#ffffff'; // mapped as colorless/glass
    if (lower.includes('obsidian') || lower.includes('coal') || lower.includes('graphite')) return '#171717';
    return '#8b5cf6'; // Default generic purple fallback
  };

  // 5. Crystal System Mapper: Translates DB numeric codes/strings to Three.js Geometry identifiers
  // Mapping: 1=Triclinic, 2=Monoclinic, 3=Orthorhombic, 4=Tetragonal, 5=Hexagonal, 6=Trigonal, 7=Cubic, 8=Amorphous
  const mapCrystalSystem = (system: string | null): string => {
    if (!system) return 'unknown';
    const s = system.toString().trim();

    const numericMap: Record<string, string> = {
      '0': 'unknown', '1': 'triclinic', '2': 'monoclinic', '3': 'orthorhombic',
      '4': 'tetragonal', '5': 'hexagonal', '6': 'trigonal', '7': 'cubic', '8': 'amorphous',
    };
    if (numericMap[s]) return numericMap[s];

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

  // 6. Reactive 3D State: Keeps CrystalMesh props in sync with the currently active mineral.
  const [crystalProps, setCrystalProps] = useState({
    color: '#8b5cf6',
    roughness: 0.1,
    transmission: 0.9,
    thickness: 2.0,
    ior: 1.5,
    geometryType: 'unknown' as any,
  });

  // Effect: Updates the 3D Viewer IOR (Refractive Index) and Geometry on mineral selection.
  useEffect(() => {
    if (activeMineral) {
      let riStr = activeMineral.refractive_index;
      if (!riStr || riStr === '0' || riStr === '0.0') {
        riStr = activeMineral.estimated_refractive_index?.toString() || '1.5';
      }
      setCrystalProps(prev => ({
        ...prev,
        ior: parseFloat(riStr.substring(0, 4)) || 1.5,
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

  const handleToggleCompare = useCallback((e: React.MouseEvent, mineral: Mineral) => {
    e.stopPropagation();
    setCompareList(prev => {
      if (prev.find(m => m.id === mineral.id)) {
        return prev.filter(m => m.id !== mineral.id);
      } else {
        return [...prev, mineral];
      }
    });
  }, []);

  const handleMineralClick = useCallback((mineral: Mineral) => {
    document.getElementById('specimen-viewer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setSelectedMineral(mineral);
  }, []);

  const handleMineralClickDataset = useCallback((mineral: Mineral) => {
    document.getElementById('specimen-viewer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setSelectedMineral(mineral);
    setShowModal(true);
  }, []);

  const handleToggleCompareDataset = useCallback((mineral: Mineral) => {
    setCompareList(prev => {
      if (prev.find((m: Mineral) => m.id === mineral.id)) {
        return prev.filter((m: Mineral) => m.id !== mineral.id);
      } else {
        return [...prev, mineral];
      }
    });
  }, []);

  const handleBatchCompareDataset = useCallback((minerals: Mineral[], action: 'add' | 'remove') => {
    if (action === 'add') {
      setCompareList(prev => {
        const existingIds = new Set(prev.map(m => m.id));
        const newMinerals = minerals.filter(m => !existingIds.has(m.id));
        return [...prev, ...newMinerals];
      });
    } else {
      const removeIds = new Set(minerals.map(m => m.id));
      setCompareList(prev => prev.filter(m => !removeIds.has(m.id)));
    }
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
        <div className="hero-search w-full max-w-[700px] relative z-20">
          <div className="glass-panel rounded-2xl p-2 flex items-center gap-3 transition-all focus-within:ring-2 focus-within:ring-primary/50">
            <Search className="w-6 h-6 text-white/40 ml-3" />
            <input
              type="text"
              placeholder="Search by name, common name and crystal system."
              className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-white/30 text-lg py-3"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {isLoading && <Activity className="w-5 h-5 text-primary animate-spin mr-3" />}
            <button
              onClick={() => setShowFilters(!showFilters)}
              aria-label="Toggle advanced filters"
              className={`p-3 rounded-xl transition-colors hidden sm:flex items-center gap-2 relative ${showFilters ? 'bg-primary text-white' : 'bg-white/5 hover:bg-white/10 text-white/60'}`}
            >
              <SlidersHorizontal className="w-5 h-5" />
              {(() => {
                const count = [
                  filters.minHardness !== undefined && filters.minHardness > 0,
                  filters.maxHardness !== undefined && filters.maxHardness < 10,
                  filters.minDensity !== undefined && filters.minDensity > 0,
                  filters.maxDensity !== undefined && filters.maxDensity < 25,
                  filters.minRI !== undefined && filters.minRI > 0,
                  filters.maxRI !== undefined && filters.maxRI < 5,
                  filters.minMolarMass !== undefined && filters.minMolarMass > 0,
                  filters.maxMolarMass !== undefined && filters.maxMolarMass < 2000,
                  filters.minMolarVolume !== undefined && filters.minMolarVolume > 0,
                  filters.maxMolarVolume !== undefined && filters.maxMolarVolume < 1,
                  filters.minSpecificGravity !== undefined && filters.minSpecificGravity > 0,
                  filters.maxSpecificGravity !== undefined && filters.maxSpecificGravity < 25,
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
            <div className="mt-4 glass-panel rounded-2xl p-6 animate-in fade-in slide-in-from-top-2 text-left overflow-visible w-[72rem] max-w-[95vw] -translate-x-1/2 left-1/2 relative">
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
                    <StyledRange min={0} max={10} step={0.5} value={filters.minHardness || 0} onChange={(v) => setFilters({ ...filters, minHardness: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minHardness || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Density (g/cm³)</label>
                    <StyledRange min={0} max={25} step={0.5} value={filters.minDensity || 0} onChange={(v) => setFilters({ ...filters, minDensity: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minDensity || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Refractive Index</label>
                    <StyledRange min={0} max={5} step={0.05} value={filters.minRI || 0} onChange={(v) => setFilters({ ...filters, minRI: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minRI || 0}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Hardness</label>
                    <StyledRange min={0} max={10} step={0.5} value={filters.maxHardness ?? 10} onChange={(v) => setFilters({ ...filters, maxHardness: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxHardness ?? 10}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Density (g/cm³)</label>
                    <StyledRange min={0} max={25} step={0.5} value={filters.maxDensity ?? 25} onChange={(v) => setFilters({ ...filters, maxDensity: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxDensity ?? 25}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Refractive Index</label>
                    <StyledRange min={0} max={5} step={0.05} value={filters.maxRI ?? 5} onChange={(v) => setFilters({ ...filters, maxRI: v })} />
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
                    <StyledRange min={0} max={2000} step={10} value={filters.minMolarMass || 0} onChange={(v) => setFilters({ ...filters, minMolarMass: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minMolarMass || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Molar Volume (L/mol)</label>
                    <StyledRange min={0} max={1} step={0.01} value={filters.minMolarVolume || 0} onChange={(v) => setFilters({ ...filters, minMolarVolume: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minMolarVolume || 0}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Min Specific Gravity</label>
                    <StyledRange min={0} max={25} step={0.5} value={filters.minSpecificGravity || 0} onChange={(v) => setFilters({ ...filters, minSpecificGravity: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.minSpecificGravity || 0}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Molar Mass (g/mol)</label>
                    <StyledRange min={0} max={2000} step={10} value={filters.maxMolarMass ?? 2000} onChange={(v) => setFilters({ ...filters, maxMolarMass: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxMolarMass ?? 2000}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Molar Volume (L/mol)</label>
                    <StyledRange min={0} max={1} step={0.01} value={filters.maxMolarVolume ?? 1} onChange={(v) => setFilters({ ...filters, maxMolarVolume: v })} />
                    <div className="text-right text-xs font-mono mt-1 text-primary">{filters.maxMolarVolume ?? 1}</div>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">Max Specific Gravity</label>
                    <StyledRange min={0} max={25} step={0.5} value={filters.maxSpecificGravity ?? 25} onChange={(v) => setFilters({ ...filters, maxSpecificGravity: v })} />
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
        <div className="w-full max-w-6xl mt-12 z-20 animate-in fade-in slide-in-from-bottom-8 duration-500">
          <div className="flex justify-between items-center mb-6 px-2">
            <div className="flex items-center gap-4">
              {(() => {
                const hasFilters = searchTerm || filters.minHardness || (filters.maxHardness && filters.maxHardness < 10) || (filters.minDensity && filters.minDensity > 0) || (filters.maxDensity && filters.maxDensity < 25) || (filters.minRI && filters.minRI > 0) || (filters.maxRI && filters.maxRI < 5) || (filters.minMolarMass && filters.minMolarMass > 0) || (filters.maxMolarMass && filters.maxMolarMass < 2000) || (filters.minMolarVolume && filters.minMolarVolume > 0) || (filters.maxMolarVolume && filters.maxMolarVolume < 1) || (filters.minSpecificGravity && filters.minSpecificGravity > 0) || (filters.maxSpecificGravity && filters.maxSpecificGravity < 25) || (filters.crystalSystem && filters.crystalSystem !== 'All') || (filters.elements && filters.elements.length > 0) || filters.highQuality || filters.hasElements;
                return <h2 className="text-2xl font-bold">{hasFilters ? 'Search Results' : 'Featured Minerals'}</h2>;
              })()}
              <span className="text-sm text-white/50">{totalCount.toLocaleString()} found</span>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${isExpanded ? 'bg-primary/20 text-primary border-primary/30' : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10'
                }`}
            >
              <ChevronUp className={`w-4 h-4 transition-transform ${isExpanded ? '' : 'rotate-180'}`} />
              {isExpanded ? 'Collapse' : 'Expand'}
            </button>
          </div>

          {/* Default: Horizontal 3-card scroll. Expanded: Full Grid */}
          {isExpanded ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {results.slice(0, visibleCount).map((mineral) => (
                  <div key={mineral.id} onClick={() => handleMineralClick(mineral)}>
                    <MineralCard
                      mineral={mineral}
                      isSelected={compareList.some(m => m.id === mineral.id)}
                      onToggleCompare={(e) => handleToggleCompare(e, mineral)}
                    />
                  </div>
                ))}
              </div>
              {visibleCount < results.length && (
                <div className="flex justify-center mt-8">
                  <button
                    onClick={() => {
                      // Find next tier
                      const nextTier = EXPAND_TIERS.find(t => t > visibleCount);
                      setVisibleCount(nextTier || results.length);
                    }}
                    className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white transition-colors font-medium flex items-center gap-3"
                  >
                    <span>Show More</span>
                    <span className="text-xs text-white/30 font-mono">
                      {(() => {
                        const nextTier = EXPAND_TIERS.find(t => t > visibleCount);
                        const nextCount = nextTier || results.length;
                        return `(${Math.ceil(nextCount / 3)} rows · ${results.length - visibleCount} remaining)`;
                      })()}
                    </span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div ref={scrollContainerRef} className="flex gap-6 overflow-x-auto pb-4 [scrollbar-width:thin] [scrollbar-color:rgba(139,92,246,0.3)_transparent]">
              {results.slice(0, scrollVisibleCount).map((mineral) => (
                <div key={mineral.id} className="flex-shrink-0" style={{ width: 'calc((100% - 3rem) / 3)' }} onClick={() => handleMineralClick(mineral)}>
                  <MineralCard
                    mineral={mineral}
                    isSelected={compareList.some(m => m.id === mineral.id)}
                    onToggleCompare={(e) => handleToggleCompare(e, mineral)}
                  />
                </div>
              ))}
              {/* Sentinel for auto-loading more */}
              {scrollVisibleCount < results.length && (
                <div ref={scrollSentinelRef} className="flex-shrink-0 w-20 flex items-center justify-center">
                  <div className="text-white/20 text-xs font-mono animate-pulse">Loading...</div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : isLoading ? (
        <div className="w-full mt-12 flex justify-center py-20 z-20">
          <Loader2 className="w-8 h-8 text-white/20 animate-spin" />
        </div>
      ) : (
        <div className="w-full max-w-5xl mt-12 z-20 animate-in fade-in slide-in-from-bottom-8 duration-500">
          <div className="glass-panel rounded-3xl p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
              <Search className="w-7 h-7 text-white/30" />
            </div>
            <h3 className="text-xl font-bold text-white/70 mb-2">No minerals found</h3>
            <p className="text-white/40 text-sm">
              {searchTerm
                ? `No results for "${searchTerm}". Try a different search term or clear your filters.`
                : "No results matched your filters. Try adjusting them."}
            </p>
          </div>
        </div>
      )}
      {/* 3D Crystal Showcase — only show when a mineral is active */}
      {
        activeMineral && (
          <div id="specimen-viewer" className="hero-3d w-full max-w-6xl mt-12 relative z-0 flex rounded-3xl overflow-hidden glass-panel border border-white/10">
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
                  aria-label="View full database profile"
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
                  <span className="font-mono text-xl">
                    {activeMineral.refractive_index
                      ? (!isNaN(Number(activeMineral.refractive_index))
                        ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(Number(activeMineral.refractive_index))
                        : activeMineral.refractive_index)
                      : 'N/A'}
                  </span>
                </div>
              </div>

              <CrystalViewer properties={crystalProps} />
            </div>
          </div>
        )
      }

      {/* Comparative Section (Dynamic) */}
      <CompareSection minerals={compareList} onReset={() => setCompareList([])} />

      {/* Modal */}
      {
        showModal && activeMineral && (
          <MineralModal mineral={activeMineral} onClose={() => setShowModal(false)} />
        )
      }

      {/* Dataset Preview Modal */}
      {
        showDatasetPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 pb-20 mt-16">
            <DatasetPreviewModal
              onClose={() => setShowDatasetPreview(false)}
              filters={filters}
              setFilters={setFilters}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              compareList={compareList}
              onToggleCompare={handleToggleCompareDataset}
              onBatchCompare={handleBatchCompareDataset}
              onSelectMineral={handleMineralClickDataset}
            />
          </div>
        )
      }

      {/* Footer */}
      <footer className="w-full relative z-20 flex justify-center items-center py-8 mt-32 border-t border-white/5 text-white/40 text-sm text-center">
        <p>Built with Next.js, Supabase, and Three.js for the DBMS Project.</p>
      </footer>

      {/* Scroll to Top Button — hidden when dataset preview is open */}
      {
        !showDatasetPreview && (
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-6 right-6 z-[400] w-12 h-12 rounded-full bg-primary/80 hover:bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/30 transition-all hover:scale-110 backdrop-blur-sm border border-white/20"
            title="Scroll to Top"
            aria-label="Scroll to top"
          >
            <ChevronsUp className="w-5 h-5" />
          </button>
        )
      }
    </main >
  );
}

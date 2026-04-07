/*
Core file role:
- Purpose: Canonical TypeScript contract for mineral records.
- Behavior: Defines all fields used across cache, search/filter logic, and UI rendering.
- Cross references: src/context/MineralContext.tsx, src/hooks/useMineralSearch.ts, src/components/MineralCard.tsx, src/components/MineralModal.tsx.
*/

export interface Mineral {
    id: string;
    name: string;
    general_name: string | null;
    formula?: string;
    crystal_structure: string;
    notable_occurrences: string;
    uses: string;
    color: string | null;
    transparency: string | null;
    luster: string | null;
    streak: string | null;
    cleavage: string | null;
    aliases: string | null;
    image_url: string | null;
    price_live_inr: number | null;
    price_estimate_inr: number | null;
    mohs_hardness: number | null;
    specific_gravity: number | null;
    refractive_index: string | null;
    molar_mass: number | null;
    molar_volume: number | null;
    calculated_density: number | null;
    crystal_lattice: any | null;
    crystal_system_name?: string | null;
    estimated_refractive_index?: number | null;
    ri_is_estimated?: boolean | null;

    // Optical (from Kaggle CSV)
    diaphaneity?: string | null;
    optical?: string | null;
    dispersion?: string | null;

    // Element composition (% by weight, entire periodic table)
    hydrogen?: number | null;
    helium?: number | null;
    lithium?: number | null;
    beryllium?: number | null;
    boron?: number | null;
    carbon?: number | null;
    nitrogen?: number | null;
    oxygen?: number | null;
    fluorine?: number | null;
    neon?: number | null;
    sodium?: number | null;
    magnesium?: number | null;
    aluminium?: number | null;
    silicon?: number | null;
    phosphorus?: number | null;
    sulfur?: number | null;
    chlorine?: number | null;
    argon?: number | null;
    potassium?: number | null;
    calcium?: number | null;
    scandium?: number | null;
    titanium?: number | null;
    vanadium?: number | null;
    chromium?: number | null;
    manganese?: number | null;
    iron?: number | null;
    cobalt?: number | null;
    nickel?: number | null;
    copper?: number | null;
    zinc?: number | null;
    gallium?: number | null;
    germanium?: number | null;
    arsenic?: number | null;
    selenium?: number | null;
    bromine?: number | null;
    krypton?: number | null;
    rubidium?: number | null;
    strontium?: number | null;
    yttrium?: number | null;
    zirconium?: number | null;
    niobium?: number | null;
    molybdenum?: number | null;
    technetium?: number | null;
    ruthenium?: number | null;
    rhodium?: number | null;
    palladium?: number | null;
    silver?: number | null;
    cadmium?: number | null;
    indium?: number | null;
    tin?: number | null;
    antimony?: number | null;
    tellurium?: number | null;
    iodine?: number | null;
    xenon?: number | null;
    cesium?: number | null;
    barium?: number | null;
    lanthanum?: number | null;
    cerium?: number | null;
    praseodymium?: number | null;
    neodymium?: number | null;
    promethium?: number | null;
    samarium?: number | null;
    europium?: number | null;
    gadolinium?: number | null;
    terbium?: number | null;
    dysprosium?: number | null;
    holmium?: number | null;
    erbium?: number | null;
    thulium?: number | null;
    ytterbium?: number | null;
    lutetium?: number | null;
    hafnium?: number | null;
    tantalum?: number | null;
    tungsten?: number | null;
    rhenium?: number | null;
    osmium?: number | null;
    iridium?: number | null;
    platinum?: number | null;
    gold?: number | null;
    mercury?: number | null;
    thallium?: number | null;
    lead?: number | null;
    bismuth?: number | null;
    polonium?: number | null;
    astatine?: number | null;
    radon?: number | null;
    francium?: number | null;
    radium?: number | null;
    actinium?: number | null;
    thorium?: number | null;
    protactinium?: number | null;
    uranium?: number | null;
    neptunium?: number | null;
    plutonium?: number | null;
    americium?: number | null;
    curium?: number | null;
    berkelium?: number | null;
    californium?: number | null;
    einsteinium?: number | null;
    fermium?: number | null;
    mendelevium?: number | null;
    nobelium?: number | null;
    lawrencium?: number | null;
    rutherfordium?: number | null;
    dubnium?: number | null;
    seaborgium?: number | null;
    bohrium?: number | null;
    hassium?: number | null;
    meitnerium?: number | null;
    darmstadtium?: number | null;
    roentgenium?: number | null;
    copernicium?: number | null;
    nihonium?: number | null;
    flerovium?: number | null;
    moscovium?: number | null;
    livermorium?: number | null;
    tennessine?: number | null;
    oganesson?: number | null;

    // Polyatomic ions
    cyanide?: string | null;
    nitrate?: string | null;
    hydroxyl?: string | null;
    acetate?: string | null;
    phosphate?: string | null;
    sulphate?: string | null;
    carbonate?: string | null;
    ammonium?: string | null;
    hydrated_water?: string | null;
    element_count?: number | null;
}

// Helper: All element keys for iteration
export const ELEMENT_KEYS: (keyof Mineral)[] = [
    'hydrogen', 'helium', 'lithium', 'beryllium', 'boron', 'carbon',
    'nitrogen', 'oxygen', 'fluorine', 'neon', 'sodium', 'magnesium',
    'aluminium', 'silicon', 'phosphorus', 'sulfur', 'chlorine', 'argon',
    'potassium', 'calcium', 'scandium', 'titanium', 'vanadium', 'chromium',
    'manganese', 'iron', 'cobalt', 'nickel', 'copper', 'zinc', 'gallium',
    'germanium', 'arsenic', 'selenium', 'bromine', 'krypton', 'rubidium',
    'strontium', 'yttrium', 'zirconium', 'niobium', 'molybdenum',
    'technetium', 'ruthenium', 'rhodium', 'palladium', 'silver', 'cadmium',
    'indium', 'tin', 'antimony', 'tellurium', 'iodine', 'xenon', 'cesium',
    'barium', 'lanthanum', 'cerium', 'praseodymium', 'neodymium',
    'promethium', 'samarium', 'europium', 'gadolinium', 'terbium',
    'dysprosium', 'holmium', 'erbium', 'thulium', 'ytterbium', 'lutetium',
    'hafnium', 'tantalum', 'tungsten', 'rhenium', 'osmium', 'iridium',
    'platinum', 'gold', 'mercury', 'thallium', 'lead', 'bismuth',
    'polonium', 'astatine', 'radon', 'francium', 'radium', 'actinium',
    'thorium', 'protactinium', 'uranium', 'neptunium', 'plutonium',
    'americium', 'curium', 'berkelium', 'californium', 'einsteinium',
    'fermium', 'mendelevium', 'nobelium', 'lawrencium', 'rutherfordium',
    'dubnium', 'seaborgium', 'bohrium', 'hassium', 'meitnerium',
    'darmstadtium', 'roentgenium', 'copernicium', 'nihonium', 'flerovium',
    'moscovium', 'livermorium', 'tennessine', 'oganesson',
];

export const POLYATOMIC_KEYS: (keyof Mineral)[] = [
    'cyanide', 'nitrate', 'hydroxyl', 'acetate', 'phosphate',
    'sulphate', 'carbonate', 'ammonium', 'hydrated_water',
];

/**
 * Chapter taxonomy + keyword lexicon used to map each question to one of the
 * chapters listed in its own QRP set. The chapter names are taken verbatim from
 * the "Contents" page of each source PDF. Nothing here invents new chapters.
 *
 * Mapping method: each question is scored only against the chapters that its
 * own set covers (2-4 candidates), using domain keywords. The resulting
 * confidence is stored on every question; low-confidence mappings are flagged
 * for manual verification.
 */

export type SubjectKey = 'physics' | 'chemistry' | 'mathematics';

export interface ChapterDef {
  name: string;
  branch?: string;
  keywords: string[];
}

export interface SubjectDef {
  key: SubjectKey;
  name: string;
  pdf: string;
  /** QRP sets, in order; each entry lists the chapters covered by that set. */
  sets: string[][];
  chapters: ChapterDef[];
  page: { top: number; bottom: number; x0: number; x1: number };
}

const physicsChapters: ChapterDef[] = [
  {
    name: 'Mathematics in Physics',
    keywords: [
      'vector', 'vectors', 'dot product', 'cross product', 'scalar product', 'vector product',
      'unit vector', 'resultant', 'component', 'components', 'perpendicular', 'parallel',
      'calculus', 'differentiat', 'derivative', 'integrat', 'slope', 'area under', 'graph',
      'binomial approximation', 'percentage change', 'rate of change', 'angle', 'projection',
      'position vector', 'magnitude of', 'direction of', 'component of the force',
      'dimensional formula', 'dimensional', 'dimensions', 'significant figure', 'significant figures',
      'percentage error', 'maximum percentage error', 'least count', 'vernier', 'screw gauge',
      'micrometer', 'unit', 'units', 'si unit', 'fundamental unit', 'order of magnitude',
      'measurement', 'measured', 'precision', 'accuracy', 'dimensional analysis',
      'dimensional consistency', 'physical quantity', 'error in the', 'relative error',
    ],
  },
  {
    name: 'Units & Dimensions',
    keywords: [
      'dimensional formula', 'dimensions', 'dimensional consistency', 'significant figure',
      'significant figures', 'percentage error', 'maximum percentage error', 'least count',
      'vernier', 'screw gauge', 'micrometer', 'si unit', 'fundamental unit', 'fundamental quantity',
      'order of magnitude', 'measurement', 'measured', 'precision', 'accuracy', 'density of the wire',
      'resistivity', 'dimensional analysis', 'physical quantity', 'unit of', 'new system of units',
      'dimensional', 'error', 'errors', 'instrument', 'zero error', 'pitch', 'circular scale',
    ],
  },
  {
    name: 'Motion in One Dimension',
    keywords: [
      'velocity', 'acceleration', 'displacement', 'distance travelled', 'uniformly accelerated',
      'uniform acceleration', 'retardation', 'deceleration', 'free fall', 'freely falling',
      'thrown vertically', 'dropped', 'v-t graph', 'velocity-time', 'position-time', 'x-t graph',
      'straight line', 'average velocity', 'instantaneous velocity', 'stopping distance', 'brakes',
      'motion along', 'x-axis', 'initial velocity', 'final velocity', 'at rest', 'journey',
      'car', 'train', 'lift', 'particle moving', 'speed-time', 'distance and displacement',
      'starts from rest', 'moves with', 'one dimension', 'along a straight',
    ],
  },
  {
    name: 'Motion in Two Dimensions',
    keywords: [
      'projectile', 'trajectory', 'horizontal range', 'maximum height', 'time of flight',
      'projected', 'circular motion', 'angular velocity', 'angular acceleration', 'centripetal',
      'tangential', 'radius of curvature', 'river', 'boat', 'swimmer', 'rain', 'relative velocity',
      'two dimensions', 'xy-plane', 'x-y plane', 'inclined plane', 'uniform circular',
      'horizontal velocity', 'angle of projection', 'vertical velocity', 'bank', 'crossing',
    ],
  },
  {
    name: 'Laws of Motion',
    keywords: [
      'newton', 'friction', 'coefficient of friction', 'tension', 'normal reaction', 'pulley',
      'block', 'inclined plane', 'pseudo force', 'banking', 'apparent weight', 'impulse',
      'constrained motion', 'wedge', 'string', 'atwood', 'free body', 'force of', 'mass m',
      'acceleration of the block', 'contact force', 'reaction force', 'inertia', 'momentum',
      'lift', 'weighing machine', 'spring balance', 'frictional force', 'rough surface',
    ],
  },
  {
    name: 'Work, Power & Energy',
    keywords: [
      'work done', 'kinetic energy', 'potential energy', 'conservative', 'non-conservative',
      'power', 'average power', 'spring constant', 'elastic potential', 'work-energy',
      'mechanical energy', 'horsepower', 'watt', 'joule', 'variable force', 'energy of',
      'power delivered', 'work by', 'energy stored', 'force-displacement', 'pump', 'efficiency',
    ],
  },
  {
    name: 'Center of Mass & Collision',
    keywords: [
      'center of mass', 'centre of mass', 'collision', 'elastic', 'inelastic',
      'coefficient of restitution', 'momentum', 'recoil', 'explosion', 'two bodies',
      'perfectly elastic', 'head-on', 'bullet', 'embedded', 'com', 'sticking', 'impact',
      'conservation of momentum', 'mass of the', 'collides', 'strikes', 'system of particles',
    ],
  },
  {
    name: 'Rotational Motion',
    keywords: [
      'torque', 'angular momentum', 'moment of inertia', 'radius of gyration', 'rotational',
      'rolling', 'pure rolling', 'angular', 'disc', 'ring', 'sphere', 'rod', 'axis of rotation',
      'rotational kinetic energy', 'conservation of angular momentum', 'toppling', 'couple',
      'flywheel', 'pulley', 'moment of force', 'about the axis', 'rotates', 'rotation',
      'moment of inertia of', 'rolling without slipping',
    ],
  },
  {
    name: 'Atomic Physics',
    keywords: [
      'bohr', 'hydrogen atom', 'energy level', 'orbit', 'rydberg', 'spectral', 'ionization energy',
      'atomic', 'electron in', 'nth orbit', 'radius of orbit', 'velocity of electron',
      'spectral lines', 'lyman', 'balmer', 'paschen', 'brackett', 'excitation', 'ground state',
      'energy of the electron', 'hydrogen spectrum', 'angular momentum of electron',
    ],
  },
  {
    name: 'Nuclear Physics',
    keywords: [
      'nucleus', 'nuclear', 'radioactive', 'half-life', 'half life', 'decay', 'alpha', 'beta',
      'gamma', 'mass defect', 'binding energy', 'fission', 'fusion', 'activity', 'becquerel',
      'isotope', 'isobar', 'atomic mass', 'curie', 'disintegration', 'neutron', 'proton',
      'nucleon', 'decays', 'radioactivity', 'daughter nucleus', 'mass number',
    ],
  },
  {
    name: 'Dual Nature of Matter',
    keywords: [
      'photoelectric', 'work function', 'threshold frequency', 'de broglie', 'photon',
      'stopping potential', 'planck', 'quantum', 'matter wave', 'matter waves', 'photoelectron',
      'photoelectrons', 'intensity of light', 'saturation current', 'einstein', 'wavelength of the electron',
      'momentum of the photon', 'energy of a photon', 'light of wavelength', 'radiation incident',
    ],
  },
  {
    name: 'Kinetic Theory of Gases',
    keywords: [
      'ideal gas', 'kinetic theory', 'rms speed', 'root mean square', 'degrees of freedom',
      'mean free path', 'gas law', 'pressure of the gas', 'molecule', 'boltzmann', 'avogadro',
      'molar', 'specific heat of gas', 'monatomic', 'diatomic', 'internal energy of the gas',
      'gas molecule', 'number of molecules', 'volume of the gas', 'kinetic energy of the gas',
    ],
  },
  {
    name: 'Thermal Properties of Matter',
    keywords: [
      'thermal expansion', 'calorimetry', 'latent heat', 'specific heat', 'conduction',
      'convection', 'radiation', 'stefan', 'wien', 'black body', 'emissivity',
      'law of cooling', 'temperature', 'celsius', 'fahrenheit', 'thermometer', 'heat capacity',
      'thermal conductivity', 'composite rod', 'ice', 'steam', 'water equivalent', 'heat loss',
      'thermal resistance', 'rod is', 'junction temperature', 'melting', 'boiling',
    ],
  },
  {
    name: 'Thermodynamics',
    keywords: [
      'thermodynamic', 'first law', 'second law', 'adiabatic', 'isothermal', 'isobaric',
      'isochoric', 'carnot', 'heat engine', 'refrigerator', 'coefficient of performance',
      'entropy', 'cyclic process', 'pv diagram', 'p-v diagram', 'work done by the gas',
      'molar heat capacity', 'reversible', 'heat supplied', 'heat absorbed', 'efficiency of',
      'expansion', 'compression', 'gas is', 'ideal gas undergoes',
    ],
  },
  {
    name: 'Mechanical Properties of Solids',
    keywords: [
      'stress', 'strain', "young's modulus", 'bulk modulus', 'shear modulus', 'elastic limit',
      'hooke', 'wire', 'elongation', 'poisson', 'elastic potential energy', 'breaking stress',
      'thermal stress', 'stretched', 'steel wire', 'compressibility', 'elasticity', 'elastic',
      'length of the wire', 'cross-sectional area', 'load', 'deformation', 'modulus of',
    ],
  },
  {
    name: 'Mechanical Properties of Fluids',
    keywords: [
      'fluid', 'pressure', 'pascal', 'buoyancy', 'archimedes', 'float', 'submerged', 'bernoulli',
      'venturi', 'viscosity', 'terminal velocity', 'reynolds', 'surface tension', 'capillary',
      'meniscus', 'contact angle', 'excess pressure', 'drop', 'bubble', 'streamline', 'torricelli',
      'hydraulic', 'density of liquid', 'mercury', 'barometer', 'flow', 'tube', 'liquid',
      'depth', 'immersed', 'upthrust', 'floatation',
    ],
  },
  {
    name: 'Oscillations',
    keywords: [
      'oscillation', 'simple harmonic', 'shm', 'time period', 'frequency', 'amplitude',
      'spring-mass', 'pendulum', 'restoring force', 'mean position', 'phase', 'angular frequency',
      'damped', 'resonance', 'seconds pendulum', 'harmonic motion', 'oscillates', 'displaced from',
      'equilibrium position', 'period of oscillation', 'spring constant', 'block attached',
    ],
  },
  {
    name: 'Electrostatics',
    keywords: [
      'charge', 'coulomb', 'electric field', 'electric potential', 'potential difference', 'dipole',
      'flux', 'gauss', 'equipotential', 'point charge', 'electric force', 'permittivity',
      'electrostatic', 'field lines', 'charged sphere', 'infinite sheet', 'conductor', 'induction',
      'quantization of charge', 'electric flux', 'field at', 'potential at', 'charged particle',
      'two charges', 'work done in moving', 'electric potential energy',
    ],
  },
  {
    name: 'Gravitation',
    keywords: [
      'gravitational', 'gravity', 'acceleration due to gravity', 'satellite', 'orbit',
      'escape velocity', 'kepler', 'planet', 'earth', 'moon', 'weight', 'geostationary',
      'gravitational potential', 'variation of g', 'height above', 'depth', 'shell',
      'solid sphere', 'gravitational constant', 'orbital period', 'radius of the earth',
      'gravitational field', 'energy of satellite', 'launched',
    ],
  },
  {
    name: 'Capacitance',
    keywords: [
      'capacitor', 'capacitance', 'dielectric', 'parallel plate', 'series combination',
      'parallel combination', 'charge on the capacitor', 'energy stored', 'farad',
      'electric field between', 'battery connected', 'isolated capacitor', 'spherical capacitor',
      'cylindrical capacitor', 'plates', 'inserted', 'capacitor of', 'equivalent capacitance',
      'charged capacitor', 'disconnected',
    ],
  },
  {
    name: 'Current Electricity',
    keywords: [
      'current', 'resistance', 'resistivity', 'ohm', 'circuit', 'battery', 'emf',
      'internal resistance', 'kirchhoff', 'wheatstone', 'potentiometer', 'galvanometer',
      'ammeter', 'voltmeter', 'drift velocity', 'mobility', 'series', 'parallel',
      'power dissipated', 'cell', 'terminal voltage', 'meter bridge', 'shunt', 'heating effect',
      'fuse', 'resistor', 'voltage', 'current through', 'equivalent resistance', 'bulb',
    ],
  },
  {
    name: 'Magnetic Effects of Current',
    keywords: [
      'magnetic field', 'biot', 'ampere', 'solenoid', 'toroid', 'lorentz', 'moving charge',
      'current carrying', 'circular loop', 'straight wire', 'force on', 'tesla', 'magnetic force',
      'velocity selector', 'cyclotron', 'deflection', 'magnetic field at', 'wire carrying',
      'electron moving', 'magnetic field due', 'radius of the path', 'helical',
    ],
  },
  {
    name: 'Magnetic Properties of Matter',
    keywords: [
      'magnetism', 'magnetic material', 'susceptibility', 'permeability', 'hysteresis',
      'ferromagnetic', 'paramagnetic', 'diamagnetic', 'curie', 'magnet', 'domain', 'bar magnet',
      'magnetic dipole', 'earth', 'declination', 'dip', 'coercivity', 'retentivity',
      'magnetisation', 'magnetic moment', 'magnetic substance', 'steel', 'soft iron',
    ],
  },
  {
    name: 'Electromagnetic Induction',
    keywords: [
      'electromagnetic induction', 'faraday', 'lenz', 'induced emf', 'induced current', 'flux',
      'motional emf', 'self inductance', 'mutual inductance', 'henry', 'eddy current', 'generator',
      'changing magnetic', 'coil', 'inductance', 'energy stored in inductor', 'induced charge',
      'magnetic flux', 'rate of change of flux', 'rotating coil', 'sliding rod',
    ],
  },
  {
    name: 'Alternating Current',
    keywords: [
      'alternating current', 'ac circuit', 'rms value', 'reactance', 'impedance', 'lcr',
      'resonance frequency', 'power factor', 'wattless', 'transformer', 'capacitor in',
      'inductor in', 'phase difference', 'peak value', 'quality factor', 'choke', 'alternating',
      'ac source', 'rms current', 'rms voltage', 'inductive reactance', 'capacitive reactance',
      'series lcr', 'a.c.',
    ],
  },
  {
    name: 'Wave Optics',
    keywords: [
      'interference', 'diffraction', "young's double slit", 'double slit', 'fringe', 'fringes',
      'coherence', 'polarization', 'brewster', 'huygens', 'path difference', 'thin film',
      'soap film', 'single slit', 'grating', 'malus', 'unpolarized', 'phase difference',
      'wavelength of light', 'slit', 'screen', 'intensity', 'maxima', 'minima',
    ],
  },
  {
    name: 'Ray Optics',
    keywords: [
      'lens', 'mirror', 'refraction', 'reflection', 'focal length', 'magnification', 'prism',
      'critical angle', 'total internal reflection', 'snell', 'refractive index', 'concave',
      'convex', 'image formed', 'object distance', 'power of lens', 'microscope', 'telescope',
      'eye', 'dispersion', 'optical fibre', 'deviation', 'slab', 'image distance', 'real image',
      'virtual image', 'pole', 'aperture', 'medium of refractive index',
    ],
  },
  {
    name: 'Semiconductors',
    keywords: [
      'semiconductor', 'diode', 'pn junction', 'p-n junction', 'transistor', 'doping', 'p-type',
      'n-type', 'depletion', 'forward bias', 'reverse bias', 'zener', 'rectifier', 'logic gate',
      'band gap', 'intrinsic', 'extrinsic', 'emitter', 'base', 'collector', 'current gain',
      'photodiode', 'led', 'solar cell', 'silicon', 'germanium', 'holes', 'junction',
      'amplifier', 'truth table',
    ],
  },
  {
    name: 'Waves & Sound',
    keywords: [
      'wave', 'wavelength', 'sound', 'speed of sound', 'doppler', 'beats', 'standing wave',
      'organ pipe', 'string', 'harmonic', 'overtone', 'node', 'antinode', 'superposition',
      'progressive', 'transverse', 'longitudinal', 'echo', 'resonance tube', 'intensity of sound',
      'decibel', 'frequency of', 'travelling wave', 'wave equation', 'stationary wave', 'pipe',
    ],
  },
  {
    name: 'Electromagnetic Waves',
    keywords: [
      'electromagnetic wave', 'em wave', 'electromagnetic waves', 'displacement current',
      'maxwell', 'speed of light', 'gamma', 'x-ray', 'ultraviolet', 'infrared', 'microwave',
      'radio wave', 'poynting', 'oscillating electric', 'oscillating magnetic', 'spectrum',
      'vacuum', 'electric and magnetic fields', 'wavelength range',
    ],
  },
];

const chemistryChapters: ChapterDef[] = [
  {
    name: 'Some Basic Concepts of Chemistry',
    branch: 'Physical Chemistry',
    keywords: [
      'mole', 'molar mass', 'stoichiometr', 'empirical formula', 'molecular formula',
      'limiting reagent', 'avogadro', 'molarity', 'molality', 'mole fraction',
      'percentage composition', 'equivalent', 'gram', 'atoms', 'molecules', 'mass percent',
      'law of chemical combination', 'atomic mass', 'vapour density', 'concentration',
      'number of moles', 'mass of', 'reactant', 'product', 'balanced equation', 'solution contains',
    ],
  },
  {
    name: 'Structure of Atom',
    branch: 'Physical Chemistry',
    keywords: [
      'quantum number', 'quantum numbers', 'orbital', 'orbitals', 'electronic configuration',
      'aufbau', 'hund', 'pauli', 'heisenberg', 'de broglie', 'bohr', 'hydrogen spectrum',
      'node', 'nodes', 'radial', 'azimuthal', 'spin', 'schrodinger', 'wave function', 'photon',
      'rydberg', 'energy of electron', 'subshell', 'orbital diagram', 'principal quantum',
      'magnetic quantum', 'uncertainty', 'n+l', 'radial probability', 'energy level',
    ],
  },
  {
    name: 'Solutions',
    branch: 'Physical Chemistry',
    keywords: [
      'solution', 'solute', 'solvent', 'raoult', 'colligative', 'osmotic pressure',
      'elevation in boiling', 'depression in freezing', "van't hoff", 'vapour pressure',
      'ideal solution', 'azeotrope', "henry's law", 'solubility', 'ppm', 'molality',
      'mole fraction', 'freezing point', 'boiling point', 'osmosis', 'semipermeable',
      'relative lowering', 'molar mass of solute', 'non-volatile', 'dissolved',
    ],
  },
  {
    name: 'Electrochemistry',
    branch: 'Physical Chemistry',
    keywords: [
      'electrochemical', 'electrode potential', 'emf', 'galvanic', 'daniell', 'nernst',
      'conductivity', 'molar conductivity', 'kohlrausch', 'faraday', 'electrolysis', 'cell',
      'salt bridge', 'corrosion', 'fuel cell', 'battery', 'lead storage', 'charge', 'discharge',
      'transport number', 'standard hydrogen', 'electrode', 'anode', 'cathode', 'electrolyte',
      'equivalent conductance', 'cell constant', 'decomposition potential', 'rusting',
    ],
  },
  {
    name: 'Chemical Kinetics',
    branch: 'Physical Chemistry',
    keywords: [
      'rate of reaction', 'order of reaction', 'molecularity', 'rate constant', 'half-life',
      'half life', 'activation energy', 'arrhenius', 'catalyst', 'pseudo first order',
      'zero order', 'first order', 'second order', 'collision theory', 'temperature coefficient',
      'initial rate', 'rate law', 'rate expression', 'concentration of reactant', 'decomposes',
      'reaction rate', 'k =', 't1/2', 'integrated rate',
    ],
  },
  {
    name: 'Chemical Equilibrium',
    branch: 'Physical Chemistry',
    keywords: [
      'equilibrium', 'kc', 'kp', 'equilibrium constant', 'le chatelier', 'degree of dissociation',
      'reaction quotient', 'reversible', 'haber', 'dissociation', 'yield', 'moles at equilibrium',
      'partial pressure', 'shift', 'favoured', 'equilibrium concentration', 'k_c', 'k_p',
      'synthesis of ammonia', 'formation of',
    ],
  },
  {
    name: 'Ionic Equilibrium',
    branch: 'Physical Chemistry',
    keywords: [
      'ph', 'poh', 'buffer', 'henderson', 'hydrolysis', 'weak acid', 'weak base', 'ka', 'kb', 'kw',
      'solubility product', 'ksp', 'common ion', 'titration', 'indicator', 'degree of hydrolysis',
      'amphiprotic', 'acid base', 'salt of', 'acidic', 'basic', 'h+', 'oh-', 'ionisation',
      'dissociation constant', 'buffer solution', 'amphoteric',
    ],
  },
  {
    name: 'Redox Reactions',
    branch: 'Physical Chemistry',
    keywords: [
      'oxidation number', 'redox', 'oxidizing agent', 'reducing agent', 'oxidation state',
      'disproportionation', 'balancing', 'half reaction', 'electron transfer', 'kmno4',
      'dichromate', 'equivalent mass', 'n factor', 'oxidised', 'reduced', 'oxidation',
      'reduction', 'permanganate', 'oxalate', 'titrated',
    ],
  },
  {
    name: 'Thermodynamics',
    branch: 'Physical Chemistry',
    keywords: [
      'enthalpy', 'entropy', 'gibbs', 'internal energy', 'first law', 'hess', 'bond enthalpy',
      'calorimetry', 'spontaneous', 'delta h', 'delta g', 'delta s', 'isothermal', 'adiabatic',
      'standard enthalpy', 'combustion', 'formation', 'sublimation', 'lattice enthalpy',
      'reversible', 'expansion', 'thermodynamic', 'heat of', 'work done', 'state function',
      'free energy', 'calorimeter',
    ],
  },
  {
    name: 'Classification of Elements & Periodicity',
    branch: 'Inorganic Chemistry',
    keywords: [
      'periodic', 'period', 'group', 'ionization enthalpy', 'electron gain', 'electronegativity',
      'atomic radius', 'ionic radius', 'shielding', 'effective nuclear charge', 'anomaly',
      'diagonal relationship', 'valence', 'metallic character', 'periodic trend', 'isoelectronic',
      'ionisation energy', 'electron affinity', 'atomic size', 'across the period', 'down the group',
      'periodic table',
    ],
  },
  {
    name: 'Chemical Bonding & Molecular Structure',
    branch: 'Inorganic Chemistry',
    keywords: [
      'bond', 'hybridization', 'hybridisation', 'vsepr', 'molecular orbital', 'bond order',
      'dipole moment', 'resonance', 'sigma', 'pi bond', 'valence bond', 'geometry', 'shape',
      'lone pair', 'bond angle', 'lattice energy', 'fajans', 'hydrogen bond', 'paramagnetic',
      'bond length', 'bond enthalpy', 'formal charge', 'mot', 'bonding', 'molecule is',
      'sp3', 'sp2', 'sp', 'octet', 'polar', 'nonpolar', 'overlap',
    ],
  },
  {
    name: 'IUPAC Nomenclature',
    branch: 'Organic Chemistry',
    keywords: [
      'iupac', 'nomenclature', 'name of', 'naming', 'prefix', 'suffix', 'parent chain', 'locant',
      'alphabetical', 'correct iupac', 'numbering', 'structure is', 'named as', 'systematic name',
      'common name', 'write the name', 'chain length', 'principal functional group',
    ],
  },
  {
    name: 'General Organic Chemistry',
    branch: 'Organic Chemistry',
    keywords: [
      'inductive', 'electromeric', 'resonance effect', 'hyperconjugation', 'carbocation',
      'carbanion', 'free radical', 'acidity of', 'basicity', 'stability of', 'aromaticity',
      'huckel', 'electrophile', 'nucleophile', 'leaving group', 'steric', 'electronic effect',
      'pka', '+i', '-i', '+m', '-m', 'intermediate', 'reaction intermediate', 'stable',
      'least stable', 'most stable', 'acidic strength', 'basic strength', 'ortho', 'para',
      'meta', 'activating', 'deactivating',
    ],
  },
  {
    name: 'Isomerism',
    branch: 'Organic Chemistry',
    keywords: [
      'isomer', 'isomers', 'isomerism', 'stereoisomer', 'optical', 'geometrical', 'chirality',
      'chiral', 'enantiomer', 'diastereomer', 'meso', 'r/s', 'e/z', 'cis', 'trans', 'tautomerism',
      'structural isomer', 'position isomer', 'chain isomer', 'functional isomer', 'metamerism',
      'degree of unsaturation', 'number of isomers', 'stereocenter', 'asymmetric carbon',
      'optically active', 'racemic', 'configuration',
    ],
  },
  {
    name: 'Hydrocarbons',
    branch: 'Organic Chemistry',
    keywords: [
      'alkane', 'alkene', 'alkyne', 'benzene', 'aromatic hydrocarbon', 'markovnikov',
      'anti-markovnikov', 'ozonolysis', 'hydrogenation', 'halogenation', 'wurtz', 'kolbe',
      'friedel-crafts', 'electrophilic substitution', 'addition reaction', 'polymerization',
      'cracking', 'lindlar', 'baeyer', 'bromine water', 'hydrocarbon', 'propene', 'ethane',
      'ethene', 'ethyne', 'toluene', 'benzaldehyde', 'hcl', 'hbr', 'peroxide', 'alkene',
      'alkyne', 'benzene ring', 'substitution',
    ],
  },
  {
    name: 'Haloalkanes & Haloarenes',
    branch: 'Organic Chemistry',
    keywords: [
      'haloalkane', 'haloarene', 'alkyl halide', 'aryl halide', 'sn1', 'sn2',
      'nucleophilic substitution', 'grignard', 'williamson', 'finkelstein', 'swarts',
      'sandmeyer', 'chlorobenzene', 'chloroform', 'carbylamine', 'isocyanide', 'elimination',
      'saytzeff', 'racemization', 'walden', 'vic-dihalide', 'halide', 'chloride', 'bromide',
      'iodide', 'halogen', 'substitution reaction', 'e1', 'e2',
    ],
  },
  {
    name: 'Alcohols, Phenols & Ethers',
    branch: 'Organic Chemistry',
    keywords: [
      'alcohol', 'phenol', 'ether', 'hydroxyl', 'williamson synthesis', 'esterification',
      'lucas', 'victor meyer', 'dehydration of alcohol', 'oxidation of alcohol',
      'reimer tiemann', 'kolbe', 'salicylaldehyde', 'anisole', 'ethanol', 'methanol', 'glycerol',
      'acidity of phenol', 'zeisel', 'ether cleavage', 'phenolphthalein', 'boiling point of alcohol',
      'hydroxy', 'alkoxide', 'epoxide', 'glycol',
    ],
  },
  {
    name: 'Aldehydes & Ketones',
    branch: 'Organic Chemistry',
    keywords: [
      'aldehyde', 'ketone', 'carbonyl', 'aldol', 'cannizzaro', 'clemmensen', 'wolff kishner',
      'tollens', 'fehling', 'iodoform', 'schiff', 'nucleophilic addition', 'hemiacetal',
      'acetal', 'cyanohydrin', 'hydrazone', 'oxime', 'baeyer villiger', 'haloform',
      'formaldehyde', 'acetaldehyde', 'acetone', 'benzaldehyde', 'acetophenone', 'cho',
      'ketone', 'aldehyde', 'silver mirror', '2,4-dnp', 'reducing', 'oxidation',
    ],
  },
  {
    name: 'Carboxylic Acid Derivatives',
    branch: 'Organic Chemistry',
    keywords: [
      'carboxylic acid', 'carboxyl', 'ester', 'amide', 'acid chloride', 'anhydride',
      'acid anhydride', 'saponification', 'decarboxylation', 'hvz', 'hell-volhard-zelinsky',
      'rosenmund', 'acetic acid', 'formic acid', 'benzoic acid', 'acid strength',
      'pka of acid', 'acyl', 'ester hydrolysis', 'lactone', 'acid derivative', 'esterification',
      'cooh', 'acidic strength of', 'carboxylate', 'amide', 'nitrile', 'acidic hydrogen',
    ],
  },
  {
    name: 'Amines',
    branch: 'Organic Chemistry',
    keywords: [
      'amine', 'amino', 'aniline', 'diazonium', 'hofmann', 'gabriel', 'nitrile reduction',
      'basicity of amine', 'hinsberg', 'carbylamine', 'amide reduction', 'nitration of aniline',
      'coupling', 'sandmeyer', 'primary amine', 'secondary amine', 'tertiary amine',
      'quaternary', 'amine salt', 'hoffmann bromamide', 'nh2', 'amino group', 'diazotization',
      'azodye', 'basicity',
    ],
  },
  {
    name: 'Biomolecules',
    branch: 'Organic Chemistry',
    keywords: [
      'carbohydrate', 'glucose', 'fructose', 'sucrose', 'starch', 'cellulose', 'protein',
      'amino acid', 'peptide', 'enzyme', 'vitamin', 'nucleic acid', 'dna', 'rna', 'lipid',
      'fat', 'oil', 'glycosidic', 'anomeric', 'reducing sugar', 'zwitterion', 'isoelectric',
      'denaturation', 'hormone', 'biomolecule', 'sugar', 'polysaccharide', 'disaccharide',
      'alpha helix', 'nucleotide', 'nucleoside',
    ],
  },
  {
    name: 'Coordination Compounds',
    branch: 'Inorganic Chemistry',
    keywords: [
      'coordination', 'complex', 'ligand', 'coordination number', 'oxidation state of central',
      'iupac name of complex', 'isomerism in complex', 'crystal field', 'cfse', 'spectrochemical',
      'high spin', 'low spin', 'magnetic moment', 'werner', 'chelate', 'edta', 'ambidentate',
      'linkage isomer', 'geometrical isomer', 'optical isomer', 'tetrahedral', 'octahedral',
      'square planar', 'ean', 'stability constant', 'central metal', 'coordination sphere',
      'hybridisation of', 'd-d transition', 'colour of',
    ],
  },
  {
    name: 'd & f Block Elements',
    branch: 'Inorganic Chemistry',
    keywords: [
      'transition element', 'd block', 'f block', 'lanthanoid', 'actinoid', 'lanthanide contraction',
      'oxidation states of', 'kmno4', 'k2cr2o7', 'dichromate', 'permanganate', 'interstitial',
      'alloy', 'catalytic', 'colour of ion', 'magnetic moment', 'chromium', 'manganese', 'iron',
      'copper', 'zinc', 'silver', 'scandium', 'titanium', 'vanadium', 'cobalt', 'nickel',
      'lanthanide', 'actinide', 'transition metal', 'variable oxidation', 'complex formation',
    ],
  },
  {
    name: 'p Block Elements',
    branch: 'Inorganic Chemistry',
    keywords: [
      'p block', 'group 13', 'group 14', 'group 15', 'group 16', 'group 17', 'group 18',
      'boron', 'carbon', 'nitrogen', 'oxygen', 'halogen', 'noble gas', 'interhalogen', 'xenon',
      'allotropes', 'diborane', 'silicones', 'ammonia', 'nitric acid', 'phosphorus',
      'sulphuric acid', 'ozone', 'hcl', 'cl2', 'inert pair', 'catenation', 'bleaching powder',
      'oxoacid', 'silicon', 'sulphur', 'chlorine', 'fluorine', 'noble gases', 'xef', 'h2so4',
      'hno3', 'phosphine', 'hydride',
    ],
  },
  {
    name: 'Practical Chemistry',
    branch: 'Inorganic Chemistry',
    keywords: [
      'salt analysis', 'cation', 'anion', 'qualitative analysis', 'brown ring', 'nessler',
      'flame test', 'borax bead', 'chromyl chloride', 'group reagent', 'precipitate',
      'test for', 'observation', 'colour of', 'gas evolved', 'nahco3', 'salt is', 'identified as',
      'confirmatory test', 'ammonium', 'carbonate', 'sulphate', 'nitrate', 'halide test',
      'lime water', 'litmus', 'pungent', 'smell', 'white precipitate', 'coloured precipitate',
    ],
  },
  {
    name: 'Purification & Characterisation',
    branch: 'Organic Chemistry',
    keywords: [
      'purification', 'crystallisation', 'crystallization', 'sublimation', 'distillation',
      'fractional distillation', 'steam distillation', 'chromatography', 'rast method', 'kjeldahl',
      'dumas', 'carius', 'percentage of nitrogen', 'molecular mass', 'melting point',
      'boiling point', 'solvent extraction', 'azeotropic distillation', 'differential extraction',
      'acid-base extraction', 'impure', 'separated by', 'steam volatile', 'elemental analysis',
      'mass spectrometry', 'empirical formula',
    ],
  },
];

const mathematicsChapters: ChapterDef[] = [
  {
    name: 'Basics of Mathematics',
    keywords: [
      'logarithm', 'log', 'modulus', 'inequality', 'interval', 'greatest integer',
      'fractional part', 'absolute value', 'indices', 'surds', 'rational', 'irrational',
      'floor function', 'sign scheme', 'wavy curve', 'fundamental of mathematics',
      'number of solutions', 'least integer', 'exponential equation', 'base of the logarithm',
      'log2', 'log10', 'domain of the expression',
    ],
  },
  {
    name: 'Quadratic Equations',
    keywords: [
      'quadratic', 'roots', 'root', 'discriminant', 'sum of roots', 'product of roots',
      'nature of roots', 'real roots', 'common root', 'equal roots', 'leading coefficient',
      'alpha', 'beta', 'equation has', 'both roots', 'distinct real roots', 'ax2', 'ax^2',
      'quadratic equation', 'integral roots', 'rational roots', 'satisfying the equation',
    ],
  },
  {
    name: 'Sequences & Series',
    keywords: [
      'ap', 'gp', 'hp', 'arithmetic progression', 'geometric progression', 'harmonic',
      'common difference', 'common ratio', 'sum of n terms', 'infinite gp', 'arithmetic mean',
      'geometric mean', 'series', 'tn', 'sn', 'am gm', 'sum to infinity', 'telescoping',
      'sigma', 'sequence', 'progression', 'terms of the', 'first term', 'nth term',
      'sum of the first', 'consecutive terms',
    ],
  },
  {
    name: 'Trigonometry',
    keywords: [
      'sin', 'cos', 'tan', 'cot', 'sec', 'cosec', 'trigonometric', 'identity', 'general solution',
      'radian', 'degree', 'compound angle', 'multiple angle', 'sum to product', 'product to sum',
      'triangle', 'sine rule', 'cosine rule', 'tangent rule', 'heights and distances', 'elevation',
      'depression', 'period', 'trigonometry', 'angle', 'sin2', 'cos2', 'tan2', 'cot2',
      'sec2', 'cosec2', 'sin a', 'cos a', 'tan a', 'abc is a triangle', 'sides of a triangle',
    ],
  },
  {
    name: 'Permutation & Combination',
    keywords: [
      'permutation', 'combination', 'arrangement', 'selection', 'ncr', 'npr', 'factorial',
      'circular permutation', 'number of ways', 'committee', 'letters', 'digits', 'distinct',
      'identical', 'distribution', 'gap method', 'derangement', 'words', 'arranged', 'selected',
      'choose', 'handshake', 'number of numbers', 'formed using', 'repetition',
    ],
  },
  {
    name: 'Binomial Theorem',
    keywords: [
      'binomial', 'expansion', 'general term', 'middle term', 'coefficient of', 'numerically greatest',
      'binomial coefficient', 'sum of coefficients', 'remainder', 'divisibility',
      'term independent', 'rth term', 'pascal', 'binomial theorem', 'expansion of',
      'coefficient', 'power of x', 'greatest term', 'divisible by',
    ],
  },
  {
    name: 'Straight Lines',
    keywords: [
      'straight line', 'slope', 'intercept', 'line passing through', 'perpendicular', 'parallel',
      'distance from the line', 'angle between the lines', 'centroid', 'orthocentre',
      'circumcentre', 'incenter', 'family of lines', 'locus', 'equation of the line',
      'area of the triangle', 'collinear', 'foot of perpendicular', 'image of the point',
      'line x', 'line y', 'lines are', 'vertices', 'altitude', 'median', 'bisector',
    ],
  },
  {
    name: 'Circles',
    keywords: [
      'circle', 'centre', 'center', 'radius', 'chord', 'tangent', 'normal', 'director circle',
      'radical axis', 'family of circles', 'orthogonally', 'point of contact', 'length of tangent',
      'power of the point', 'common chord', 'concentric', 'diameter', 'chord of contact',
      'pole', 'polar', 'circle passing through', 'equation of the circle', 'touches the circle',
      'two circles',
    ],
  },
  {
    name: 'Parabola',
    keywords: [
      'parabola', 'focus', 'directrix', 'latus rectum', 'vertex', 'axis', 'tangent to the parabola',
      'normal to the parabola', 'parametric', 'focal chord', 'y2 = 4ax', 'y^2 = 4ax',
      'parabola y', 'parabola x', 'point on the parabola', 'chord of contact', 'double ordinate',
    ],
  },
  {
    name: 'Ellipse',
    keywords: [
      'ellipse', 'eccentricity', 'major axis', 'minor axis', 'foci', 'latus rectum',
      'auxiliary circle', 'director circle', 'tangent to the ellipse', 'normal to the ellipse',
      'parametric form', 'ellipse x', 'ellipse with', 'semi-major', 'semi-minor',
      'x2/a2', 'x^2/a^2',
    ],
  },
  {
    name: 'Hyperbola',
    keywords: [
      'hyperbola', 'asymptote', 'transverse axis', 'conjugate axis', 'eccentricity of the hyperbola',
      'rectangular hyperbola', 'foci of the hyperbola', 'latus rectum', 'tangent to the hyperbola',
      'director circle', 'xy = c2', 'xy = c^2', 'hyperbola x', 'conjugate hyperbola',
      'semi-transverse',
    ],
  },
  {
    name: 'Matrices',
    keywords: [
      'matrix', 'matrices', 'transpose', 'symmetric', 'skew symmetric', 'inverse of the matrix',
      'rank', 'trace', 'adjoint', 'orthogonal matrix', 'idempotent', 'nilpotent', 'order of the matrix',
      'element aij', 'singular matrix', 'elementary operation', 'a is a matrix', 'square matrix',
      'a2', 'a^2', 'ab', 'ba', 'matrix a', 'matrix b',
    ],
  },
  {
    name: 'Determinants',
    keywords: [
      'determinant', 'det', 'minor', 'cofactor', 'cramer', 'system of equations', 'consistency',
      'unique solution', 'infinite solutions', 'no solution', 'area of the triangle',
      'properties of determinants', 'adjoint', 'inverse using', 'vandermonde', 'skew symmetric',
      'determinant of', 'value of the determinant', 'system has', 'homogeneous system',
    ],
  },
  {
    name: 'Sets & Relations',
    keywords: [
      'set', 'sets', 'subset', 'union', 'intersection', 'complement', 'venn', 'power set',
      'cartesian product', 'relation', 'reflexive', 'symmetric', 'transitive', 'equivalence',
      'number of relations', 'roster', 'set builder', 'cardinality', 'symmetric difference',
      'universal set', 'elements', 'subsets', 'a × b', 'relation r', 'equivalence relation',
      'number of elements',
    ],
  },
  {
    name: 'Functions',
    keywords: [
      'function', 'domain', 'range', 'one-one', 'onto', 'bijection', 'injective', 'surjective',
      'composite function', 'inverse function', 'even', 'odd', 'periodic', 'greatest integer function',
      'modulus function', 'logarithmic function', 'graph of the function', 'number of functions',
      'functional equation', 'mapping', 'f(x)', 'f is', 'f: r', 'codomain', 'one one', 'into',
    ],
  },
  {
    name: 'Inverse Trigonometry',
    keywords: [
      'inverse trigonometric', 'sin-1', 'cos-1', 'tan-1', 'arcsin', 'arccos', 'arctan',
      'principal value', 'domain of inverse', 'range of inverse', 'cot-1', 'sec-1', 'cosec-1',
      'itf', 'sin inverse', 'cos inverse', 'tan inverse', 'tan−1', 'sin−1', 'cos−1',
    ],
  },
  {
    name: 'Limits',
    keywords: [
      'limit', 'lim', 'tends to', "l'hospital", "l'hopital", 'indeterminate', 'left hand limit',
      'right hand limit', 'standard limit', 'squeeze', 'infinity', '0/0', '1^infinity',
      'sandwitch', 'evaluate the limit', 'limit x', 'limit of', 'exists', 'approaches',
    ],
  },
  {
    name: 'Continuity & Differentiability',
    keywords: [
      'continuity', 'continuous', 'differentiable', 'differentiability', 'discontinuity',
      'derivative', 'differentiation', 'dy/dx', 'chain rule', 'implicit', 'logarithmic differentiation',
      'rolle', 'lagrange', 'mean value theorem', 'lmvt', 'differentiability at', 'piecewise',
      'is continuous', 'is differentiable', 'number of points of discontinuity', 'f is continuous',
      'derivative of', 'differentiate',
    ],
  },
  {
    name: 'Application of Derivatives',
    keywords: [
      'tangent', 'normal', 'increasing', 'decreasing', 'monotonic', 'maxima', 'minima',
      'maximum value', 'minimum value', 'local maximum', 'critical point', 'rate of change',
      'approximation', 'inflection', 'stationary point', 'optimization', 'shortest distance',
      'slope of the tangent', 'orthogonal trajectory', 'greatest value', 'least value',
      'maximum area', 'minimum distance', 'strictly increasing', 'strictly decreasing',
    ],
  },
  {
    name: 'Indefinite Integration',
    keywords: [
      'integral', 'integrate', 'integration', 'antiderivative', 'substitution', 'by parts',
      'partial fraction', 'indefinite', 'integral of', 'dx', 'primitive', 'standard integrals',
      'trigonometric integral', 'rational function', 'e^x', 'evaluate the integral',
      'integral is', 'find the integral', '∫',
    ],
  },
  {
    name: 'Definite Integration',
    keywords: [
      'definite integral', 'limit of sum', 'properties of definite integral', 'integral from',
      'integral 0 to', 'integral 0 to pi', "king's property", 'periodic', 'even odd integral',
      'leibniz', 'definite integration', 'evaluate the integral', 'value of the integral',
      'integral of', 'dx from', 'integral 1 to', 'integral -', '∫0', '∫1',
    ],
  },
  {
    name: 'Area Under Curves',
    keywords: [
      'area bounded', 'area under', 'area enclosed', 'area of the region', 'curve and the line',
      'area between', 'parabola and the line', 'y = x2', 'y = x^2', 'region bounded by',
      'area in the first quadrant', 'curves intersect', 'area of the region bounded',
      'bounded by the curve', 'enclosed by', 'area of the region enclosed',
    ],
  },
  {
    name: 'Differential Equation',
    keywords: [
      'differential equation', 'dy/dx', 'order', 'degree', 'solution of the differential',
      'integrating factor', 'linear differential', 'homogeneous', 'variable separable',
      'exact differential', 'family of curves', 'initial condition', 'y(0)', 'orthogonal trajectory',
      'satisfying', 'differential equations', 'general solution', 'particular solution',
      'dx/dt', 'curve passes through',
    ],
  },
  {
    name: 'Three Dimensional Geometry',
    keywords: [
      'three dimensional', '3d', 'plane', 'line in space', 'direction cosine', 'direction ratio',
      'shortest distance', 'skew lines', 'coplanar', 'angle between the line and the plane',
      'foot of perpendicular', 'image of the point in the plane', 'equation of the plane',
      'intercept form', 'tetrahedron', 'volume', 'dc', 'dr', 'plane passing through',
      'distance of the point from the plane', 'normal to the plane', 'x+y+z', 'lambda',
    ],
  },
  {
    name: 'Vector Algebra',
    keywords: [
      'vector', 'vectors', 'scalar triple product', 'vector triple product', 'dot product',
      'cross product', 'unit vector', 'position vector', 'coplanar vectors',
      'area of the triangle', 'projection', 'magnitude of the vector', 'direction cosine',
      'i+j+k', 'a.b', 'a×b', 'linearly dependent', 'parallelepiped', 'a→', 'b→',
      'perpendicular to', 'angle between the vectors', 'vector of magnitude',
    ],
  },
  {
    name: 'Complex Numbers',
    keywords: [
      'complex', 'iota', 'i2', 'i^2', 'modulus', 'argument', 'conjugate', 'argand',
      'cube root of unity', 'omega', 'de moivre', 'polar form', 'euler', 'locus of the complex',
      'amplitude', 'real part', 'imaginary part', 'rotation', 'nth root', 'complex number',
      'z =', 'z is', '|z|', 'arg(z)', 'imaginary', 'real axis', 'imaginary axis',
    ],
  },
  {
    name: 'Probability',
    keywords: [
      'probability', 'event', 'sample space', 'independent', 'mutually exclusive', 'conditional',
      'bayes', 'binomial distribution', 'random variable', 'mean of the distribution', 'variance',
      'dice', 'coin', 'cards', 'urn', 'balls', 'at least', 'exactly', 'odds', 'p(a|b)',
      'drawn at random', 'probability that', 'thrown', 'selected at random', 'defective',
    ],
  },
  {
    name: 'Statistics',
    keywords: [
      'mean', 'median', 'mode', 'variance', 'standard deviation', 'mean deviation', 'range',
      'frequency distribution', 'grouped data', 'quartile', 'percentile', 'coefficient of variation',
      'mean of the observations', 'variance of', 'standard deviation of', 'median of',
      'observations', 'frequency', 'arithmetic mean', 'mode of', 'mean deviation about',
    ],
  },
];

export const SUBJECTS: SubjectDef[] = [
  {
    key: 'physics',
    name: 'Physics',
    pdf: 'physics-qrps.pdf',
    sets: [
      ['Mathematics in Physics', 'Units & Dimensions', 'Motion in One Dimension', 'Motion in Two Dimensions'],
      ['Laws of Motion', 'Work, Power & Energy'],
      ['Center of Mass & Collision', 'Rotational Motion'],
      ['Atomic Physics', 'Nuclear Physics', 'Dual Nature of Matter'],
      ['Kinetic Theory of Gases', 'Thermal Properties of Matter', 'Thermodynamics'],
      ['Mechanical Properties of Solids', 'Mechanical Properties of Fluids', 'Oscillations'],
      ['Electrostatics', 'Gravitation'],
      ['Capacitance', 'Current Electricity'],
      ['Magnetic Effects of Current', 'Magnetic Properties of Matter'],
      ['Electromagnetic Induction', 'Alternating Current'],
      ['Wave Optics', 'Ray Optics'],
      ['Semiconductors', 'Waves & Sound', 'Electromagnetic Waves'],
    ],
    chapters: physicsChapters,
    page: { top: 788, bottom: 52, x0: 30, x1: 566 },
  },
  {
    key: 'chemistry',
    name: 'Chemistry',
    pdf: 'chemistry-qrps.pdf',
    sets: [
      ['Some Basic Concepts of Chemistry', 'Structure of Atom'],
      ['Solutions', 'Electrochemistry', 'Chemical Kinetics'],
      ['Chemical Equilibrium', 'Ionic Equilibrium'],
      ['Redox Reactions', 'Thermodynamics'],
      ['Classification of Elements & Periodicity', 'Chemical Bonding & Molecular Structure'],
      ['IUPAC Nomenclature', 'General Organic Chemistry', 'Isomerism'],
      ['Hydrocarbons', 'Haloalkanes & Haloarenes'],
      ['Alcohols, Phenols & Ethers', 'Aldehydes & Ketones'],
      ['Carboxylic Acid Derivatives', 'Aldehydes & Ketones', 'Amines'],
      ['Biomolecules', 'Coordination Compounds'],
      ['d & f Block Elements', 'p Block Elements', 'Practical Chemistry'],
      ['Purification & Characterisation'],
    ],
    chapters: chemistryChapters,
    page: { top: 788, bottom: 52, x0: 30, x1: 566 },
  },
  {
    key: 'mathematics',
    name: 'Mathematics',
    pdf: 'mathematics-qrps.pdf',
    sets: [
      ['Basics of Mathematics', 'Quadratic Equations', 'Sequences & Series'],
      ['Trigonometry'],
      ['Permutation & Combination', 'Binomial Theorem'],
      ['Straight Lines', 'Circles'],
      ['Parabola', 'Ellipse', 'Hyperbola'],
      ['Matrices', 'Determinants'],
      ['Sets & Relations', 'Functions', 'Inverse Trigonometry'],
      ['Limits', 'Continuity & Differentiability', 'Application of Derivatives'],
      ['Indefinite Integration', 'Definite Integration'],
      ['Area Under Curves', 'Differential Equation'],
      ['Three Dimensional Geometry', 'Vector Algebra'],
      ['Complex Numbers', 'Probability', 'Statistics'],
    ],
    chapters: mathematicsChapters,
    page: { top: 744, bottom: 44, x0: 24, x1: 590 },
  },
];

export function chapterByName(subject: SubjectKey, name: string): ChapterDef {
  const def = SUBJECTS.find((s) => s.key === subject);
  const ch = def?.chapters.find((c) => c.name === name);
  if (!ch) throw new Error(`Unknown chapter ${subject}/${name}`);
  return ch;
}

/**
 * NCERT ICON REGISTRY
 * Covers: Class 6–10 | Mathematics, Science, Social Science (History, Geography, Civics, Economics), English
 *
 * Architecture:
 *  1. ICON_DEFINITIONS   — all icon components keyed by string
 *  2. ICON_REGISTRY      — picker UI lists, grouped by subject
 *  3. DEFAULT — per-chapter & per-topic fallback key
 *  4. Helper functions   — getChapterIconKey, getTopicIconKey, getIconComponent, suggestIconKey
 *
 * NOTE: All icon components are from lucide-react.
 * If you see a TS import error, verify the icon name in your installed lucide-react version.
 */

import {
  // ── Numbers & Operations ────────────────────────────────
  Hash,
  Divide,
  Plus,
  Minus,
  Equal,
  Percent,
  Infinity,
  Sigma,
  Variable,
  Pi,
  Binary,
  // ── Math Tools & Shapes ────────────────────────────────
  Calculator,
  Ruler,
  Compass,
  Triangle,
  Square,
  Circle,
  Box,
  Grid,
  LayoutGrid,
  // ── Charts & Data ──────────────────────────────────────
  BarChart,
  BarChart2,
  LineChart,
  PieChart,
  TrendingUp,
  TrendingDown,
  Shuffle,
  Database,
  ListOrdered,
  // ── Math Misc ──────────────────────────────────────────
  Scissors,
  Activity,
  ArrowRightLeft,
  RefreshCw,
  AlignLeft,
  Cpu,
  // ── Science – Chemistry / Physics ──────────────────────
  Atom,
  Microscope,
  FlaskConical,
  Beaker,
  TestTube,
  Thermometer,
  Zap,
  Battery,
  Magnet,
  Volume2,
  Gauge,
  MoveRight,
  ArrowRight,
  ArrowDown,
  // ── Science – Biology / Nature ─────────────────────────
  Leaf,
  Sprout,
  Flower2,
  TreePine,
  Trees,
  Wheat,
  PawPrint,
  Fish,
  Bird,
  GitBranch,
  Dna,
  Syringe,
  // ── Science – Earth / Environment ──────────────────────
  Flame,
  Wind,
  Droplets,
  Waves,
  Globe,
  Mountain,
  Layers,
  Cloud,
  CloudRain,
  CloudSun,
  CloudLightning,
  Sun,
  Moon,
  Recycle,
  Telescope,
  Orbit,
  Eclipse,
  Satellite,
  // ── Science – Body ─────────────────────────────────────
  Eye,
  Brain,
  Heart,
  Stethoscope,
  Utensils,
  // ── Social Science – Government & Law ──────────────────
  Clock,
  Crown,
  Landmark,
  Building,
  Building2,
  Shield,
  Scale,
  Gavel,
  Vote,
  Flag,
  Swords,
  AlertTriangle,
  AlertCircle,
  Fingerprint,
  Handshake,
  // ── Social Science – Society & Economy ─────────────────
  Users,
  User,
  Store,
  ShoppingCart,
  Shirt,
  Factory,
  Truck,
  Package,
  Gem,
  Banknote,
  Coins,
  Wallet,
  Briefcase,
  // ── Social Science – Geography ─────────────────────────
  Map,
  MapPin,
  Navigation,
  // ── Social Science – Culture ───────────────────────────
  ScrollText,
  Scroll,
  Newspaper,
  Radio,
  Megaphone,
  Palette,
  Church,
  Hourglass,
  // ── English & General ───────────────────────────────────
  BookOpen,
  BookOpenText,
  Book,
  TableOfContents,
  FileText,
  PenLine,
  Mail,
  MessageSquare,
  Mic,
  Music,
  Gift,
  Home,
  Star,
  Plane,
  Bus,
  Car,
  Bike,
  GraduationCap,
  Smile,
  Search,
  HelpCircle,
  Lock,
  Hand,
  Network,
  Hammer,
  Languages,
  Type,
  Quote,
  Library,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// TYPE DEFINITIONS
// ─────────────────────────────────────────────────────────────────────────────

export type IconEntry = {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

export type SubjectType =
  | "mathematics"
  | "science"
  | "history"
  | "geography"
  | "civics"
  | "economics"
  | "english"
  | "default";

// ─────────────────────────────────────────────────────────────────────────────
// ICON DEFINITIONS
// ─────────────────────────────────────────────────────────────────────────────

export const ICON_DEFINITIONS: Record<string, React.ComponentType<{ className?: string }>> = {
  hash: Hash,
  divide: Divide,
  plus: Plus,
  minus: Minus,
  equal: Equal,
  percent: Percent,
  infinity: Infinity,
  sigma: Sigma,
  variable: Variable,
  pi: Pi,
  binary: Binary,
  calculator: Calculator,
  ruler: Ruler,
  compass: Compass,
  triangle: Triangle,
  square: Square,
  circle: Circle,
  box: Box,
  grid: Grid,
  "layout-grid": LayoutGrid,
  "bar-chart": BarChart,
  "bar-chart-2": BarChart2,
  "line-chart": LineChart,
  "pie-chart": PieChart,
  "trending-up": TrendingUp,
  "trending-down": TrendingDown,
  shuffle: Shuffle,
  database: Database,
  "list-ordered": ListOrdered,
  scissors: Scissors,
  activity: Activity,
  "arrow-right-left": ArrowRightLeft,
  "refresh-cw": RefreshCw,
  "align-left": AlignLeft,
  cpu: Cpu,
  atom: Atom,
  microscope: Microscope,
  flask: FlaskConical,
  beaker: Beaker,
  "test-tube": TestTube,
  thermometer: Thermometer,
  zap: Zap,
  battery: Battery,
  magnet: Magnet,
  "volume-2": Volume2,
  gauge: Gauge,
  "move-right": MoveRight,
  "arrow-right": ArrowRight,
  "arrow-down": ArrowDown,
  leaf: Leaf,
  sprout: Sprout,
  flower: Flower2,
  "tree-pine": TreePine,
  trees: Trees,
  wheat: Wheat,
  "paw-print": PawPrint,
  fish: Fish,
  bird: Bird,
  "git-branch": GitBranch,
  dna: Dna,
  syringe: Syringe,
  flame: Flame,
  wind: Wind,
  droplets: Droplets,
  waves: Waves,
  globe: Globe,
  mountain: Mountain,
  layers: Layers,
  cloud: Cloud,
  "cloud-rain": CloudRain,
  "cloud-sun": CloudSun,
  "cloud-lightning": CloudLightning,
  sun: Sun,
  moon: Moon,
  recycle: Recycle,
  telescope: Telescope,
  orbit: Orbit,
  eclipse: Eclipse,
  satellite: Satellite,
  eye: Eye,
  brain: Brain,
  heart: Heart,
  stethoscope: Stethoscope,
  utensils: Utensils,
  clock: Clock,
  crown: Crown,
  landmark: Landmark,
  building: Building,
  "building-2": Building2,
  shield: Shield,
  scale: Scale,
  gavel: Gavel,
  vote: Vote,
  flag: Flag,
  swords: Swords,
  "alert-triangle": AlertTriangle,
  "alert-circle": AlertCircle,
  fingerprint: Fingerprint,
  handshake: Handshake,
  users: Users,
  user: User,
  store: Store,
  "shopping-cart": ShoppingCart,
  shirt: Shirt,
  factory: Factory,
  truck: Truck,
  package: Package,
  gem: Gem,
  banknote: Banknote,
  coins: Coins,
  wallet: Wallet,
  briefcase: Briefcase,
  map: Map,
  "map-pin": MapPin,
  navigation: Navigation,
  "scroll-text": ScrollText,
  scroll: Scroll,
  newspaper: Newspaper,
  radio: Radio,
  megaphone: Megaphone,
  palette: Palette,
  church: Church,
  hourglass: Hourglass,
  "book-open": BookOpen,
  "book-open-text": BookOpenText,
  book: Book,
  "table-of-contents": TableOfContents,
  "file-text": FileText,
  "pen-line": PenLine,
  mail: Mail,
  "message-square": MessageSquare,
  mic: Mic,
  music: Music,
  gift: Gift,
  home: Home,
  star: Star,
  plane: Plane,
  bus: Bus,
  car: Car,
  bike: Bike,
  "graduation-cap": GraduationCap,
  smile: Smile,
  search: Search,
  "help-circle": HelpCircle,
  lock: Lock,
  hand: Hand,
  network: Network,
  hammer: Hammer,
  languages: Languages,
  type: Type,
  quote: Quote,
  library: Library,
};

// ─────────────────────────────────────────────────────────────────────────────
// ICON REGISTRY (Picker Lists)
// ─────────────────────────────────────────────────────────────────────────────

export const ICON_REGISTRY: Record<SubjectType, IconEntry[]> = {
  mathematics: [
    { key: "sigma", label: "Summation", icon: Sigma },
    { key: "variable", label: "Variable", icon: Variable },
    { key: "pi", label: "Pi", icon: Pi },
    { key: "binary", label: "Binary", icon: Binary },
    { key: "cpu", label: "Processing", icon: Cpu },
    { key: "hash", label: "Integers", icon: Hash },
    { key: "divide", label: "Division", icon: Divide },
    { key: "equal", label: "Equations", icon: Equal },
    { key: "percent", label: "Percentage", icon: Percent },
    { key: "infinity", label: "Infinity", icon: Infinity },
    { key: "calculator", label: "Calculator", icon: Calculator },
    { key: "ruler", label: "Measurement", icon: Ruler },
    { key: "compass", label: "Compass", icon: Compass },
    { key: "triangle", label: "Triangle", icon: Triangle },
    { key: "square", label: "Square", icon: Square },
    { key: "circle", label: "Circle", icon: Circle },
    { key: "box", label: "3D Shape", icon: Box },
    { key: "grid", label: "Grid", icon: Grid },
    { key: "layout-grid", label: "Quadrilateral", icon: LayoutGrid },
    { key: "line-chart", label: "Graph", icon: LineChart },
    { key: "bar-chart", label: "Bar Chart", icon: BarChart },
    { key: "bar-chart-2", label: "Histogram", icon: BarChart2 },
    { key: "pie-chart", label: "Pie Chart", icon: PieChart },
    { key: "trending-up", label: "Progression", icon: TrendingUp },
    { key: "trending-down", label: "Decrease", icon: TrendingDown },
    { key: "shuffle", label: "Probability", icon: Shuffle },
    { key: "scissors", label: "Factorisation", icon: Scissors },
    { key: "activity", label: "Trigonometry", icon: Activity },
    { key: "arrow-right-left", label: "Proportion", icon: ArrowRightLeft },
    { key: "refresh-cw", label: "Symmetry", icon: RefreshCw },
    { key: "zap", label: "Exponents", icon: Zap },
    { key: "database", label: "Data", icon: Database },
    { key: "list-ordered", label: "Sequence", icon: ListOrdered },
    { key: "plus", label: "Addition", icon: Plus },
    { key: "map-pin", label: "Coordinate", icon: MapPin },
    { key: "banknote", label: "Interest", icon: Banknote },
  ],
  science: [
    { key: "dna", label: "Genetics", icon: Dna },
    { key: "beaker", label: "Lab Work", icon: Beaker },
    { key: "telescope", label: "Astronomy", icon: Telescope },
    { key: "orbit", label: "Satellite", icon: Orbit },
    { key: "syringe", label: "Medicine", icon: Syringe },
    { key: "atom", label: "Atom", icon: Atom },
    { key: "microscope", label: "Microscope", icon: Microscope },
    { key: "flask", label: "Chemistry", icon: FlaskConical },
    { key: "test-tube", label: "Test Tube", icon: TestTube },
    { key: "thermometer", label: "Temperature", icon: Thermometer },
    { key: "leaf", label: "Plants", icon: Leaf },
    { key: "sprout", label: "Growth", icon: Sprout },
    { key: "flower", label: "Reproduction", icon: Flower2 },
    { key: "tree-pine", label: "Forest", icon: TreePine },
    { key: "trees", label: "Wildlife", icon: Trees },
    { key: "wheat", label: "Agriculture", icon: Wheat },
    { key: "flame", label: "Combustion", icon: Flame },
    { key: "wind", label: "Respiration", icon: Wind },
    { key: "droplets", label: "Water", icon: Droplets },
    { key: "waves", label: "Waves", icon: Waves },
    { key: "globe", label: "Environment", icon: Globe },
    { key: "mountain", label: "Earth", icon: Mountain },
    { key: "layers", label: "Layers", icon: Layers },
    { key: "zap", label: "Electricity", icon: Zap },
    { key: "battery", label: "Energy", icon: Battery },
    { key: "sun", label: "Light", icon: Sun },
    { key: "cloud-lightning", label: "Natural Event", icon: CloudLightning },
    { key: "volume-2", label: "Sound", icon: Volume2 },
    { key: "magnet", label: "Magnetism", icon: Magnet },
    { key: "eye", label: "Optics", icon: Eye },
    { key: "brain", label: "Nervous System", icon: Brain },
    { key: "heart", label: "Circulatory", icon: Heart },
    { key: "stethoscope", label: "Health", icon: Stethoscope },
    { key: "utensils", label: "Nutrition", icon: Utensils },
    { key: "git-branch", label: "Evolution", icon: GitBranch },
    { key: "move-right", label: "Motion", icon: MoveRight },
    { key: "gauge", label: "Force", icon: Gauge },
    { key: "arrow-down", label: "Gravity", icon: ArrowDown },
    { key: "recycle", label: "Conservation", icon: Recycle },
    { key: "grid", label: "Periodic Table", icon: Grid },
    { key: "paw-print", label: "Animal", icon: PawPrint },
    { key: "fish", label: "Aquatic", icon: Fish },
    { key: "user", label: "Adolescence", icon: User },
    { key: "hammer", label: "Metals", icon: Hammer },
    { key: "shirt", label: "Fibres", icon: Shirt },
    { key: "refresh-cw", label: "Life Cycle", icon: RefreshCw },
    { key: "cloud", label: "Climate", icon: Cloud },
    { key: "gem", label: "Crystals", icon: Gem },
  ],
  history: [
    { key: "hourglass", label: "Past", icon: Hourglass },
    { key: "scroll", label: "Ancient Text", icon: Scroll },
    { key: "clock", label: "Timeline", icon: Clock },
    { key: "crown", label: "Kingdom", icon: Crown },
    { key: "landmark", label: "Empire", icon: Landmark },
    { key: "building", label: "Civilisation", icon: Building },
    { key: "building-2", label: "City", icon: Building2 },
    { key: "shield", label: "Defence", icon: Shield },
    { key: "swords", label: "War", icon: Swords },
    { key: "flag", label: "Nation", icon: Flag },
    { key: "map", label: "Territory", icon: Map },
    { key: "store", label: "Trade", icon: Store },
    { key: "factory", label: "Industry", icon: Factory },
    { key: "book-open", label: "Education", icon: BookOpen },
    { key: "scroll-text", label: "Document", icon: ScrollText },
    { key: "newspaper", label: "Press", icon: Newspaper },
    { key: "palette", label: "Arts", icon: Palette },
    { key: "users", label: "Society", icon: Users },
    { key: "navigation", label: "Exploration", icon: Navigation },
    { key: "church", label: "Religion", icon: Church },
    { key: "wheat", label: "Agriculture", icon: Wheat },
    { key: "tree-pine", label: "Forest", icon: TreePine },
    { key: "alert-triangle", label: "Uprising", icon: AlertTriangle },
    { key: "globe", label: "Global", icon: Globe },
  ],
  geography: [
    { key: "cloud-rain", label: "Precipitation", icon: CloudRain },
    { key: "cloud-sun", label: "Climate", icon: CloudSun },
    { key: "eclipse", label: "Space Event", icon: Eclipse },
    { key: "satellite", label: "Satellite", icon: Satellite },
    { key: "globe", label: "World", icon: Globe },
    { key: "map", label: "Map", icon: Map },
    { key: "map-pin", label: "Location", icon: MapPin },
    { key: "navigation", label: "Navigation", icon: Navigation },
    { key: "mountain", label: "Landform", icon: Mountain },
    { key: "layers", label: "Earth Layers", icon: Layers },
    { key: "waves", label: "Rivers", icon: Waves },
    { key: "cloud", label: "Cloud", icon: Cloud },
    { key: "wind", label: "Atmosphere", icon: Wind },
    { key: "droplets", label: "Water", icon: Droplets },
    { key: "leaf", label: "Vegetation", icon: Leaf },
    { key: "tree-pine", label: "Forest", icon: TreePine },
    { key: "wheat", label: "Agriculture", icon: Wheat },
    { key: "gem", label: "Minerals", icon: Gem },
    { key: "factory", label: "Industries", icon: Factory },
    { key: "truck", label: "Transport", icon: Truck },
    { key: "users", label: "Population", icon: Users },
    { key: "package", label: "Resources", icon: Package },
    { key: "sun", label: "Climate", icon: Sun },
    { key: "paw-print", label: "Wildlife", icon: PawPrint },
    { key: "recycle", label: "Conservation", icon: Recycle },
  ],
  civics: [
    { key: "fingerprint", label: "Identity", icon: Fingerprint },
    { key: "handshake", label: "Diplomacy", icon: Handshake },
    { key: "scale", label: "Justice", icon: Scale },
    { key: "landmark", label: "Government", icon: Landmark },
    { key: "building", label: "Parliament", icon: Building },
    { key: "shield", label: "Rights", icon: Shield },
    { key: "scroll-text", label: "Constitution", icon: ScrollText },
    { key: "gavel", label: "Law", icon: Gavel },
    { key: "vote", label: "Democracy", icon: Vote },
    { key: "flag", label: "Nation", icon: Flag },
    { key: "users", label: "Society", icon: Users },
    { key: "user", label: "Citizen", icon: User },
    { key: "megaphone", label: "Media", icon: Megaphone },
    { key: "radio", label: "Broadcasting", icon: Radio },
    { key: "shopping-cart", label: "Market", icon: ShoppingCart },
    { key: "shirt", label: "Consumer", icon: Shirt },
    { key: "star", label: "Equality", icon: Star },
    { key: "alert-circle", label: "Marginalisation", icon: AlertCircle },
    { key: "newspaper", label: "Media", icon: Newspaper },
    { key: "network", label: "Institutions", icon: Network },
  ],
  economics: [
    { key: "coins", label: "Currency", icon: Coins },
    { key: "wallet", label: "Finance", icon: Wallet },
    { key: "briefcase", label: "Employment", icon: Briefcase },
    { key: "banknote", label: "Money", icon: Banknote },
    { key: "trending-up", label: "Development", icon: TrendingUp },
    { key: "building-2", label: "Sectors", icon: Building2 },
    { key: "globe", label: "Globalisation", icon: Globe },
    { key: "shopping-cart", label: "Consumer", icon: ShoppingCart },
    { key: "wheat", label: "Agriculture", icon: Wheat },
    { key: "users", label: "Human Resource", icon: Users },
    { key: "alert-circle", label: "Poverty", icon: AlertCircle },
    { key: "factory", label: "Industry", icon: Factory },
    { key: "truck", label: "Trade", icon: Truck },
    { key: "package", label: "Goods", icon: Package },
    { key: "star", label: "Rights", icon: Star },
    { key: "bar-chart", label: "Statistics", icon: BarChart },
    { key: "store", label: "Market", icon: Store },
  ],
  english: [
    { key: "languages", label: "Translation", icon: Languages },
    { key: "type", label: "Typography", icon: Type },
    { key: "quote", label: "Citation", icon: Quote },
    { key: "library", label: "Library", icon: Library },
    { key: "book-open", label: "Story", icon: BookOpen },
    { key: "file-text", label: "Prose", icon: FileText },
    { key: "scroll-text", label: "Literature", icon: ScrollText },
    { key: "pen-line", label: "Writing", icon: PenLine },
    { key: "mic", label: "Speech", icon: Mic },
    { key: "mail", label: "Letter", icon: Mail },
    { key: "message-square", label: "Dialogue", icon: MessageSquare },
    { key: "music", label: "Poetry", icon: Music },
    { key: "clock", label: "Tenses", icon: Clock },
    { key: "arrow-right-left", label: "Voice", icon: ArrowRightLeft },
    { key: "heart", label: "Emotion", icon: Heart },
    { key: "mountain", label: "Adventure", icon: Mountain },
    { key: "paw-print", label: "Animals", icon: PawPrint },
    { key: "gift", label: "Story", icon: Gift },
    { key: "star", label: "Classic", icon: Star },
    { key: "search", label: "Mystery", icon: Search },
    { key: "flame", label: "Drama", icon: Flame },
    { key: "graduation-cap", label: "Education", icon: GraduationCap },
    { key: "flag", label: "Nationalism", icon: Flag },
    { key: "brain", label: "Intelligence", icon: Brain },
    { key: "smile", label: "Humour", icon: Smile },
    { key: "fish", label: "Nature", icon: Fish },
    { key: "plane", label: "Journey", icon: Plane },
    { key: "home", label: "Home", icon: Home },
    { key: "moon", label: "Night", icon: Moon },
    { key: "gem", label: "Treasure", icon: Gem },
    { key: "crown", label: "Royalty", icon: Crown },
    { key: "swords", label: "Conflict", icon: Swords },
    { key: "lock", label: "Suspense", icon: Lock },
    { key: "bus", label: "Journey", icon: Bus },
    { key: "waves", label: "Disaster", icon: Waves },
    { key: "cloud-lightning", label: "Storm", icon: CloudLightning },
    { key: "map-pin", label: "Place", icon: MapPin },
    { key: "eye", label: "Observation", icon: Eye },
    { key: "flask", label: "Science", icon: FlaskConical },
    { key: "bird", label: "Bird", icon: Bird },
    { key: "bike", label: "Activity", icon: Bike },
    { key: "hand", label: "Gesture", icon: Hand },
    { key: "user", label: "Character", icon: User },
    { key: "help-circle", label: "Question", icon: HelpCircle },
    { key: "stethoscope", label: "Medical", icon: Stethoscope },
    { key: "car", label: "Vehicle", icon: Car },
    { key: "package", label: "Adventure", icon: Package },
    { key: "sun", label: "Desert", icon: Sun },
    { key: "tree-pine", label: "Nature", icon: TreePine },
    { key: "list-ordered", label: "Sequence", icon: ListOrdered },
    { key: "align-left", label: "Structure", icon: AlignLeft },
  ],
  default: [
    { key: "book-open", label: "Default", icon: BookOpen },
    { key: "star", label: "Featured", icon: Star },
    { key: "file-text", label: "Text", icon: FileText },
    { key: "globe", label: "World", icon: Globe },
    { key: "users", label: "People", icon: Users },
    { key: "shield", label: "General", icon: Shield },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the global default icon key for a chapter if none is selected.
 */
export function getChapterIconKey(): string {
  return "book-open-text";
}

/**
 * Returns the global default icon key for a topic if none is selected.
 */
export function getTopicIconKey(): string {
  return "table-of-contents";
}

/**
 * Returns a list of icons for a subject, with the specific default (chapter or topic) prepended.
 */
export function getIconsForSubject(
  subject: string | SubjectType,
  type?: "chapter" | "topic",
): IconEntry[] {
  const s = parseSubjectType(subject);
  const baseIcons = ICON_REGISTRY[s] || ICON_REGISTRY.default;

  if (type === "chapter") {
    return [{ key: "book-open-text", label: "Default Chapter", icon: BookOpenText }, ...baseIcons];
  } else if (type === "topic") {
    return [
      { key: "table-of-contents", label: "Default Topic", icon: TableOfContents },
      ...baseIcons,
    ];
  }

  return baseIcons;
}

/**
 * Normalizes a string into a SubjectType.
 */
export function parseSubjectType(subject: string): SubjectType {
  const low = subject.toLowerCase().trim();
  if (low.includes("math")) return "mathematics";
  if (low.includes("science")) return "science";
  if (low.includes("history")) return "history";
  if (low.includes("geography")) return "geography";
  if (low.includes("civics")) return "civics";
  if (low.includes("economics")) return "economics";
  if (low.includes("english")) return "english";
  return "default";
}

/**
 * Smart suggestion for icons.
 * Performs a fuzzy word match against the subject-specific icon registry.
 * Falls back to global chapter/topic defaults.
 */
export function suggestIconKey(
  title: string,
  subject: string | SubjectType,
  type: "chapter" | "topic",
): string {
  const lowTitle = title.toLowerCase().trim();
  if (!lowTitle) return type === "chapter" ? getChapterIconKey() : getTopicIconKey();

  const s = parseSubjectType(subject);
  const registry = ICON_REGISTRY[s] || ICON_REGISTRY.default;
  const words = lowTitle.split(/\s+/);

  // Exact word match
  for (const word of words) {
    const found = registry.find((e) => e.key === word || e.label.toLowerCase() === word);
    if (found) return found.key;
  }

  // Partial match
  const partial = registry.find(
    (e) => lowTitle.includes(e.key) || lowTitle.includes(e.label.toLowerCase()),
  );
  if (partial) return partial.key;

  return type === "chapter" ? getChapterIconKey() : getTopicIconKey();
}

/**
 * Resolves a key to a Lucide icon component.
 */
export function resolveIcon(key?: string | null): React.ComponentType<{ className?: string }> {
  if (!key) return BookOpen;
  return ICON_DEFINITIONS[key] || BookOpen;
}

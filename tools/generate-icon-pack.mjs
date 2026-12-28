#!/usr/bin/env node
/**
 * generate-icon-pack.mjs — the curated lucide icon pack generator
 * (the mobile catch-up round, DECISIONS §135; the twin of the desktop's
 * frontend/scripts/generate-icon-pack.mjs, its UX Round 2 §3.16/U21,
 * v1.32.0).
 *
 * The curated category table below began as the DESKTOP'S OWN, copied
 * verbatim (§135's 142 names, ten categories — curation parity, not a
 * second opinion). §178 U4 grew it phone-side (+34 everyday names, every
 * category a full 8-across multiple — the owner called the pack
 * "incomplete" and the rows ragged): the growth is the PHONE'S OWN
 * curation layer on top of the desktop's table; a future shared
 * re-curation still re-runs BOTH generators, desktop first. This script
 * VALIDATES every name against THIS repo's import truth —
 * the installed lucide-react-native's dist/esm file list (deep imports
 * are the app's discipline: Metro does not tree-shake the barrel, and
 * the pinned-EXACT 0.525.0's deep paths are a dist-layout contract) —
 * and emits packages/app/src/ui/icon-pack.ts.
 *
 * Run from the repo root:   node tools/generate-icon-pack.mjs
 * (or: bun tools/generate-icon-pack.mjs)
 * The output is checked in (offline builds, no codegen in CI); rerun only
 * when re-curating (the desktop's table or the phone's own growth, §178
 * U4) or bumping lucide-react-native.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/* The curation — the desktop's own table (§135, 142 names) grown §178 U4
   phone-side to 176 (+34): every category a full 8-across multiple (food
   and tech 24 = three full rows, the rest 16 = two full rows — the
   balanced-rows ask; the 34 names are the phone's own everyday picks,
   validated below against the installed dist like every other name).
   Duplicates across categories are refused below ("one icon, one home"). */
const CATEGORIES = [
  { id: "food", labelKey: "catFood", icons: ["Utensils", "Coffee", "ChefHat", "CookingPot", "Pizza", "Sandwich", "Salad", "Apple", "Banana", "Cherry", "Citrus", "Grape", "Carrot", "Fish", "Egg", "Milk", "Cake", "Donut", "Cookie", "CupSoda", "IceCream", "Popcorn", "Wine", "Beer"] },
  { id: "tech", labelKey: "catTech", icons: ["Laptop", "Monitor", "Smartphone", "Tablet", "Watch", "Keyboard", "Mouse", "Headphones", "Speaker", "Tv", "Video", "Camera", "Wifi", "Bluetooth", "Usb", "Cable", "Plug", "BatteryCharging", "Cpu", "HardDrive", "Scan", "Gamepad2", "Printer", "Github"] },
  { id: "work", labelKey: "catWork", icons: ["Briefcase", "Building2", "Factory", "ClipboardList", "FileText", "Paperclip", "PenLine", "Pencil", "Notebook", "Calendar", "CalendarCheck", "Presentation", "Lightbulb", "Target", "Megaphone", "Rocket"] },
  { id: "home", labelKey: "catHome", icons: ["Home", "DoorOpen", "Bed", "Sofa", "Armchair", "Lamp", "LampDesk", "Fan", "Refrigerator", "Microwave", "WashingMachine", "Bath", "Blinds", "Box", "Hammer", "Paintbrush"] },
  { id: "travel", labelKey: "catTravel", icons: ["Plane", "Car", "Bus", "TrainFront", "Ship", "Sailboat", "Bike", "Backpack", "Map", "MapPin", "Compass", "Luggage", "Tent", "Globe", "Navigation", "Fuel"] },
  { id: "money", labelKey: "catMoney", icons: ["Wallet", "CreditCard", "Banknote", "Coins", "PiggyBank", "Receipt", "Percent", "Landmark", "Vault", "HandCoins", "TrendingUp", "BadgeDollarSign", "CircleDollarSign", "Bitcoin", "Calculator", "Scale"] },
  { id: "people", labelKey: "catPeople", icons: ["User", "Users", "UserPlus", "UserSearch", "Baby", "Smile", "Heart", "HeartHandshake", "Handshake", "ThumbsUp", "GraduationCap", "Crown", "ShieldCheck", "Sparkles", "Star", "Music"] },
  { id: "nature", labelKey: "catNature", icons: ["Leaf", "TreePine", "Flower2", "Flower", "Sun", "Moon", "Cloud", "CloudRain", "Snowflake", "Droplet", "Waves", "Bird", "Rabbit", "Dog", "Cat", "Mountain"] },
  { id: "health", labelKey: "catHealth", icons: ["HeartPulse", "Activity", "Stethoscope", "Microscope", "Pill", "Syringe", "Bandage", "Cross", "Hospital", "Dumbbell", "Weight", "Brain", "Eye", "Thermometer", "Dna", "Accessibility"] },
  { id: "symbols", labelKey: "catSymbols", icons: ["Tag", "Bookmark", "Link", "Lock", "Key", "Bell", "Hash", "Flag", "Award", "Gift", "Infinity", "Puzzle", "Zap", "Flame", "Clock", "Search"] },
];

const OUT = new URL("../packages/app/src/ui/icon-pack.ts", import.meta.url);
/* The installed lucide-react-native (bun's workspace layout keeps it under
   packages/app/node_modules, not the root — both are probed). */
const ICONS_DIR = ["node_modules", "packages/app/node_modules"]
  .map((base) => join(base, "lucide-react-native", "dist", "esm", "icons"))
  .find((dir) => existsSync(join(dir, "utensils.js")));

/* PascalCase → the deep-import file name (kebab-case; a digit starts its
   own token: Gamepad2 → gamepad-2, Flower2 → flower-2 — lucide's own file
   naming, verified below against the ACTUAL file list, the only truth). */
function kebabOf(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Za-z])([0-9])/g, "$1-$2")
    .toLowerCase();
}

/* The desktop's stored names whose lucide-REACT-NATIVE file was renamed
   upstream (lucide dropped the old aliases between the two packages —
   house.js / ice-cream-cone.js are the files 0.525.0 ships): the import
   PATH follows the installed file, the stored name stays the desktop's
   own (curation parity — vaults carry the desktop's name, and the
   desktop's lucide-react still exports it). */
const FILE_RENAMES = new Map([
  ["Home", "house"],
  ["IceCream", "ice-cream-cone"],
]);
const fileOf = (name) => FILE_RENAMES.get(name) ?? kebabOf(name);

/* --- validate against the installed lucide-react-native's actual file
   list (the §144 lesson in mobile form: never trust a glyph name without
   checking the dist/esm icons — filenames are the truth, and a missing
   default export is a dead path at bundle time) --- */
const seen = new Map();
const missing = [];
const badShape = [];
for (const cat of CATEGORIES) {
  for (const name of cat.icons) {
    if (seen.has(name)) {
      console.error(`duplicate icon "${name}" in ${cat.id} (already in ${seen.get(name)}) — one icon, one home`);
      process.exit(1);
    }
    seen.set(name, cat.id);
    if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) {
      console.error(`bad name shape "${name}" — lucide exports are PascalCase`);
      process.exit(1);
    }
    const file = join(ICONS_DIR, `${fileOf(name)}.js`);
    if (!existsSync(file)) {
      missing.push(name);
    } else if (!/\bexport\s*\{[^}]*\bas default\b/.test(readFileSync(file, "utf8"))) {
      badShape.push(name);
    }
  }
}
if (missing.length > 0) {
  console.error(`NOT in the installed lucide-react-native (no dist/esm/icons file): ${missing.join(", ")}`);
  console.error("Fix the curation in this script against the desktop's table (the export file list is the truth).");
  process.exit(1);
}
if (badShape.length > 0) {
  console.error(`no default export at the deep path: ${badShape.join(", ")}`);
  process.exit(1);
}

const total = seen.size;
if (total < 120 || total > 180) {
  /* §178 U4 re-aim (the §138 discipline — re-aimed by name, never
   * silently weakened): the ceiling rides the growth round 150 → 180 so
   * the balanced-8 curation (176) fits; the floor never moved. */
  console.error(`pack size ${total} outside the 120-180 window`);
  process.exit(1);
}

/* Icon names that collide with JS globals when imported as bare
   identifiers (lucide exports an icon literally named Map) get an
   Icon-suffixed ALIAS as the import's local name — the deep-import form
   takes no `as`; the local identifier is the alias. The stored/validated
   name stays the lucide export name. */
const COLLISIONS = new Set(["Map"]);
const importAs = (name) => (COLLISIONS.has(name) ? `${name}Icon` : name);

/* --- emit --- */
const importList = [...seen.keys()].sort((a, b) => a.localeCompare(b));
const imports = importList
  .map((n) => `import ${importAs(n)} from "lucide-react-native/dist/esm/icons/${fileOf(n)}";`)
  .join("\n");
const entriesList = importList.map((n) => (COLLISIONS.has(n) ? `${n}: ${n}Icon` : n)).join(", ");
const catBlocks = CATEGORIES.map(
  (c) => `  { id: "${c.id}", labelKey: "${c.labelKey}", icons: [${c.icons.map((i) => `"${i}"`).join(", ")}] },`
).join("\n");
const labelKeys = CATEGORIES.map((c) => `"${c.labelKey}"`).join(" | ");

const head = `/**
 * CLAVIS — the curated lucide icon pack (the mobile catch-up round,
 * DECISIONS §135; the desktop's own UX Round 2 §3.16/U21, v1.32.0 —
 * curation parity: the desktop's 142 names in ten categories, grown
 * §178 U4 phone-side to 176 (+34 everyday names; every category a full
 * 8-across multiple — the pack the owner called "incomplete", the rows
 * the report called ragged). GENERATED by
 * tools/generate-icon-pack.mjs from the curated category table, every name
 * validated against the INSTALLED lucide-react-native's dist/esm file list
 * — do not edit by hand; rerun the script instead.
 *
 * The pack is the storage contract's OTHER half: an iconName is valid to
 * RENDER only if it is in ICON_NAME_SET (unknown names fall back through
 * EntryTile's chain — old vaults with stray names never break), and the
 * vault still stores whatever the owner picks verbatim (the store never
 * validates; this set is the presentation seam, not a storage rule).
 *
 * The per-icon deep imports (dist/esm/icons/<name>) are the app's own
 * discipline (ui/icons.tsx): the root barrel re-exports all 1,600+ icons
 * and Metro does not tree-shake it. The icon NAMES are lucide's own
 * export names — data, not localized: the search matches them and the
 * grid a11y labels read them, in every locale. Category labels come from
 * the iconPicker strings block (en+fa).
 */
`;

const body = `import type { LucideIcon } from "lucide-react-native";
${imports}

/** One curated category. The id is stable data; the label resolves through
 *  the dictionary (labelKey is typed against the iconPicker block — a key
 *  missing from en/fa is a compile error, not a runtime blank). */
export interface IconCategory {
  id: string;
  labelKey: ${labelKeys};
  icons: string[];
}

/** The ten everyday categories, in display order (the desktop's own, the
 * §178 U4 growth keeping the desktop's order and seats). */
export const ICON_CATEGORIES: readonly IconCategory[] = [
${catBlocks}
];

/** Every curated name → its lucide component (the render lookup). */
const ICON_COMPONENTS = { ${entriesList} } as const satisfies Record<string, LucideIcon>;

export const ICON_LOOKUP: ReadonlyMap<string, LucideIcon> = new Map(Object.entries(ICON_COMPONENTS));

/** The validation set — a name renders as an icon ONLY through this gate. */
export const ICON_NAME_SET: ReadonlySet<string> = new Set(Object.keys(ICON_COMPONENTS));

/** §135: resolve a stored iconName to its component through the validation
 *  set — the pure half of the render gate (unknown or empty names answer
 *  undefined, so the caller falls through its chain; the vault still
 *  stores the stray name verbatim). The UI bridges the component through
 *  cssInterop at its own seam (TypeGlyph's resolveIconGlyph). */
export function resolveIconComponent(iconName?: string): LucideIcon | undefined {
  return iconName !== undefined && iconName !== "" && ICON_NAME_SET.has(iconName)
    ? ICON_LOOKUP.get(iconName)
    : undefined;
}
`;

writeFileSync(OUT, head + body, "utf8");
console.log(`icon-pack.ts generated: ${CATEGORIES.length} categories, ${total} icons (all present in the installed lucide-react-native's dist/esm list).`);

export type SizeCode = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export interface Product {
  id: string;
  like: string;
  no: string;
  name: string;
  kind: string;
  price: number;
  db: number;
  room: string;
  ink: string;
  tile?: string;
  w: number;
  depth: number;
  rough: number;
  sheen: number;
  fabric: string;
  blurb: string;
  notes: string[];
  sold?: number;
}

export interface LookbookEntry {
  img: string;
  src: string;
  id: string;
  who: string;
  line: string;
  bg: string;
  tile?: string;
}

export interface SwatchEntry {
  n: string;
  w: string;
  from: string;
  used: string;
  say: string;
  img: string;
}

export interface ProcessStep {
  t: string;
  img: string;
  s: string;
}

export interface OverheardQuote {
  q: string;
  who: string;
  no: string;
  db: number;
}

export interface GarmentManifestEntry {
  front: { w: number; h: number };
  back: { w: number; h: number };
  box: { x: number; y: number; w: number; h: number };
  aspect: number;
  neckX: number;
}

export const PRODUCTS: Product[] = [
  {
    id: "g-varsity",
    like: "an atelier press on full steam",
    no: "01",
    name: "Matte Atelier Varsity",
    kind: "Jacket",
    price: 2899,
    db: 96,
    room: "#ffc93c",
    ink: "#1a0f2e",
    w: 1.2,
    depth: 0.1,
    rough: 0.9,
    sheen: 0.5,
    fabric: "24oz melton wool · cream sleeves",
    blurb:
      "Cut boxy in our Parvat Patiya studio. Heavyweight melton wool body, chenille crest, six embroidered patches, zero compromise on drape.",
    notes: [
      "Chenille patches stitched down by hand",
      "Quilted satin lining, deep inside pocket",
      "Ribbed collar & cuffs knitted to hold shape",
    ],
  },
  {
    id: "g-sukajan",
    like: "the front row at a late show",
    no: "02",
    name: "Surat Stitch Souvenir",
    kind: "Bomber",
    price: 3199,
    db: 112,
    room: "#8fd4ff",
    ink: "#1a0f2e",
    w: 1.2,
    depth: 0.09,
    rough: 0.42,
    sheen: 1,
    fabric: "Acetate satin · 310,000 stitches",
    blurb:
      "Eleven hours on the embroidery loom per back panel in Surat. Heavy satin sheen that catches streetlamps without asking permission.",
    notes: [
      "310,000-stitch back panel embroidery",
      "Raglan sleeve with tonal piping all the way down",
      "Reverses to matte jet black for quiet nights",
    ],
  },
  {
    id: "g-puffer",
    like: "midnight traffic on Dumas Road",
    no: "03",
    name: "Street Cropped Puffer",
    kind: "Puffer",
    price: 2799,
    db: 104,
    room: "#2c1658",
    ink: "#fff3df",
    w: 1.2,
    depth: 0.15,
    rough: 0.28,
    sheen: 0,
    fabric: "Wet-look ripstop · 700-fill thermal",
    blurb:
      "Cropped above the beltline so 14oz baggy denim stacks cleanly underneath. Glossy ripstop shell built for winter drops.",
    notes: [
      "700-fill lightweight recycled insulation",
      "Two-way matte hardware zip",
      "High-vis lime lining with hidden stash pocket",
    ],
  },
  {
    id: "g-knit",
    like: "an espresso machine at 8 AM",
    no: "04",
    name: "Atelier Brushed Cardigan",
    kind: "Knit",
    price: 2199,
    db: 99,
    room: "#ff9fd0",
    ink: "#1a0f2e",
    w: 1.2,
    depth: 0.085,
    rough: 1,
    sheen: 1,
    fabric: "Brushed kid mohair blend · 5 gauge",
    blurb:
      "Knitted slowly in 5-gauge yarn and hand-brushed twice for a soft halo. Layered over a 260 GSM boxy tee or worn solo.",
    notes: [
      "Intarsia knitted motif — never screen-printed",
      "Horn-finish tonal buttons down the placket",
      "Dropped shoulder cut with ribbed hem",
    ],
  },
  {
    id: "g-rugby",
    tile: "#a895ff",
    like: "a rooftop crowd before sunset",
    no: "05",
    name: "Drop 04 Heavy Rugby",
    kind: "Shirt",
    price: 1499,
    db: 88,
    room: "#fff3df",
    ink: "#1a0f2e",
    w: 1.18,
    depth: 0.07,
    rough: 0.95,
    sheen: 0.3,
    fabric: "320 GSM cotton jersey · twill collar",
    blurb:
      "Heavyweight combed cotton jersey with a crisp white twill collar and concealed rubber buttons. Built to outlast trends.",
    notes: [
      "Pre-shrunk enzyme-washed 320 GSM jersey",
      "Felt appliqué crest on chest & back",
      "Reinforced herringbone taped placket",
    ],
  },
  {
    id: "g-hoodie",
    like: "bass humming through concrete",
    no: "06",
    name: "420 GSM Boxy Hoodie",
    kind: "Hoodie",
    price: 1999,
    db: 91,
    room: "#d6f73a",
    ink: "#1a0f2e",
    w: 1.24,
    depth: 0.1,
    rough: 1,
    sheen: 0.6,
    fabric: "420 GSM brushed loopback fleece",
    blurb:
      "Venzo's flagship winter block: ultra-heavy 420 GSM brushed fleece, zero-drawstring double-lined hood, and crisp dropped shoulders.",
    notes: [
      "420 GSM heavy cotton fleece, brushed inside",
      "Chain-stitched chest & back lettering",
      "Double-lined hood that holds its structure",
    ],
  },
  {
    id: "g-denim",
    like: "a shuttle loom in full run",
    no: "07",
    name: "14oz Chore Jacket",
    kind: "Jacket",
    price: 2499,
    db: 94,
    room: "#ff5a12",
    ink: "#1a0f2e",
    w: 1.16,
    depth: 0.075,
    rough: 0.92,
    sheen: 0.2,
    fabric: "14oz rigid denim · contrast stitch",
    blurb:
      "Tailored from our signature 14oz rigid cotton denim. Every patch is lock-stitched in Surat, paired with deep utility pockets.",
    notes: [
      "14oz rinsed selvedge cotton denim",
      "Seven custom-woven Venzo patches",
      "Triple-needle seams in tangerine thread",
    ],
  },
  {
    id: "g-shirt",
    like: "a Sunday drive along the coast",
    no: "08",
    name: "Resort Linen Camp Shirt",
    kind: "Shirt",
    price: 1499,
    db: 101,
    room: "#18a957",
    ink: "#fff3df",
    w: 1.14,
    depth: 0.055,
    rough: 0.8,
    sheen: 0.3,
    fabric: "Pure flax linen · resort cut",
    blurb:
      "Breathable summer weave engineered for humid Indian evenings. Open Cuban collar, boxy drape, and effortless old-money ease.",
    notes: [
      "100% breathable flax-linen weave",
      "Mother-of-pearl finish buttons",
      "Cut boxy to pair with Korean pleated trousers",
    ],
  },
];

export const SIZES: SizeCode[] = ["XS", "S", "M", "L", "XL", "XXL"];

export const formatPrice = (n: number) => "₹" + n.toLocaleString("en-IN");

export const SIZE_MEASUREMENTS: Record<SizeCode, [number, number, number]> = {
  XS: [54, 64, 60],
  S: [57, 66, 62],
  M: [60, 68, 64],
  L: [63, 70, 66],
  XL: [66, 72, 68],
  XXL: [69, 74, 70],
};

export const LOOKBOOK: LookbookEntry[] = [
  {
    img: "look-street",
    src: "/venzo/look-street.jpg",
    id: "g-varsity",
    who: "Devansh, 24",
    line: "Walked into Parvat Patiya for a 260 GSM tee, walked out with the full Drop 04 street uniform.",
    bg: "#ffc93c",
  },
  {
    img: "look-linen",
    src: "/venzo/look-linen.jpg",
    id: "g-shirt",
    who: "Kabir, 27",
    line: "Wanted something breathable for Bandra humidity that still holds sharp pleated-trouser energy.",
    bg: "#8fd4ff",
  },
  {
    img: "look-store",
    src: "/venzo/look-store.jpg",
    id: "g-hoodie",
    who: "Arjun, 25",
    line: "Tried the 420 GSM boxy block under studio track lights in Vesu. Never took it off.",
    bg: "#d6f73a",
  },
  {
    img: "combo-street-fit",
    src: "/venzo/combo-street-fit.jpg",
    id: "g-denim",
    who: "Rohan, 29",
    line: "14oz denim stacks over chunky sneakers without bunching. Zero-sag collar stays crisp all day.",
    bg: "#ff9fd0",
  },
  {
    img: "combo-old-money",
    src: "/venzo/combo-old-money.jpg",
    id: "g-rugby",
    tile: "#a895ff",
    who: "Siddharth, 23",
    line: "Old-money restraint on top, boxy street proportions from shoulder to hem.",
    bg: "#fff3df",
  },
];

export const slugOf = (id: string) => id.replace(/^g-/, "");
export const findBySlug = (slug: string, list: Product[] = PRODUCTS) =>
  list.find((p) => p.id === "g-" + slug);

export const IMG_DIMS: Record<string, { w: number; h: number }> = {
  "look-street": { w: 800, h: 1200 },
  "look-linen": { w: 800, h: 1200 },
  "look-store": { w: 800, h: 1200 },
  "combo-street-fit": { w: 800, h: 1200 },
  "combo-old-money": { w: 800, h: 1200 },
  "chip-tiger": { w: 320, h: 320 },
  "chip-letter": { w: 320, h: 320 },
  "chip-daisy": { w: 320, h: 320 },
  "chip-horn": { w: 320, h: 320 },
  "chip-rooster": { w: 320, h: 320 },
  "prop-1": { w: 700, h: 328 },
  "prop-2": { w: 700, h: 618 },
  "prop-3": { w: 700, h: 450 },
  "prop-4": { w: 700, h: 523 },
  lining: { w: 1800, h: 1200 },
};

export const SOLD_COUNTS: Record<string, number> = {
  "g-varsity": 212,
  "g-sukajan": 281,
  "g-puffer": 249,
  "g-knit": 198,
  "g-rugby": 133,
  "g-hoodie": 176,
  "g-denim": 157,
  "g-shirt": 224,
};

export const SWATCHES: SwatchEntry[] = [
  {
    n: "Melton wool",
    w: "24 oz",
    from: "Milled for Surat Atelier",
    used: "Matte Atelier Varsity",
    say: "Dense enough to stop wind and hold a sharp boxy shoulder.",
    img: "/venzo/jacket-varsity-zoom.jpg",
  },
  {
    n: "420 GSM Fleece",
    w: "420 gsm",
    from: "Combed loopknit cotton",
    used: "420 GSM Boxy Hoodie",
    say: "Heavy winter structure with zero-drawstring minimalist weight.",
    img: "/venzo/hoodie-charcoal-zoom.jpg",
  },
  {
    n: "Pure Flax Linen",
    w: "185 gsm",
    from: "Airy summer weave",
    used: "Resort Linen Camp Shirt",
    say: "Built for tropical heat while draping like tailored suiting.",
    img: "/venzo/shirt-sage-zoom.jpg",
  },
  {
    n: "14oz Baggy Denim",
    w: "14 oz",
    from: "Rigid non-stretch cotton",
    used: "14oz Chore Jacket",
    say: "Stiff for the first week, then moulds to your stride for years.",
    img: "/venzo/jeans-baggy-zoom.jpg",
  },
  {
    n: "Ripstop Utility",
    w: "240 gsm",
    from: "Reinforced twill cotton",
    used: "Street Cropped Puffer",
    say: "Engineered for clean pocket structure and zero sag.",
    img: "/venzo/cargo-olive-zoom.jpg",
  },
  {
    n: "Ribbed Flat-Knit",
    w: "12 gauge",
    from: "Mercerised cotton blend",
    used: "Drop 04 Heavy Rugby",
    say: "Vertical rib texture that pairs effortlessly with Korean pleats.",
    img: "/venzo/polo-espresso-zoom.jpg",
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    t: "Cut",
    img: "prop-1",
    s: "Every Venzo block starts on our Parvat Patiya cutting table — dropped shoulders, boxy chest proportions, and cropped hems calibrated by hand.",
  },
  {
    t: "Sew",
    img: "prop-2",
    s: "Tailored by our Surat studio team. Triple-needle seams, bar-tacked utility pockets, and zero-sag 1x1 ribbed collars.",
  },
  {
    t: "Wash",
    img: "prop-3",
    s: "Enzyme-washed, tumbled, and pressed flat so the shrinkage happens in our workshop — never in your wardrobe.",
  },
  {
    t: "Drop",
    img: "prop-4",
    s: "Numbered 1 to 300, hung on the rail in Surat, and announced on @venzo_officiall. Once a block goes, it stays gone.",
  },
];

export const OVERHEARD_QUOTES: OverheardQuote[] = [
  {
    q: "The zero-sag collar sits crazy clean and the boxy drape beats labels thrice the price.",
    who: "Devansh",
    no: "06",
    db: 31,
  },
  {
    q: "Visited Parvat Patiya first, then ordered two more drops to Bandra the same night.",
    who: "Kabir",
    no: "01",
    db: 44,
  },
  {
    q: "14oz denim and cropped outerwear stack so sharply over sneakers people keep asking where it's from.",
    who: "Arjun",
    no: "07",
    db: 38,
  },
  {
    q: "Wore the linen edit to a gallery opening in Ahmedabad. Three people asked for the @.",
    who: "Rohan",
    no: "08",
    db: 52,
  },
  {
    q: "420 GSM fleece feels like armour in winter without looking sloppy.",
    who: "Siddharth",
    no: "03",
    db: 27,
  },
];

export const GL_MANIFEST: Record<string, GarmentManifestEntry> = {
  "g-sukajan": {
    front: { w: 711, h: 900 },
    back: { w: 711, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.9111328125,
    },
    aspect: 0.7898627243928195,
    neckX: 0.5024,
  },
  "g-varsity": {
    front: { w: 735, h: 900 },
    back: { w: 734, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.8818359375,
    },
    aspect: 0.8167770419426048,
    neckX: 0.5104,
  },
  "g-puffer": {
    front: { w: 768, h: 900 },
    back: { w: 780, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.84375,
    },
    aspect: 0.8535469107551488,
    neckX: 0.5087,
  },
  "g-knit": {
    front: { w: 732, h: 900 },
    back: { w: 735, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.8857421875,
    },
    aspect: 0.8131749460043196,
    neckX: 0.5005,
  },
  "g-rugby": {
    front: { w: 689, h: 900 },
    back: { w: 703, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.9404296875,
    },
    aspect: 0.7656090071647902,
    neckX: 0.5078,
  },
  "g-hoodie": {
    front: { w: 689, h: 900 },
    back: { w: 689, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.9404296875,
    },
    aspect: 0.7656565656565657,
    neckX: 0.5019,
  },
  "g-denim": {
    front: { w: 694, h: 900 },
    back: { w: 692, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.93359375,
    },
    aspect: 0.7712820512820513,
    neckX: 0.5142,
  },
  "g-shirt": {
    front: { w: 716, h: 900 },
    back: { w: 717, h: 900 },
    box: {
      x: 0.020833333333333332,
      y: 0.01953125,
      w: 0.9596354166666666,
      h: 0.9052734375,
    },
    aspect: 0.7955974842767296,
    neckX: 0.5,
  },
};

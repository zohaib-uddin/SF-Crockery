export interface Product {
  id: string;
  name: string;
  title: string;
  slug?: string;
  category: string;
  categoryId?: string;
  originalPrice: number;
  discountedPrice: number;
  discountPercentage: number;
  discountPercent: number;
  imageUrl: string;
  image: string;
  images?: string[];
  rating: number;
  ratingCount: number;
  soldCount: number;
  isSoldOut?: boolean;
  hasVideo?: boolean;
  isFeatured?: boolean;
  isBestseller?: boolean;
  brand?: string;
  origin?: string;
  dishwasher_safe?: boolean;
  microwave_safe?: boolean;
  care_instructions?: string;
  key_highlights?: string[];
  short_description?: string;
  description: string;
  material?: string;
  stockQuantity?: number;
}

export interface Category {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  count: number;
  imageUrl: string;
}

export const CATEGORIES: Category[] = [
  {
    id: "cookware",
    name: "Cookware",
    shortName: "Cookware",
    icon: "Utensils",
    count: 142,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg"
  },
  {
    id: "kitchen-tools",
    name: "Kitchen Tools",
    shortName: "Kitchen Tools",
    icon: "Wrench",
    count: 215,
    imageUrl: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg"
  },
  {
    id: "food-storage",
    name: "Food Storage",
    shortName: "Food Storage",
    icon: "Box",
    count: 98,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg"
  },
  {
    id: "kitchen-storage-org",
    name: "Kitchen Storage & Org",
    shortName: "Kitchen Storage &...",
    icon: "Layers",
    count: 174,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg"
  },
  {
    id: "dining-serverware",
    name: "Dining & Serverware",
    shortName: "Dining & Serverware",
    icon: "Coffee",
    count: 310,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg"
  },
  {
    id: "trays-servings",
    name: "Trays & Servings",
    shortName: "Trays & Servings",
    icon: "Maximize",
    count: 124,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg"
  },
  {
    id: "glassware",
    name: "Glassware",
    shortName: "Glassware",
    icon: "Wine",
    count: 156,
    imageUrl: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg"
  },
  {
    id: "bakeware",
    name: "Bakeware",
    shortName: "Bakeware",
    icon: "Disc",
    count: 88,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg"
  },
  {
    id: "knife-accessories",
    name: "Knife & Accessories",
    shortName: "Knife & Accessories",
    icon: "Scissors",
    count: 112,
    imageUrl: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg"
  },
  {
    id: "sink-accessories",
    name: "Sink Accessories",
    shortName: "Sink Accessories",
    icon: "Droplets",
    count: 67,
    imageUrl: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg"
  },
  {
    id: "accessories",
    name: "Accessories",
    shortName: "Accessories",
    icon: "Sparkles",
    count: 132,
    imageUrl: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg"
  }
];

export const PRODUCTS: Product[] = [
  {
    id: "smc-101",
    name: "Modern Geometric Gold Wire Fruit Bowl",
    title: "Modern Geometric Gold Wire Fruit Bowl",
    category: "Dining & Serverware",
    originalPrice: 1399,
    discountedPrice: 1299,
    discountPercentage: 7,
    discountPercent: 7,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    image: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    rating: 4.8,
    ratingCount: 34,
    soldCount: 180,
    isSoldOut: false,
    isFeatured: true,
    brand: "SF Crockery",
    description: "Crafted with durable powder-coated steel with electroplated golden finish. Elevates any dining table or kitchen island while maintaining air circulation for fresh produce."
  },
  {
    id: "smc-102",
    name: "12 Grid Wooden Egg Holder Tray",
    title: "12 Grid Wooden Egg Holder Tray",
    category: "Kitchen Storage & Org",
    originalPrice: 1399,
    discountedPrice: 1299,
    discountPercentage: 7,
    discountPercent: 7,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    image: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    rating: 4.9,
    ratingCount: 52,
    soldCount: 310,
    isSoldOut: false,
    isFeatured: true,
    brand: "SF Crockery",
    description: "Handcrafted from seasoned natural acacia wood. Features precision grooved slots for 12 eggs with a smooth ergonomic carry handle. A rustic focal piece for your kitchen."
  },
  {
    id: "smc-103",
    name: "Tableware Spoon Drain Storage Rack",
    title: "Tableware Spoon Drain Storage Rack",
    category: "Kitchen Tools",
    originalPrice: 1399,
    discountedPrice: 1299,
    discountPercentage: 7,
    discountPercent: 7,
    imageUrl: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    image: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    rating: 4.6,
    ratingCount: 19,
    soldCount: 95,
    isSoldOut: false,
    isFeatured: true,
    brand: "SF Crockery",
    description: "Multi-functional utensil drain caddy with removable drip base. Prevents countertop water pooling while storing cooking spoons, ladles, and chopsticks in reach."
  },
  {
    id: "smc-104",
    name: "Stainless Steel Golden Serving Plate & Platter",
    title: "Stainless Steel Golden Serving Plate & Platter",
    category: "Dining & Serverware",
    originalPrice: 1599,
    discountedPrice: 1299,
    discountPercentage: 19,
    discountPercent: 19,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    image: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    rating: 4.9,
    ratingCount: 41,
    soldCount: 220,
    isSoldOut: false,
    isFeatured: true,
    brand: "SF Crockery",
    description: "Food-grade mirror polished golden stainless steel tray. Ideal for serving desserts, dry fruits, appetizers, or as a luxury tabletop centerpiece."
  },
  {
    id: "smc-105",
    name: "Fruit Basket Kitchen Storage & Serving Bowl",
    title: "Fruit Basket Kitchen Storage & Serving Bowl",
    category: "Trays & Servings",
    originalPrice: 1649,
    discountedPrice: 1299,
    discountPercentage: 21,
    discountPercent: 21,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    image: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    rating: 4.7,
    ratingCount: 28,
    soldCount: 140,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Spacious ventilating basket designed for dining tables and kitchen shelves. Keep citrus, apples, and bananas fresh and visually delightful."
  },
  {
    id: "smc-106",
    name: "Melamine Black Vista XLarge Serving Tray",
    title: "Melamine Black Vista XLarge Serving Tray",
    category: "Trays & Servings",
    originalPrice: 1549,
    discountedPrice: 1249,
    discountPercentage: 19,
    discountPercent: 19,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    image: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    rating: 4.8,
    ratingCount: 30,
    soldCount: 160,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Heavy-duty matte black melamine serving tray with textured anti-slip surface and deep raised rim for effortless hosting and dinner parties."
  },
  {
    id: "smc-107",
    name: "Melamine White Vista XLarge Serving Tray",
    title: "Melamine White Vista XLarge Serving Tray",
    category: "Trays & Servings",
    originalPrice: 1549,
    discountedPrice: 1249,
    discountPercentage: 19,
    discountPercent: 19,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    image: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    rating: 4.7,
    ratingCount: 22,
    soldCount: 135,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Classic glossy pearl white melamine platter. Scratch-resistant, dishwasher safe, and easy to clean for daily dining or ceremonial feasts."
  },
  {
    id: "smc-108",
    name: "3 PCS Airtight Food Container Box - Fresh Seal",
    title: "3 PCS Airtight Food Container Box - Fresh Seal",
    category: "Food Storage",
    originalPrice: 1449,
    discountedPrice: 1299,
    discountPercentage: 10,
    discountPercent: 10,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    image: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    rating: 4.8,
    ratingCount: 39,
    soldCount: 290,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "BPA-free stackable food organizers with 4-side locking snap lids and silicone sealing rings. Ideal for spices, pulses, leftovers, and dry snacks."
  },
  {
    id: "smc-109",
    name: "Glass Bottle Silicone Cover With Wooden Stopper",
    title: "Glass Bottle Silicone Cover With Wooden Stopper",
    category: "Glassware",
    originalPrice: 1599,
    discountedPrice: 1299,
    discountPercentage: 19,
    discountPercent: 19,
    imageUrl: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    image: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    rating: 4.9,
    ratingCount: 65,
    soldCount: 420,
    isSoldOut: false,
    isFeatured: true,
    brand: "SF Crockery",
    description: "Heat-resistant borosilicate glass carafe with protective silicone sleeve and spherical solid beechwood ball stopper. Elevates bedside water or dining tables."
  },
  {
    id: "smc-110",
    name: "Limon Airtight 400 ML Plastic Square Jar",
    title: "Limon Airtight 400 ML Plastic Square Jar",
    category: "Food Storage",
    originalPrice: 1399,
    discountedPrice: 1299,
    discountPercentage: 7,
    discountPercent: 7,
    imageUrl: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    image: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    rating: 4.5,
    ratingCount: 14,
    soldCount: 80,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Space-saving transparent pantry jar with easy one-touch pop-top airtight vacuum lid. Perfect for tea leaves, coffee beans, and dried fruits."
  },
  {
    id: "smc-111",
    name: "Prestige Ice Tongs - Stainless Steel Ice & Salad",
    title: "Prestige Ice Tongs - Stainless Steel Ice & Salad",
    category: "Kitchen Tools",
    originalPrice: 1699,
    discountedPrice: 1299,
    discountPercentage: 24,
    discountPercent: 24,
    imageUrl: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    image: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    rating: 4.8,
    ratingCount: 31,
    soldCount: 175,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Sleek heavy-gauge stainless steel tongs with scalloped silicone heads for firm grip without scratching delicate glassware or non-stick surfaces."
  },
  {
    id: "smc-112",
    name: "Prestige Wooden Honey Dispenser & Drizzle Stick",
    title: "Prestige Wooden Honey Dispenser & Drizzle Stick",
    category: "Dining & Serverware",
    originalPrice: 1599,
    discountedPrice: 1299,
    discountPercentage: 19,
    discountPercent: 19,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    image: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    rating: 4.7,
    ratingCount: 20,
    soldCount: 110,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Turned natural solid wood dipper wand. Deep carved grooves collect and cleanly drizzle honey, maple syrup, melted chocolate, and caramel."
  },
  {
    id: "smc-113",
    name: "2 In 1 Fruit Strainer Container With Sealed Lid",
    title: "2 In 1 Fruit Strainer Container With Sealed Lid",
    category: "Food Storage",
    originalPrice: 1399,
    discountedPrice: 1299,
    discountPercentage: 7,
    discountPercent: 7,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    image: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    rating: 4.6,
    ratingCount: 27,
    soldCount: 145,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Wash, strain, and store fresh berries and salad greens in one organized crisper box. Built-in colander basket separates moisture to preserve crispness."
  },
  {
    id: "smc-114",
    name: "Tableware Draining Utensil Storage Holder",
    title: "Tableware Draining Utensil Storage Holder",
    category: "Kitchen Storage & Org",
    originalPrice: 1399,
    discountedPrice: 1299,
    discountPercentage: 7,
    discountPercent: 7,
    imageUrl: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    image: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    rating: 4.7,
    ratingCount: 18,
    soldCount: 102,
    isSoldOut: false,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Dual-compartment cutlery holder with bottom drainage spout and anti-skid base. Holds knives, forks, spoons, and cooking chopsticks upright."
  },
  {
    id: "smc-115",
    name: "Pocket Digital Hanging Kitchen & Grocery Scale",
    title: "Pocket Digital Hanging Kitchen & Grocery Scale",
    category: "Kitchen Tools",
    originalPrice: 1999,
    discountedPrice: 1299,
    discountPercentage: 35,
    discountPercent: 35,
    imageUrl: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    image: "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
    rating: 5.0,
    ratingCount: 4,
    soldCount: 200,
    isSoldOut: false,
    isFeatured: true,
    brand: "SF Crockery",
    description: "High-precision digital hanging scale supporting up to 50kg with LCD backlit display and tare measurement function."
  },
  {
    id: "smc-116",
    name: "Pancake Batter Dispenser - 1000ML Measuring Tank",
    title: "Pancake Batter Dispenser - 1000ML Measuring Tank",
    category: "Bakeware",
    originalPrice: 1499,
    discountedPrice: 1299,
    discountPercentage: 13,
    discountPercent: 13,
    imageUrl: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    image: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    rating: 4.8,
    ratingCount: 16,
    soldCount: 92,
    isSoldOut: true,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Squeeze handle trigger with silicone drip-free valve. Perfect for waffles, cupcakes, pancakes, crepes, and muffin pans."
  },
  {
    id: "smc-117",
    name: "Glass Sipper Drinking Cup with Protective Straw",
    title: "Glass Sipper Drinking Cup with Protective Straw",
    category: "Glassware",
    originalPrice: 1649,
    discountedPrice: 1299,
    discountPercentage: 21,
    discountPercent: 21,
    imageUrl: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    image: "/src/assets/images/crockery_glass_dispenser_bottle_1793533080804.jpg",
    rating: 4.7,
    ratingCount: 25,
    soldCount: 155,
    isSoldOut: true,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Aesthetic fluted ribbed glass tumbler with reusable glass drinking straw and leak-proof bamboo wooden lid."
  },
  {
    id: "smc-118",
    name: "Melamine Tango Black Serving Platter Dish",
    title: "Melamine Tango Black Serving Platter Dish",
    category: "Dining & Serverware",
    originalPrice: 1599,
    discountedPrice: 1249,
    discountPercentage: 22,
    discountPercent: 22,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    image: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    rating: 4.9,
    ratingCount: 33,
    soldCount: 180,
    isSoldOut: true,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Stately black stoneware-styled melamine platter with curved ergonomic edges. Resists high temperatures, stains, and accidental drops."
  },
  {
    id: "smc-119",
    name: "Chamcham Melamine White Serving Tray Set",
    title: "Chamcham Melamine White Serving Tray Set",
    category: "Trays & Servings",
    originalPrice: 1549,
    discountedPrice: 1249,
    discountPercentage: 19,
    discountPercent: 19,
    imageUrl: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    image: "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    rating: 4.8,
    ratingCount: 29,
    soldCount: 165,
    isSoldOut: true,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Traditional feast platter designed with gold accents and generous capacity for rice dishes, grilled meats, and party snacks."
  },
  {
    id: "smc-120",
    name: "Double Sided Cutting Board Non-Slip Wheat Fiber",
    title: "Double Sided Cutting Board Non-Slip Wheat Fiber",
    category: "Knife & Accessories",
    originalPrice: 1499,
    discountedPrice: 1299,
    discountPercentage: 13,
    discountPercent: 13,
    imageUrl: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    image: "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    rating: 4.8,
    ratingCount: 35,
    soldCount: 210,
    hasVideo: true,
    isSoldOut: true,
    isFeatured: false,
    brand: "SF Crockery",
    description: "Eco-friendly dual surface chopping board. Raw meats on one side, vegetables and fruit on the other to eliminate cross contamination."
  }
];

export const DUMMY_CART_INITIAL = [
  {
    product: PRODUCTS[0],
    quantity: 1
  },
  {
    product: PRODUCTS[1],
    quantity: 2
  }
];

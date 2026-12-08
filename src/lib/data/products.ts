export type ProductReview = {
  id: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: "Electronics" | "Fashion" | "Home & Living" | "Accessories";
  categorySlug: "electronics" | "fashion" | "home-living" | "accessories";
  subCategory: string;
  subCategorySlug: string;
  description: string;
  features: string[];
  price: number;
  oldPrice: number;
  rating: number;
  reviews: number;
  stock: number;
  featured: boolean;
  createdAt: string;
  images: string[];
  colors: string[];
  sizes: string[];
  customerReviews: ProductReview[];
};

export const products: Product[] = [
  {
    id: "1",
    slug: "wireless-headphones",
    name: "Premium Wireless Headphones",
    brand: "SoundMax",
    category: "Electronics",
    categorySlug: "electronics",
    subCategory: "Audio",
    subCategorySlug: "audio",
    description:
      "Experience studio-grade sound with active noise cancellation, plush memory-foam ear cushions, and up to 40 hours of wireless battery life for work, travel, and everyday listening.",
    features: [
      "Active Noise Cancellation with transparency mode",
      "40-hour battery life with USB-C fast charging",
      "Bluetooth 5.3 multipoint wireless pairing",
      "Memory-foam cushions and foldable travel design",
    ],
    price: 2499,
    oldPrice: 3499,
    rating: 4.8,
    reviews: 124,
    stock: 25,
    featured: true,
    createdAt: "2026-11-28",
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000&q=85",
      "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=1000&q=85",
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=1000&q=85",
      "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=1000&q=85",
    ],
    colors: ["Black", "White", "Blue"],
    sizes: ["Standard", "Large"],
    customerReviews: [
      {
        id: "r1-1",
        author: "Aarav Sharma",
        rating: 5,
        date: "2026-11-18",
        title: "Crisp audio and super comfortable",
        comment:
          "Wear these for 6+ hours during work calls and music sessions without any ear fatigue. Noise cancellation blocks out traffic cleanly.",
        verifiedPurchase: false,
      },
      {
        id: "r1-2",
        author: "Meera Nair",
        rating: 5,
        date: "2026-11-04",
        title: "Battery easily lasts all week",
        comment:
          "Charged once on Monday and still had plenty left on Friday. Build feels solid and minimal.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "2",
    slug: "classic-everyday-watch",
    name: "Minimal Classic Watch",
    brand: "Classic",
    category: "Accessories",
    categorySlug: "accessories",
    subCategory: "Watches",
    subCategorySlug: "watches",
    description:
      "A timeless minimalist timepiece crafted with a brushed stainless-steel case, scratch-resistant mineral glass, and an interchangeable strap built for casual and formal wear.",
    features: [
      "Brushed 40mm stainless-steel case",
      "5 ATM everyday water resistance",
      "Scratch-resistant hardened mineral crystal",
      "Quick-release genuine leather strap",
    ],
    price: 1899,
    oldPrice: 2599,
    rating: 4.6,
    reviews: 89,
    stock: 18,
    featured: true,
    createdAt: "2026-11-20",
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&q=85",
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=1000&q=85",
      "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=1000&q=85",
      "https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=1000&q=85",
    ],
    colors: ["Black", "Silver", "Brown"],
    sizes: ["40mm", "42mm"],
    customerReviews: [
      {
        id: "r2-1",
        author: "Rohan Verma",
        rating: 5,
        date: "2026-11-15",
        title: "Clean dial that goes with everything",
        comment:
          "Looks much more expensive on the wrist than the price tag. Very lightweight and understated.",
        verifiedPurchase: false,
      },
      {
        id: "r2-2",
        author: "Priya Kapoor",
        rating: 4,
        date: "2026-10-29",
        title: "Great everyday gift",
        comment:
          "Bought the silver finish as a birthday gift and the packaging and strap quality were both impressive.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "3",
    slug: "everyday-minimal-backpack",
    name: "Everyday Minimal Backpack",
    brand: "Urban",
    category: "Fashion",
    categorySlug: "fashion",
    subCategory: "Bags",
    subCategorySlug: "bags",
    description:
      "Carry your daily essentials with effortless organization. Features a padded 16-inch laptop sleeve, water-repellent recycled canvas, and hidden commuter pockets.",
    features: [
      "Padded compartment fits laptops up to 16 inches",
      "Water-repellent woven exterior fabric",
      "Ergonomic breathable mesh shoulder straps",
      "Hidden rear passport and wallet pocket",
    ],
    price: 1499,
    oldPrice: 1999,
    rating: 4.5,
    reviews: 67,
    stock: 30,
    featured: false,
    createdAt: "2026-11-10",
    images: [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1000&q=85",
      "https://images.unsplash.com/photo-1622560480654-d96214fdc887?w=1000&q=85",
      "https://images.unsplash.com/photo-1581605405669-fcdf81165afa?w=1000&q=85",
      "https://images.unsplash.com/photo-1546938576-6e6a64f317cc?w=1000&q=85",
    ],
    colors: ["Black", "Grey", "Olive"],
    sizes: ["20L", "26L"],
    customerReviews: [
      {
        id: "r3-1",
        author: "Siddharth Rao",
        rating: 5,
        date: "2026-11-08",
        title: "Perfect daily commute bag",
        comment:
          "Fits my laptop, charger, water bottle, and notebook without bulging. Zippers feel sturdy.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "4",
    slug: "smart-fitness-watch",
    name: "Smart Fitness Watch",
    brand: "NOVA",
    category: "Electronics",
    categorySlug: "electronics",
    subCategory: "Wearables",
    subCategorySlug: "wearables",
    description:
      "Track workouts, heart rate, sleep recovery, and daily notifications on a bright AMOLED display designed to stay light on your wrist from morning runs to evening meetings.",
    features: [
      "1.43-inch high-brightness AMOLED touchscreen",
      "24/7 heart rate, SpO2, and sleep tracking",
      "Built-in GPS with 100+ workout modes",
      "Up to 10 days battery life per charge",
    ],
    price: 3299,
    oldPrice: 4299,
    rating: 4.7,
    reviews: 102,
    stock: 16,
    featured: true,
    createdAt: "2026-12-02",
    images: [
      "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=1000&q=85",
      "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=1000&q=85",
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&q=85",
    ],
    colors: ["Graphite", "Silver", "Sand"],
    sizes: ["41mm", "45mm"],
    customerReviews: [
      {
        id: "r4-1",
        author: "Karan Malhotra",
        rating: 5,
        date: "2026-12-01",
        title: "Bright screen even outdoors",
        comment:
          "GPS locks quickly for morning runs and step tracking is very accurate compared to my chest strap.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "5",
    slug: "modern-running-shoes",
    name: "Modern Running Shoes",
    brand: "Urban",
    category: "Fashion",
    categorySlug: "fashion",
    subCategory: "Shoes",
    subCategorySlug: "shoes",
    description:
      "Engineered with responsive dual-density cushioning and a breathable knit upper for daily road runs, gym sessions, and all-day urban walking.",
    features: [
      "Breathable engineered mesh upper",
      "Responsive foam midsole for impact absorption",
      "High-traction rubber outsole",
      "Lightweight 240g construction",
    ],
    price: 2199,
    oldPrice: 2999,
    rating: 4.7,
    reviews: 156,
    stock: 22,
    featured: false,
    createdAt: "2026-11-25",
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000&q=85",
      "https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=1000&q=85",
      "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=1000&q=85",
    ],
    colors: ["Crimson", "Black", "White"],
    sizes: ["7", "8", "9", "10", "11"],
    customerReviews: [
      {
        id: "r5-1",
        author: "Ananya Iyer",
        rating: 5,
        date: "2026-11-22",
        title: "Super bouncy and breathable",
        comment:
          "True to size and very supportive on 5K runs. Zero break-in time needed.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "6",
    slug: "polarized-everyday-sunglasses",
    name: "Polarized Everyday Sunglasses",
    brand: "Urban",
    category: "Accessories",
    categorySlug: "accessories",
    subCategory: "Eyewear",
    subCategorySlug: "eyewear",
    description:
      "Classic acetate frames paired with UV400 polarized lenses that cut harsh glare while keeping colors crisp and natural.",
    features: [
      "UV400 polarized anti-glare lenses",
      "Hand-finished lightweight acetate frame",
      "Spring hinges for a comfortable fit",
      "Includes protective hard case and microfiber cloth",
    ],
    price: 999,
    oldPrice: 1499,
    rating: 4.4,
    reviews: 54,
    stock: 40,
    featured: false,
    createdAt: "2026-10-28",
    images: [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=1000&q=85",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=1000&q=85",
    ],
    colors: ["Tortoise", "Matte Black"],
    sizes: ["Standard"],
    customerReviews: [
      {
        id: "r6-1",
        author: "Vikram Joshi",
        rating: 4,
        date: "2026-11-02",
        title: "Great glare reduction for driving",
        comment:
          "Lightweight on the nose bridge and the polarization makes afternoon driving much easier.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "7",
    slug: "leather-casual-shoes",
    name: "Leather Casual Sneakers",
    brand: "Classic",
    category: "Fashion",
    categorySlug: "fashion",
    subCategory: "Shoes",
    subCategorySlug: "shoes",
    description:
      "Clean low-top court sneakers made from supple full-grain leather with cushioned insoles that transition seamlessly from office casual to weekend outings.",
    features: [
      "Supple full-grain leather upper",
      "Cushioned OrthoLite-style footbed",
      "Stitched cupsole for long-term durability",
      "Waxed cotton tonal laces",
    ],
    price: 2799,
    oldPrice: 3599,
    rating: 4.6,
    reviews: 91,
    stock: 14,
    featured: true,
    createdAt: "2026-11-30",
    images: [
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=1000&q=85",
      "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=1000&q=85",
    ],
    colors: ["Tan", "White", "Espresso"],
    sizes: ["7", "8", "9", "10"],
    customerReviews: [
      {
        id: "r7-1",
        author: "Devika Menon",
        rating: 5,
        date: "2026-11-26",
        title: "Pairs effortlessly with chinos or denim",
        comment:
          "Very clean silhouette and soft leather right out of the box.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "8",
    slug: "wireless-mirrorless-camera",
    name: "Compact Mirrorless Camera",
    brand: "NOVA",
    category: "Electronics",
    categorySlug: "electronics",
    subCategory: "Cameras",
    subCategorySlug: "cameras",
    description:
      "Capture razor-sharp 24MP stills and 4K video with fast hybrid autofocus and instant Wi-Fi transfer straight to your phone or laptop.",
    features: [
      "24.2MP APS-C sensor with 4K 30fps video",
      "Fast eye-tracking hybrid autofocus",
      "Built-in Wi-Fi and Bluetooth transfer",
      "Articulating touchscreen for creators",
    ],
    price: 4999,
    oldPrice: 5999,
    rating: 4.8,
    reviews: 73,
    stock: 8,
    featured: false,
    createdAt: "2026-12-04",
    images: [
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1000&q=85",
      "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=1000&q=85",
    ],
    colors: ["Black", "Silver"],
    sizes: ["Body + 35mm Kit"],
    customerReviews: [
      {
        id: "r8-1",
        author: "Nikhil Deshmukh",
        rating: 5,
        date: "2026-12-03",
        title: "Compact powerhouse for travel",
        comment:
          "Fits in a small sling bag and produces crisp low-light photos without carrying heavy gear.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "9",
    slug: "mechanical-wireless-keyboard",
    name: "Compact Mechanical Keyboard",
    brand: "NOVA",
    category: "Electronics",
    categorySlug: "electronics",
    subCategory: "Laptops",
    subCategorySlug: "laptops",
    description:
      "A 75% hot-swappable wireless mechanical keyboard with aluminum frame, tactile switches, and multi-device Bluetooth pairing for Mac and Windows setups.",
    features: [
      "CNC aluminum top frame with PBT keycaps",
      "Connect up to 3 devices via Bluetooth or USB-C",
      "Hot-swappable tactile mechanical switches",
      "Warm white adjustable backlighting",
    ],
    price: 3499,
    oldPrice: 4499,
    rating: 4.9,
    reviews: 64,
    stock: 19,
    featured: true,
    createdAt: "2026-12-05",
    images: [
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1000&q=85",
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=1000&q=85",
    ],
    colors: ["Chalk White", "Slate Grey"],
    sizes: ["75% Compact"],
    customerReviews: [
      {
        id: "r9-1",
        author: "Tanya Kulkarni",
        rating: 5,
        date: "2026-12-04",
        title: "Typing feel is phenomenal",
        comment:
          "Clean desk aesthetic and effortless switching between my laptop and tablet.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "10",
    slug: "magnetic-wireless-charger",
    name: "Magnetic Fast Wireless Stand",
    brand: "SoundMax",
    category: "Electronics",
    categorySlug: "electronics",
    subCategory: "Mobile",
    subCategorySlug: "mobile",
    description:
      "Snap-on 15W magnetic wireless charging stand crafted from anodized aluminum to keep your phone upright and powered at your desk or nightstand.",
    features: [
      "15W Qi-certified magnetic fast charging",
      "Weighted anodized aluminum base",
      "Adjustable 45-degree viewing angle",
      "Includes braided USB-C power cable",
    ],
    price: 1299,
    oldPrice: 1799,
    rating: 4.5,
    reviews: 48,
    stock: 35,
    featured: false,
    createdAt: "2026-11-12",
    images: [
      "https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=1000&q=85",
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1000&q=85",
    ],
    colors: ["Silver", "Space Grey"],
    sizes: ["Standard"],
    customerReviews: [
      {
        id: "r10-1",
        author: "Arjun Patel",
        rating: 5,
        date: "2026-11-10",
        title: "Strong magnet and tidy desk look",
        comment: "Holds my phone firmly in portrait or landscape mode.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "11",
    slug: "tailored-cotton-overshirt",
    name: "Tailored Cotton Overshirt",
    brand: "Classic",
    category: "Fashion",
    categorySlug: "fashion",
    subCategory: "Clothing",
    subCategorySlug: "clothing",
    description:
      "Mid-weight organic cotton twill overshirt tailored for effortless layering over tees or knitwear throughout the year.",
    features: [
      "100% breathable organic cotton twill",
      "Relaxed structured fit with chest pockets",
      "Natural matte horn-style buttons",
      "Pre-washed for softness from day one",
    ],
    price: 1799,
    oldPrice: 2399,
    rating: 4.6,
    reviews: 42,
    stock: 27,
    featured: false,
    createdAt: "2026-11-19",
    images: [
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000&q=85",
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1000&q=85",
    ],
    colors: ["Sand", "Navy", "Charcoal"],
    sizes: ["S", "M", "L", "XL"],
    customerReviews: [
      {
        id: "r11-1",
        author: "Riya Chatterjee",
        rating: 5,
        date: "2026-11-14",
        title: "Great fabric weight",
        comment: "Easy to dress up or wear casually over a white tee.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "12",
    slug: "ceramic-minimalist-vase-set",
    name: "Ceramic Minimalist Vase Trio",
    brand: "NOVA",
    category: "Home & Living",
    categorySlug: "home-living",
    subCategory: "Home Decor",
    subCategorySlug: "decor",
    description:
      "Hand-glazed stoneware ceramic vases in soft matte neutrals designed to elevate bookshelves, dining tables, and sunlit window sills.",
    features: [
      "Set of 3 complementary sculptural heights",
      "Watertight matte-glazed stoneware",
      "Protective felt pads on every base",
      "Ideal for dried botanicals or fresh stems",
    ],
    price: 1599,
    oldPrice: 2199,
    rating: 4.8,
    reviews: 78,
    stock: 21,
    featured: true,
    createdAt: "2026-12-01",
    images: [
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000&q=85",
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1000&q=85",
    ],
    colors: ["Warm Ivory", "Stone Grey"],
    sizes: ["Set of 3"],
    customerReviews: [
      {
        id: "r12-1",
        author: "Sneha Gupta",
        rating: 5,
        date: "2026-11-29",
        title: "Instantly warmed up our living room",
        comment:
          "Matte finish looks artisanal and arrived securely cushioned.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "13",
    slug: "ambient-warm-desk-lamp",
    name: "Ambient Architectural Desk Lamp",
    brand: "NOVA",
    category: "Home & Living",
    categorySlug: "home-living",
    subCategory: "Lighting",
    subCategorySlug: "lighting",
    description:
      "Stepless dimmable LED desk lamp with a spun aluminum shade that casts warm, glare-free illumination across reading nooks and home offices.",
    features: [
      "Stepless touch dimming (2700K–4500K)",
      "Powder-coated spun aluminum body",
      "Flicker-free high-CRI LED module",
      "Weighted non-slip desktop base",
    ],
    price: 2299,
    oldPrice: 2999,
    rating: 4.7,
    reviews: 59,
    stock: 15,
    featured: false,
    createdAt: "2026-11-27",
    images: [
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=1000&q=85",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000&q=85",
    ],
    colors: ["Warm White", "Brushed Brass"],
    sizes: ["Standard"],
    customerReviews: [
      {
        id: "r13-1",
        author: "Kabir Sen",
        rating: 5,
        date: "2026-11-21",
        title: "Zero eye strain at night",
        comment:
          "Smooth dimmer dial and warm glow make evening reading so relaxing.",
        verifiedPurchase: false,
      },
    ],
  },
  {
    id: "14",
    slug: "slim-leather-card-wallet",
    name: "Slim Full-Grain Card Wallet",
    brand: "Classic",
    category: "Accessories",
    categorySlug: "accessories",
    subCategory: "Wallets",
    subCategorySlug: "wallets",
    description:
      "Hand-stitched full-grain leather bifold designed to carry up to 8 cards and folded bills while keeping your front pocket slim.",
    features: [
      "Vegetable-tanned full-grain leather",
      "RFID-shielded lining for card security",
      "Quick-access thumb slot for daily card",
      "Ages naturally with a rich patina",
    ],
    price: 1199,
    oldPrice: 1599,
    rating: 4.7,
    reviews: 84,
    stock: 32,
    featured: false,
    createdAt: "2026-12-03",
    images: [
      "https://images.unsplash.com/photo-1627123424574-724758594e93?w=1000&q=85",
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&q=85",
    ],
    colors: ["Cognac", "Black", "Espresso"],
    sizes: ["Slim"],
    customerReviews: [
      {
        id: "r14-1",
        author: "Manish Tiwari",
        rating: 5,
        date: "2026-12-01",
        title: "Compact and well stitched",
        comment: "Holds all my essential cards cleanly without pocket bulk.",
        verifiedPurchase: false,
      },
    ],
  },
];

export function getAllProducts(): Product[] {
  return products;
}

export function getProductById(id: string): Product | undefined {
  return products.find((item) => item.id === id || item.slug === id);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const sameCategory = products.filter(
    (item) => item.id !== product.id && item.categorySlug === product.categorySlug
  );
  const others = products.filter(
    (item) => item.id !== product.id && item.categorySlug !== product.categorySlug
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function getAllBrands(): string[] {
  return Array.from(new Set(products.map((item) => item.brand))).sort();
}

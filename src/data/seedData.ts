import type {
  GalleryCategory,
  GalleryItem,
  SalonSettings,
  ServiceCategory,
  ServiceItem,
  TestimonialItem,
} from '../types';

export const STUDIO_IMAGES = {
  heroBridal: '/src/assets/images/light_hero_bride_1796413775072.jpg',
  heroCosmetics: '/src/assets/images/light_hero_cosmetics_1796413774577.jpg',
  softGlam: '/src/assets/images/light_editorial_makeup_1796413775824.jpg',
  hairWaves: '/src/assets/images/light_editorial_hair_1796413777573.jpg',
  skincareSpa: '/src/assets/images/light_hero_cosmetics_1796413774577.jpg',
  nailsMehndi: '/src/assets/images/light_nails_mehndi_1796413778614.jpg',
  salonInterior: '/src/assets/images/light_salon_interior_1796413778917.jpg',
} as const;

const LEGACY_DARK_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/hero_bridal_campaign_1796411868913.jpg': STUDIO_IMAGES.heroBridal,
  '/src/assets/images/editorial_soft_glam_1796411868571.jpg': STUDIO_IMAGES.softGlam,
  '/src/assets/images/editorial_hair_waves_1796411869422.jpg': STUDIO_IMAGES.hairWaves,
  '/src/assets/images/editorial_skincare_spa_1796411871506.jpg': STUDIO_IMAGES.heroCosmetics,
  '/src/assets/images/editorial_nails_mehndi_1796411874002.jpg': STUDIO_IMAGES.nailsMehndi,
  '/src/assets/images/studio_luxury_interior_1796411872576.jpg': STUDIO_IMAGES.salonInterior,
};

/**
 * Seamlessly maps previously seeded dark preview image paths to the bright light-luxury
 * studio photography while preserving 100% of real admin-uploaded https:// URLs.
 */
export function mapLegacyStudioImage(url: string): string {
  return LEGACY_DARK_IMAGE_MAP[url] ?? url;
}

export const OFFICIAL_WHATSAPP_DISPLAY = '+92 323 9740512';
export const OFFICIAL_WHATSAPP_DIGITS = '923239740512';
export const OFFICIAL_WHATSAPP_URL = 'https://wa.me/923239740512';

export interface CategoryMeta {
  key: ServiceCategory;
  index: string;
  label: string;
  headline: string;
  summary: string;
  imageUrl?: string;
  imageAlt?: string;
  accentStyle: 'pink' | 'red' | 'orange';
}

export const SERVICE_CATEGORIES: CategoryMeta[] = [
  {
    key: 'MAKEUP',
    index: '01',
    label: 'Makeup',
    headline: 'Signature Bridal & Glam Artistry',
    summary:
      'Luminous skin preparation, high-definition sculpting, and long-wear formulations crafted for Pakistani wedding lighting and close-up photography.',
    imageUrl: STUDIO_IMAGES.softGlam,
    imageAlt: 'Signature Nikah and Walima soft glam portrait at Noor Makeover Studio',
    accentStyle: 'pink',
  },
  {
    key: 'HAIR',
    index: '02',
    label: 'Hair',
    headline: 'Couture Styling & Hair Restoration',
    summary:
      'From effortless Hollywood waves and dimensional balayage to deep restorative keratin and spa rituals for healthy, glossy movement.',
    imageUrl: STUDIO_IMAGES.hairWaves,
    imageAlt: 'Glossy sculpted Hollywood waves with subtle caramel highlights',
    accentStyle: 'orange',
  },
  {
    key: 'SKINCARE',
    index: '03',
    label: 'Skincare',
    headline: 'Clinical Glow & Sanctuary Facials',
    summary:
      'Calming deep-cleansing rituals, hydrating facials, and pre-bridal skin polishing tailored to reveal balanced, radiant glass skin.',
    imageUrl: STUDIO_IMAGES.skincareSpa,
    imageAlt: 'Luxury marble skincare sanctuary tray with glass serum bottle and quartz gua sha',
    accentStyle: 'red',
  },
  {
    key: 'GROOMING',
    index: '04',
    label: 'Grooming',
    headline: 'Precision Brows & Gentle Care',
    summary:
      'Meticulous, hygienic grooming services performed with soothing botanical care for crisp framing and silky smooth confidence.',
    accentStyle: 'pink',
  },
  {
    key: 'NAILS',
    index: '05',
    label: 'Nails',
    headline: 'Sculpted Nails & Bespoke Finishes',
    summary:
      'Glossy gel extensions, editorial nail art, and restorative spa manicures and pedicures crafted to complement every festive ensemble.',
    imageUrl: STUDIO_IMAGES.nailsMehndi,
    imageAlt: 'Bridal mehndi and glossy crimson-pink gold-leaf almond nail extensions',
    accentStyle: 'red',
  },
  {
    key: 'OTHER',
    index: '06',
    label: 'Other Services',
    headline: 'Mehndi Art & Complete Bridal Suites',
    summary:
      'Intricate bridal henna design, cohesive event preparation, and curated multi-day wedding packages tailored to your celebration calendar.',
    accentStyle: 'orange',
  },
];

export const GALLERY_CATEGORIES: ('All' | GalleryCategory)[] = [
  'All',
  'Bridal',
  'Makeup',
  'Hairstyles',
  'Nails & Mehndi',
  'Interior',
  'Transformations',
];

/**
 * Default salon settings — ONLY verified details are pre-populated.
 * Address, business hours, maps, and social links remain empty editable placeholders.
 */
export const DEFAULT_SALON_SETTINGS: SalonSettings = {
  brandName: 'Noor Makeover Studio',
  tagline: 'Where Beauty Becomes an Art.',
  whatsappNumber: OFFICIAL_WHATSAPP_DISPLAY,
  whatsappLink: OFFICIAL_WHATSAPP_URL,
  address: '',
  city: '',
  googleMapsEmbedUrl: '',
  googleMapsLink: '',
  businessHours: '',
  instagramUrl: '',
  facebookUrl: '',
  aboutHeading: 'The Art of Making You Feel Beautiful.',
  aboutDescription:
    'At Noor Makeover Studio, we believe beauty is an expression of confidence, individuality and elegance. Our mission is to make every woman feel special through professional beauty services and unforgettable transformations.',
};

/**
 * Complete catalog of 36 authentic Pakistani beauty salon services.
 * IMPORTANT: Prices are intentionally left blank (`priceLabel: ''`) so no
 * prices are invented; all prices are editable directly from the Admin Dashboard.
 */
export const DEFAULT_SERVICES: ServiceItem[] = [
  // MAKEUP (8)
  {
    id: 'bridal-makeup',
    title: 'Bridal Makeup',
    category: 'MAKEUP',
    description:
      'Full Baraat signature transformation with skin prep, HD base, custom eye work, precision lash placement, dupatta setting, and jewelry pinning.',
    priceLabel: '',
    duration: '3–4 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'engagement-makeup',
    title: 'Engagement Makeup',
    category: 'MAKEUP',
    description:
      'Romantic, refined glamour balanced for both daylight portraits and evening event lighting, customized to complement your outfit palette.',
    priceLabel: '',
    duration: '2–2.5 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'party-makeup',
    title: 'Party Makeup',
    category: 'MAKEUP',
    description:
      'Polished, expressive occasion makeup tailored for weddings, dholkis, formal dinners, and festive gatherings with lasting wear.',
    priceLabel: '',
    duration: '1.5 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'mehndi-makeup',
    title: 'Mehndi Makeup',
    category: 'MAKEUP',
    description:
      'Fresh, vibrant floral-era glow featuring warm golden accents, fluttery lashes, dewy cheeks, and rich luminous tones.',
    priceLabel: '',
    duration: '2 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'walima-makeup',
    title: 'Walima Makeup',
    category: 'MAKEUP',
    description:
      'Ethereal reception elegance pairing soft-focus glass skin, shimmering rose-champagne lids, and velvet mauve or berry lips.',
    priceLabel: '',
    duration: '2.5–3 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'hd-makeup',
    title: 'HD Makeup',
    category: 'MAKEUP',
    description:
      'Ultra-refined micro-diffused complexion finish engineered to look seamless to the naked eye and flawless under 4K cinema lenses.',
    priceLabel: '',
    duration: '2 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 6,
  },
  {
    id: 'soft-glam-makeup',
    title: 'Soft Glam Makeup',
    category: 'MAKEUP',
    description:
      'Modern diffused sculpting, feathered brows, warm blush draping, and hydrated glossy lips that celebrate your natural features.',
    priceLabel: '',
    duration: '1.5 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 7,
  },
  {
    id: 'nikah-makeup',
    title: 'Nikah Makeup',
    category: 'MAKEUP',
    description:
      'Graceful, timeless daytime radiance crafted for intimate ceremonies with serene pastel tones and delicate dupatta draping.',
    priceLabel: '',
    duration: '2 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 8,
  },

  // HAIR (9)
  {
    id: 'haircut',
    title: 'Haircut',
    category: 'HAIR',
    description:
      'Precision consultation cut tailored to your face shape, texture, and daily styling preference — from soft layers to sleek bobs.',
    priceLabel: '',
    duration: '45–60 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 9,
  },
  {
    id: 'hair-styling',
    title: 'Hair Styling',
    category: 'HAIR',
    description:
      'Bespoke bridal buns, structured chignons, textured braids, and red-carpet Hollywood waves with secure floral or passaa placement.',
    priceLabel: '',
    duration: '1–1.5 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 10,
  },
  {
    id: 'hair-coloring',
    title: 'Hair Coloring',
    category: 'HAIR',
    description:
      'Rich, luminous global color and root touch-ups formulated to maintain strand integrity, depth, and mirror-like shine.',
    priceLabel: '',
    duration: '2–3 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 11,
  },
  {
    id: 'hair-highlights',
    title: 'Hair Highlights',
    category: 'HAIR',
    description:
      'Sun-kissed balayage, babylights, and dimensional ribbons custom-toned to flatter warm and cool South Asian undertones.',
    priceLabel: '',
    duration: '3–4 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 12,
  },
  {
    id: 'hair-rebonding',
    title: 'Hair Rebonding',
    category: 'HAIR',
    description:
      'Sleek, pin-straight restructuring service with protective pre-care and neutralizing seal for effortless long-term manageability.',
    priceLabel: '',
    duration: '4–5 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 13,
  },
  {
    id: 'hair-smoothening',
    title: 'Hair Smoothening',
    category: 'HAIR',
    description:
      'Humidity-resistant frizz control that softens volume into fluid, natural-looking movement without losing healthy bounce.',
    priceLabel: '',
    duration: '3–4 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 14,
  },
  {
    id: 'hair-treatment',
    title: 'Hair Treatment',
    category: 'HAIR',
    description:
      'Targeted protein, keratin, and bond-repair infusions designed to revive color-treated, dry, or heat-stressed hair.',
    priceLabel: '',
    duration: '1–1.5 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 15,
  },
  {
    id: 'hair-spa',
    title: 'Hair Spa',
    category: 'HAIR',
    description:
      'Relaxing aromatic scalp massage paired with warm steam nourishment and deep conditioning mask for renewed vitality.',
    priceLabel: '',
    duration: '60 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 16,
  },
  {
    id: 'blow-dry',
    title: 'Blow Dry',
    category: 'HAIR',
    description:
      'Signature bouncy, silky, or sleek brush-finished blow dry using heat protectants for polished volume that lasts.',
    priceLabel: '',
    duration: '45 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 17,
  },

  // SKINCARE (7)
  {
    id: 'facial',
    title: 'Facial',
    category: 'SKINCARE',
    description:
      'Customized multi-step luxury facial combining gentle exfoliation, soothing massage, and replenishing mask therapy.',
    priceLabel: '',
    duration: '60–75 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 18,
  },
  {
    id: 'deep-cleansing',
    title: 'Deep Cleansing',
    category: 'SKINCARE',
    description:
      'Purifying treatment focused on unclogging congested pores, gentle steam extraction, and calming botanical balance.',
    priceLabel: '',
    duration: '60 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 19,
  },
  {
    id: 'hydra-facial',
    title: 'Hydra Facial',
    category: 'SKINCARE',
    description:
      'Intensive hydro-exfoliation and nutrient-rich serum infusion leaving skin visibly plumper, clearer, and instantly luminous.',
    priceLabel: '',
    duration: '75 min',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 20,
  },
  {
    id: 'whitening-facial',
    title: 'Whitening Facial',
    category: 'SKINCARE',
    description:
      'Brightening and tone-evening radiance ritual designed to minimize dullness and restore a fresh, even glow before events.',
    priceLabel: '',
    duration: '70 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 21,
  },
  {
    id: 'skin-polishing',
    title: 'Skin Polishing',
    category: 'SKINCARE',
    description:
      'Gentle smoothing polish for face, neck, or hands to buff away surface buildup and unveil velvety-soft luminosity.',
    priceLabel: '',
    duration: '40 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 22,
  },
  {
    id: 'face-cleanup',
    title: 'Face Cleanup',
    category: 'SKINCARE',
    description:
      'Express refreshing cleanse, mild scrub, toning, and hydrating veil ideal for routine maintenance between full facials.',
    priceLabel: '',
    duration: '35 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 23,
  },
  {
    id: 'acne-care',
    title: 'Acne Care',
    category: 'SKINCARE',
    description:
      'Gentle clarifying and barrier-soothing protocol tailored for blemish-prone, reactive, or oily skin types.',
    priceLabel: '',
    duration: '60 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 24,
  },

  // GROOMING (5)
  {
    id: 'threading',
    title: 'Threading',
    category: 'GROOMING',
    description:
      'Clean, precise facial threading performed with fresh cotton thread and calming post-service rose cooling gel.',
    priceLabel: '',
    duration: '15–20 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 25,
  },
  {
    id: 'waxing',
    title: 'Waxing',
    category: 'GROOMING',
    description:
      'Hygienic single-use waxing for arms, legs, or targeted areas using gentle skin-conditioning wax formulations.',
    priceLabel: '',
    duration: '30–45 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 26,
  },
  {
    id: 'eyebrow-shaping',
    title: 'Eyebrow Shaping',
    category: 'GROOMING',
    description:
      'Architectural brow mapping and shaping tailored to balance eye symmetry while preserving natural fullness.',
    priceLabel: '',
    duration: '15 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 27,
  },
  {
    id: 'upper-lips',
    title: 'Upper Lips',
    category: 'GROOMING',
    description:
      'Quick, gentle precision hair removal via threading or sensitive-skin wax with soothing botanical finish.',
    priceLabel: '',
    duration: '10 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 28,
  },
  {
    id: 'full-body-waxing',
    title: 'Full Body Waxing',
    category: 'GROOMING',
    description:
      'Comprehensive private-suite waxing session adhering to strict salon hygiene standards, finished with calming oil.',
    priceLabel: '',
    duration: '75–90 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 29,
  },

  // NAILS (4)
  {
    id: 'manicure',
    title: 'Manicure',
    category: 'NAILS',
    description:
      'Warm soak, refined cuticle care, gentle exfoliation, relaxing hand massage, nail shaping, and glossy polish finish.',
    priceLabel: '',
    duration: '45 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 30,
  },
  {
    id: 'pedicure',
    title: 'Pedicure',
    category: 'NAILS',
    description:
      'Restorative aromatic foot soak, heel smoothing, cuticle grooming, deep hydration massage, and crisp polish application.',
    priceLabel: '',
    duration: '60 min',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 31,
  },
  {
    id: 'nail-art',
    title: 'Nail Art',
    category: 'NAILS',
    description:
      'Custom French tips, chrome glaze, gold-foil bridal accents, floral motifs, and minimalist editorial nail detailing.',
    priceLabel: '',
    duration: '45–60 min',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 32,
  },
  {
    id: 'nail-extensions',
    title: 'Nail Extensions',
    category: 'NAILS',
    description:
      'Lightweight, natural-contour acrylic or gel extensions sculpted to almond, coffin, stiletto, or square silhouettes.',
    priceLabel: '',
    duration: '1.5–2 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 33,
  },

  // OTHER SERVICES (3)
  {
    id: 'mehndi-designs',
    title: 'Mehndi Designs',
    category: 'OTHER',
    description:
      'Fine, intricate bridal, Arabic, floral, and minimalist henna patterns applied with rich-staining natural mehndi cones.',
    priceLabel: '',
    duration: '1–3 hrs',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 34,
  },
  {
    id: 'party-preparation',
    title: 'Party Preparation',
    category: 'OTHER',
    description:
      'Complete occasion dressing package pairing party makeup, signature hair styling, nail polish refresh, and outfit pinning.',
    priceLabel: '',
    duration: '2.5 hrs',
    imageUrl: '',
    featured: false,
    isActive: true,
    sortOrder: 35,
  },
  {
    id: 'complete-bridal-packages',
    title: 'Complete Bridal Packages',
    category: 'OTHER',
    description:
      'Bespoke multi-event journeys combining pre-bridal skincare, grooming, nails, mehndi, and Nikah, Baraat, and Walima makeovers.',
    priceLabel: '',
    duration: 'Custom schedule',
    imageUrl: '',
    featured: true,
    isActive: true,
    sortOrder: 36,
  },
];

/**
 * 6 UNIQUE studio gallery items — zero duplicated photographs!
 * Admin can upload real salon photography & Before/After pairs in the Admin Dashboard.
 */
export const DEFAULT_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-crimson-baraat',
    title: 'Blush & Champagne Bridal',
    category: 'Bridal',
    caption:
      'Luminous glass skin, glossy rose-coral lips, and delicate kundan-and-pearl framing draped in pale blush organza.',
    imageUrl: STUDIO_IMAGES.heroBridal,
    beforeImageUrl: '',
    isBeforeAfter: false,
    isDemo: true,
    isPublished: true,
    aspectRatio: 'portrait',
    sortOrder: 1,
  },
  {
    id: 'gal-studio-atelier',
    title: 'The Noor Styling Suite',
    category: 'Interior',
    caption:
      'Sunlit fluted travertine walls, arched brushed champagne mirrors, and plush blush-rose velvet styling chairs.',
    imageUrl: STUDIO_IMAGES.salonInterior,
    beforeImageUrl: '',
    isBeforeAfter: false,
    isDemo: true,
    isPublished: true,
    aspectRatio: 'landscape',
    sortOrder: 2,
  },
  {
    id: 'gal-nikah-soft-glam',
    title: 'Radiant Nikah Soft Glam',
    category: 'Makeup',
    caption:
      'Airy daytime radiance with rose-flushed cheeks, softly feathered natural brows, and glossy coral-rose lips.',
    imageUrl: STUDIO_IMAGES.softGlam,
    beforeImageUrl: '',
    isBeforeAfter: false,
    isDemo: true,
    isPublished: true,
    aspectRatio: 'portrait',
    sortOrder: 3,
  },
  {
    id: 'gal-bridal-henna-nails',
    title: 'Bridal Mehndi & Rose-Gold Nails',
    category: 'Nails & Mehndi',
    caption:
      'Fine bridal henna lace paired with glossy almond blush-pink and champagne-shimmer gel nail extensions.',
    imageUrl: STUDIO_IMAGES.nailsMehndi,
    beforeImageUrl: '',
    isBeforeAfter: false,
    isDemo: true,
    isPublished: true,
    aspectRatio: 'landscape',
    sortOrder: 4,
  },
  {
    id: 'gal-hollywood-waves',
    title: 'Honey-Champagne Waves',
    category: 'Hairstyles',
    caption:
      'Voluminous glossy chestnut Hollywood waves with warm honey-champagne balayage and pearl-gold pins.',
    imageUrl: STUDIO_IMAGES.hairWaves,
    beforeImageUrl: '',
    isBeforeAfter: false,
    isDemo: true,
    isPublished: true,
    aspectRatio: 'portrait',
    sortOrder: 5,
  },
  {
    id: 'gal-skincare-ritual',
    title: 'Signature Beauty Rituals',
    category: 'Transformations',
    caption:
      'Curated luxury formulations on travertine stone — upload real client before-and-after pairs inside Admin Studio.',
    imageUrl: STUDIO_IMAGES.heroCosmetics,
    beforeImageUrl: '',
    isBeforeAfter: false,
    isDemo: true,
    isPublished: true,
    aspectRatio: 'landscape',
    sortOrder: 6,
  },
];

/**
 * Sample placeholder testimonials — clearly flagged `isDemo: true`
 * and rendered with transparent demo labeling until real reviews are added.
 */
export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'rev-demo-1',
    clientName: 'Ayesha K.',
    serviceName: 'Bridal Makeup',
    quote:
      'My Baraat look felt effortlessly lightweight yet photographed beautifully from every angle all evening. The calm, private bridal atmosphere made getting ready unforgettable.',
    rating: 5,
    isDemo: true,
    isPublished: true,
  },
  {
    id: 'rev-demo-2',
    clientName: 'Maham R.',
    serviceName: 'Walima Makeup & Hair Styling',
    quote:
      'They listened carefully to my request for soft glass skin instead of a heavy base. The sculpted waves stayed intact through the entire reception.',
    rating: 5,
    isDemo: true,
    isPublished: true,
  },
  {
    id: 'rev-demo-3',
    clientName: 'Hira S.',
    serviceName: 'Hydra Facial & Skincare',
    quote:
      'Everything felt impeccably hygienic and unhurried. My skin looked noticeably brighter and hydrated ahead of my sister’s wedding events.',
    rating: 5,
    isDemo: true,
    isPublished: true,
  },
  {
    id: 'rev-demo-4',
    clientName: 'Zainab T.',
    serviceName: 'Nail Extensions & Mehndi Designs',
    quote:
      'The almond gel extensions matched my festive dupatta seamlessly and the henna detailing was remarkably fine and neat.',
    rating: 5,
    isDemo: true,
    isPublished: true,
  },
];

export const WHY_CHOOSE_US_PILLARS = [
  {
    number: '01',
    title: 'Professional Beauty Services',
    description:
      'Refined artistry across bridal makeup, hair couture, skincare, grooming, nails, and mehndi — executed with curated luxury products and modern technique.',
  },
  {
    number: '02',
    title: 'Personalized Attention',
    description:
      'Every appointment begins with understanding your skin tone, undertones, outfit, and personal comfort so your transformation feels unmistakably you.',
  },
  {
    number: '03',
    title: 'Elegant Beauty Experience',
    description:
      'Step into a serene, contemporary environment designed to turn wedding prep and routine self-care into an indulgent moment of calm.',
  },
  {
    number: '04',
    title: 'Hygiene and Care',
    description:
      'Strict sanitization of brushes, tools, and styling stations, single-use disposables where required, and skin-respecting preparation on every client.',
  },
  {
    number: '05',
    title: 'Bridal Makeup Expertise',
    description:
      'Deep familiarity with Pakistani bridal aesthetics — from serene daytime Nikah radiance to luminous Baraat grandeur and modern Walima soft glam.',
  },
  {
    number: '06',
    title: 'Customer Satisfaction',
    description:
      'Clear communication from your first WhatsApp message to final dupatta pinning, ensuring you step out feeling confident, poised, and celebrated.',
  },
] as const;

// ──────────────────────────────────────────────────────────────────────────
// Content-block model (the "components → blocks → templates" architecture).
//
// The portal is moving away from treating a rendered section AS its content.
// Instead:
//
//   Component   — a typed schema. "Amenity" = { image, title, description,
//                 ctaLabel, ctaUrl }. Defines the shape, not the content.
//   ContentBlock— a concrete, named, reusable instance of a Component
//                 (e.g. "Salt — Coastal Cuisine"). The single source of truth
//                 for that piece of content.
//   Template    — a composition that holds *references* to content blocks. It
//                 owns no content of its own. A template can have multiple
//                 versions (Default, RC Club, Family…), each a list of refs.
//
// Because a template stores references (by id), a block lives in exactly one
// place. Edit "Pre-Arrival Body" once and every template version that
// references it re-renders. Behaviour is strictly global — to make one
// template differ, point its reference at a *different* block.
// ──────────────────────────────────────────────────────────────────────────

// ── Components (schemas) ────────────────────────────────────────────────────

export const COMPONENTS = {
  hero: {
    id: 'hero',
    name: 'Hero',
    blurb: 'A full-width header image with an eyebrow and title.',
    fields: [
      { key: 'image', label: 'Image', type: 'image' },
      { key: 'eyebrow', label: 'Eyebrow', type: 'text' },
      { key: 'title', label: 'Title', type: 'text' },
    ],
  },
  'body-copy': {
    id: 'body-copy',
    name: 'Body Copy',
    blurb: 'A block of rich letter copy — the welcome message.',
    fields: [{ key: 'text', label: 'Body', type: 'longtext' }],
  },
  amenity: {
    id: 'amenity',
    name: 'Amenity',
    blurb: 'A single amenity: image, title, description, and a call to action.',
    fields: [
      { key: 'image', label: 'Image', type: 'image' },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'description', label: 'Description', type: 'longtext' },
      { key: 'ctaLabel', label: 'CTA Label', type: 'text' },
      { key: 'ctaUrl', label: 'CTA URL', type: 'url' },
    ],
  },
  image: {
    id: 'image',
    name: 'Image',
    blurb: 'A standalone image with an optional caption — sourced from your website.',
    fields: [
      { key: 'image', label: 'Image', type: 'image' },
      { key: 'caption', label: 'Caption', type: 'text' },
      { key: 'alt', label: 'Alt text', type: 'text' },
    ],
  },
};

// Order components appear in the library.
export const COMPONENT_ORDER = ['amenity', 'hero', 'body-copy', 'image'];

// ── Tag taxonomy ────────────────────────────────────────────────────────────
// Tags live on blocks; template versions consume/filter by them.
// Two groups: audience segments and content type.

export const BLOCK_TAGS = [
  // Audience
  'beach', 'couples', 'family', 'rc-club', 'repeat-guest',
  // Content type
  'club', 'dining', 'holiday', 'outdoor', 'pool', 'seasonal', 'spa', 'wellness',
];

// ── Content blocks (instances) — seeded from the existing email content ─────

const RAW_BLOCKS = [
  // Heroes
  {
    id: 'hero-default',
    componentId: 'hero',
    name: 'Default Welcome Hero',
    tags: [],
    values: {
      image: '/images/library/beach-deck.png',
      eyebrow: 'YOUR ARRIVAL · OCEANFRONT RESORT',
      title: 'Welcome to The Ritz-Carlton, Amelia Island',
    },
  },
  {
    id: 'hero-rc-club',
    componentId: 'hero',
    name: 'RC Club Welcome Hero',
    tags: ['rc-club', 'club'],
    values: {
      image: '/images/library/ocean-pool.png',
      eyebrow: 'CLUB LEVEL · YOUR PRIVATE RETREAT',
      title: 'Welcome to The Ritz-Carlton Club, Amelia Island',
    },
  },

  // Body copy
  {
    id: 'body-default',
    componentId: 'body-copy',
    name: 'Pre-Arrival Body Copy',
    tags: [],
    values: {
      text: `Dear [Guest Name],

We are honored that you have chosen The Ritz-Carlton, Amelia Island for your upcoming stay. From the moment you cross the marsh and pass through our gates, our team is dedicated to anticipating every comfort.

Your oceanfront accommodation has been reserved for your arrival. Should you wish to share any preferences in advance — a preferred pillow, a quiet table at Salt — please simply reply to this note.

With warmest regards,
Your Guest Relations Team`,
    },
  },
  {
    id: 'body-rc-club',
    componentId: 'body-copy',
    name: 'RC Club Body Copy',
    tags: ['rc-club', 'club'],
    values: {
      text: `Dear [Guest Name],

It is our privilege to welcome you back to The Ritz-Carlton Club, Amelia Island. Your Club Concierge, Beatriz, will be your single point of contact throughout your stay.

Upon arrival, please proceed directly to the Club Lounge on the seventh floor, where your room key, a glass of Veuve Clicquot, and our afternoon canapé presentation will be ready for you.

At your service,
Your Guest Relations Team`,
    },
  },

  // Amenities — the richest example: image + title + description + CTA + URL
  {
    id: 'amenity-spa',
    componentId: 'amenity',
    name: 'Coastal Spa Ritual',
    tags: ['spa', 'wellness', 'couples'],
    values: {
      image: '/images/amenities/spa.png',
      title: 'Coastal Spa Ritual',
      description:
        'A 60-minute restorative treatment inspired by the salt and citrus of the Lowcountry.',
      ctaLabel: 'Reserve a Treatment',
      ctaUrl: 'https://www.ritzcarlton.com/ameliaisland/spa',
    },
  },
  {
    id: 'amenity-beach-walk',
    componentId: 'amenity',
    name: 'Sunrise Beach Walk',
    tags: ['beach', 'outdoor', 'family'],
    values: {
      image: '/images/library/beach-deck.png',
      title: 'Sunrise Beach Walk',
      description:
        'Join our naturalist for a guided shoreline walk along three miles of unspoiled Atlantic beach.',
      ctaLabel: 'Learn More',
      ctaUrl: 'https://www.ritzcarlton.com/ameliaisland/experiences',
    },
  },
  {
    id: 'amenity-salt',
    componentId: 'amenity',
    name: 'Salt — Coastal Cuisine',
    tags: ['dining', 'couples'],
    values: {
      image: '/images/amenities/michelin-dining.png',
      title: 'Salt — Coastal Cuisine',
      description:
        'Our AAA Five Diamond restaurant featuring locally-sourced seafood and our signature salt collection.',
      ctaLabel: 'Reserve a Table',
      ctaUrl: 'https://www.ritzcarlton.com/ameliaisland/dining/salt',
    },
  },
  {
    id: 'amenity-pool',
    componentId: 'amenity',
    name: 'Seasonal Pool Enhancements',
    tags: ['pool', 'outdoor', 'family'],
    values: {
      image: '/images/amenities/seasonal-pool.png',
      title: 'Seasonal Pool Enhancements',
      description:
        'Enjoy our redesigned oceanfront pool deck with private cabanas and an elevated poolside menu.',
      ctaLabel: 'Plan Your Day',
      ctaUrl: 'https://www.ritzcarlton.com/ameliaisland/pool',
    },
  },
  {
    id: 'amenity-christmas-tree',
    componentId: 'amenity',
    name: 'Angel Christmas Tree',
    tags: ['seasonal', 'holiday'],
    values: {
      image: '/images/amenities/angel-christmas-tree.png',
      title: 'Angel Christmas Tree',
      description:
        'Experience our beloved holiday tree lighting, a cherished Amelia Island tradition each winter.',
      ctaLabel: 'See the Schedule',
      ctaUrl: 'https://www.ritzcarlton.com/ameliaisland/holidays',
    },
  },
  {
    id: 'amenity-rooftop',
    componentId: 'amenity',
    name: 'Rooftop Terrace & Bar',
    tags: ['dining', 'couples', 'repeat-guest'],
    values: {
      image: '/images/amenities/rooftop-terrace.png',
      title: 'Rooftop Terrace & Bar',
      description:
        'Ascend to handcrafted cocktails and panoramic coastal views as the evening unfolds.',
      ctaLabel: 'Learn More',
      ctaUrl: 'https://www.ritzcarlton.com/ameliaisland/dining/rooftop',
    },
  },
  {
    id: 'amenity-club-lounge',
    componentId: 'amenity',
    name: 'Club Lounge Access',
    tags: ['rc-club', 'club'],
    values: {
      image: '/images/library/bar-cocktail.png',
      title: 'Club Lounge Access',
      description:
        'Five daily culinary presentations and dedicated concierge service, reserved for Club guests.',
      ctaLabel: 'Discover the Club',
      ctaUrl: 'https://www.ritzcarlton.com/ameliaisland/club',
    },
  },

  // Image blocks — standalone images sourced from the property website.
  {
    id: 'image-ocean-pool',
    componentId: 'image',
    name: 'Oceanfront Pool',
    tags: ['pool', 'outdoor'],
    values: {
      image: '/images/library/ocean-pool.png',
      caption: 'Oceanfront pool overlooking the Atlantic',
      alt: 'Infinity pool at dusk facing the ocean',
    },
  },
  {
    id: 'image-beach-deck',
    componentId: 'image',
    name: 'Sunrise Beach Deck',
    tags: ['beach', 'outdoor'],
    values: {
      image: '/images/library/beach-deck.png',
      caption: 'Private boardwalk to the shoreline',
      alt: 'Wooden beach deck leading to the ocean',
    },
  },
];

// Category is a secondary facet on Amenity blocks (it survives from the old
// Dining / Property Features / Experiences grouping as a *filter*, not the
// page's primary structure). Kept as a lookup so the seed objects stay lean.
const AMENITY_CATEGORY = {
  'amenity-spa': 'Experiences',
  'amenity-beach-walk': 'Experiences',
  'amenity-salt': 'Dining',
  'amenity-pool': 'Property Features',
  'amenity-christmas-tree': 'Experiences',
  'amenity-rooftop': 'Dining',
  'amenity-club-lounge': 'Dining',
};

export const AMENITY_CATEGORIES = ['Dining', 'Property Features', 'Experiences'];

// Seed shape consumed by the store: a map keyed by block id.
export const SEED_BLOCKS = RAW_BLOCKS.reduce((acc, b) => {
  acc[b.id] = AMENITY_CATEGORY[b.id] ? { ...b, category: AMENITY_CATEGORY[b.id] } : b;
  return acc;
}, {});

// ── Templates (compositions of references) ──────────────────────────────────
//
// Note the deliberate sharing: `body-default` is referenced by four versions
// across two templates, and `amenity-spa` / `amenity-salt` appear in both the
// email and the travel-planner form. Editing one of those blocks once updates
// every version below — that's the propagation the model is built to prove.

export const TEMPLATES = [
  {
    id: 'pre-arrival-email',
    name: 'Pre-Arrival Email',
    kind: 'email',
    versions: [
      {
        id: 'default',
        name: 'Default',
        blockRefs: ['hero-default', 'body-default', 'amenity-spa', 'amenity-beach-walk', 'amenity-salt'],
      },
      {
        id: 'rc-club',
        name: 'RC Club',
        blockRefs: ['hero-rc-club', 'body-rc-club', 'amenity-pool', 'amenity-rooftop', 'amenity-club-lounge'],
      },
      {
        id: 'family',
        name: 'Family',
        blockRefs: ['hero-default', 'body-default', 'amenity-pool', 'amenity-beach-walk'],
      },
      {
        id: 'repeat-guest',
        name: 'Repeat Guest',
        blockRefs: ['hero-default', 'body-default', 'amenity-salt', 'amenity-rooftop'],
      },
    ],
  },
  {
    id: 'travel-planner',
    name: 'Travel Planner Form',
    kind: 'form',
    versions: [
      {
        id: 'default',
        name: 'Default',
        blockRefs: ['body-default', 'amenity-spa', 'amenity-salt'],
      },
    ],
  },
  {
    id: 'hotel-website',
    name: 'Hotel Website',
    kind: 'website',
    versions: [
      {
        id: 'default',
        name: 'Default',
        blockRefs: ['hero-default', 'body-default', 'amenity-spa', 'amenity-pool', 'amenity-rooftop'],
      },
    ],
  },
  {
    id: 'guest-room-tv',
    name: 'Guest Room Entertainment',
    kind: 'irtv',
    versions: [
      {
        id: 'default',
        name: 'Default',
        blockRefs: ['amenity-spa', 'amenity-salt', 'amenity-club-lounge'],
      },
    ],
  },
];

// Which template kinds exist (used for labels / icons).
export const TEMPLATE_KIND = {
  email: { label: 'Email', tint: '#E8F3FF', color: '#1473E6' },
  form: { label: 'Form', tint: '#E6F4EA', color: '#2D9D44' },
  website: { label: 'Website', tint: '#F3EEFB', color: '#7B3FE4' },
  irtv: { label: 'Guest Room TV', tint: '#FDEEE6', color: '#D9622B' },
};

export function getComponent(componentId) {
  return COMPONENTS[componentId];
}

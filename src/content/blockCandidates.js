// Faux "AI read your website and found these" results for the Create-New flows.
//
// Mirrors the amenity-discovery model (amenityStore): the AI sweeps the property
// site and returns on-brand candidates with a brand-match confidence the user can
// review before anything is saved. Text candidates become Body Copy blocks; image
// candidates become Image blocks. Deterministic so the prototype is stable.

export const PROPERTY_URL =
  'https://www.ritzcarlton.com/en/hotels/jaxam-the-ritz-carlton-amelia-island/overview/';

// ── Text candidates (→ Body Copy blocks) ───────────────────────────────────
// "Concierge Sign-Off" is the marquee best-match: completing the flow creates it.
export const TEXT_CANDIDATES = [
  {
    key: 'concierge-signoff',
    name: 'Concierge Sign-Off',
    source: '/club/',
    bestMatch: true,
    brandMatch: 96,
    text: `Warm regards,

Beatriz Almeida
Club Concierge
The Ritz-Carlton, Amelia Island
+1 (904) 277-1100`,
  },
  {
    key: 'welcome-note',
    name: 'Pre-Arrival Welcome',
    source: '/overview/',
    brandMatch: 91,
    text: `Dear [Guest Name],

We are honored to welcome you to The Ritz-Carlton, Amelia Island. From the moment you cross the marsh and pass through our gates, our team is dedicated to anticipating your every comfort.`,
  },
  {
    key: 'dining-invite',
    name: 'Dining Invitation',
    source: '/dining/salt/',
    brandMatch: 88,
    text: `Allow us to reserve a table at Salt, our AAA Five Diamond restaurant, where Chef Okan reimagines the salt and citrus of the Lowcountry. Simply reply to let us know your preferred evening.`,
  },
  {
    key: 'turndown-note',
    name: 'Evening Turndown Note',
    source: '/rooms-suites/',
    brandMatch: 81,
    text: `As the evening settles over the Atlantic, we have prepared your room for a restful night. Should you desire anything at all, your concierge is but a moment away.`,
  },
];

// ── Image candidates (→ Image blocks) ───────────────────────────────────────
export const IMAGE_CANDIDATES = [
  {
    key: 'ocean-pool',
    name: 'Oceanfront Pool',
    source: '/photo-gallery/',
    bestMatch: true,
    brandMatch: 95,
    image: '/images/library/ocean-pool.png',
    caption: 'Oceanfront pool overlooking the Atlantic',
    alt: 'Infinity pool at dusk facing the ocean',
  },
  {
    key: 'beach-deck',
    name: 'Sunrise Beach Deck',
    source: '/photo-gallery/',
    brandMatch: 92,
    image: '/images/library/beach-deck.png',
    caption: 'Private boardwalk to the shoreline',
    alt: 'Wooden beach deck leading to the ocean',
  },
  {
    key: 'rooftop',
    name: 'Rooftop Terrace at Dusk',
    source: '/dining/',
    brandMatch: 90,
    image: '/images/amenities/rooftop-terrace.png',
    caption: 'Coastal cocktails with panoramic views',
    alt: 'Rooftop terrace bar at sunset',
  },
  {
    key: 'spa',
    name: 'Coastal Spa Sanctuary',
    source: '/spa/',
    brandMatch: 88,
    image: '/images/amenities/spa.png',
    caption: 'A sanctuary of Lowcountry-inspired rituals',
    alt: 'Serene spa treatment room',
  },
  {
    key: 'cabanas',
    name: 'Beach Cabanas',
    source: '/photo-gallery/',
    brandMatch: 85,
    image: '/images/library/pool-cabanas.png',
    caption: 'Private beachfront cabanas',
    alt: 'White cabanas along the beach',
  },
  {
    key: 'bar-cocktail',
    name: 'Lobby Bar Craft Cocktail',
    source: '/dining/lobby-bar/',
    brandMatch: 83,
    image: '/images/library/bar-cocktail.png',
    caption: 'Specialty cocktails in the Lobby Bar',
    alt: 'Craft cocktail on a bar',
  },
];

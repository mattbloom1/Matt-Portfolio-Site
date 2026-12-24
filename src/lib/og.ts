/** Share card (1200x630), with the five home stamps along its top. Raise the ?v= when it changes, since apps and sites that show it keep their copy. Listed explicitly because the per-route metadata in page.tsx replaces the file-based image. */
export const OG_IMAGE = { url: '/opengraph-image.png?v=2', width: 1200, height: 630, alt: 'Matthew Bloomfield, Creative Technologist & Designer' };

/** Projects with their own share card at public/og/<slug>.jpg (1200x630, cropped from the project's own pictures). */
const CARDS = new Set([
  'gearbook', 'le-reve', 'casa-avenida', 'the-edge-delray', '619-bradley', 'pictorial-symbols', 'reseller-ledger', 'gvc-team', 'gvc-workspace', 'client-portfolio',
  'nyc-real-talk', 'gvc-brand-motion', 'essays-in-bloom', 'cms-control', 'eurovan', 'trimble', 'cu-skate-forge', 'bloc-cnc', 'topomaps', 'climbsmart-hangboard', 'docuease', 'bloom-coffee-table', 'skate-rings', 'warped-cube',
]);
export const ogImage = (path: string[], title: string) =>
  path.length === 2 && CARDS.has(path[1]) ? { url: `/og/${path[1]}.jpg`, width: 1200, height: 630, alt: title } : OG_IMAGE;

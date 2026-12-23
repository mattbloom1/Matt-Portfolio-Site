import type { Craft, Experience, PhotoSeries, PosterSet, Project } from './content';
import photoManifest from './photography.json';

/**
 * Content supplied by Matt (verbatim). Used until the Sanity dataset has entries.
 * Entries with only a title are real list items whose details/media are still to come.
 */
export const BIO_SHORT = [
  'Currently, I work with the GVC team at Douglas Elliman as a full-time graphic designer. I am a Creative Technology and Design BS graduate from the University of Colorado Boulder, with a minor in Computer Science that allows me to approach problems with a technical view. Previously, I worked at Trimble designing people-focused solutions for Business Systems and Change Management.',
  'I bring a dynamic approach to my pursuits and am looking to gain industry experience in software, hardware, and infrastructure. I have the passion and experience to create tools, techniques, and technologies that shape how people interact with and relate to the world.',
  'Most of my work sits between design and engineering: websites, branding, CAD and fabrication, and the systems that hold them together. Outside the studio, I have taught climbing, volunteered on the slopes with Ignite Adaptive Sports, and shot film.',
];

export const BIO_LONG = [
  'I’m Matt — a Creative Technology & Design graduate from the University of Colorado Boulder with a minor in Computer Science. I approach every project at the intersection of design and engineering, blending visual storytelling with technical execution. Whether I’m building digital experiences, prototyping physical products, or exploring new fabrication methods, I’m driven by the idea that thoughtful design can shape how people interact with the world around them.',
  'By day, I work as a graphic designer with the GVC team at Douglas Elliman, creating polished visual systems and marketing materials. Previously, I worked at Trimble designing people-focused solutions for Business Systems and Change Management. Across roles — from web developer to climbing instructor to associate project manager — I’ve learned how to think structurally, communicate clearly, and build with intention.',
  'Crafting and creating is at the core of who I am. I’m drawn to projects that bridge digital and physical spaces — CAD, fabrication, branding, systems thinking, and interaction design. I care deeply about making tools and experiences that are not only functional, but meaningful.',
];

export const EDUCATION = { year: '’25', school: 'University of Colorado Boulder', detail: 'Creative Technology and Design BS | Computer Science Minor' };
export const FUN_NOTE = 'Owner of a 2003 Eurovan!';

export const SEED_EXPERIENCE: Experience[] = [
  { organization: 'GVC', role: 'Creative Design Assistant', startDate: 'August 2025', endDate: 'Present', description: 'Half of a two-person design team (with Ilin Graves) for the Gasdaska Verdiglione Conlon Team at Douglas Elliman, which serves New York, New Jersey and Florida. Designs print and digital marketing for new developments, including websites, brochures, floor plans, events, ads and motion, 3D models, and internal tools such as GVC Workspace.' },
  { organization: 'GearBook, Boulder, CO', role: 'Co-founder & CMO', startDate: 'May 2025', endDate: 'Present', description: 'Co-founded an affiliate gear catalog for outdoor professionals with Luke Wong. Handles design, development, content, marketing, partner integrations and the legal side, and has signed up 26 members so far.' },
  { organization: 'Trimble', role: 'Business Systems Management & Design', startDate: 'May 2025', endDate: 'August 2025', description: 'Created intranet pages for the DevOps, Change Management and Business Systems teams, and wrote posts that kept stakeholders up to date on Trimble’s software development cycle. Designed a brand identity for the Business Systems team, including a logo, marketing assets and a voice.' },
  { organization: 'Environmental Center, University of Colorado Boulder', role: 'Graphic Designer', startDate: 'May 2022', endDate: 'August 2025', description: 'Designed social posts promoting sustainability and an eco-conscious mindset across the campus community. Grew engagement by 10% and helped build the largest audience the account has had in its ten years, reaching 52,886 people in a single month.' },
  { organization: 'millerBlaker, Bronx, NY', role: 'Associate Project Manager & Intern on Engineering Team', startDate: 'May 2024', endDate: 'August 2024', description: 'Worked through the full architectural millwork workflow: client relations, drafting, engineering, estimating and in-house fabrication. Contributed to high-profile projects including Google team pods, Morgan Stanley and L’Oréal.' },
  { organization: 'Free Float Media LLC, Boulder, CO', role: 'Web Developer', startDate: 'May 2023', endDate: 'October 2023', description: 'Strengthened brand recognition and cohesion for Free Float Media across several websites and social channels, and reviewed and improved digital design and layout.' },
  { organization: 'Gravity Vault Indoor Rock Climbing, Upper Saddle River, NJ', role: 'Instructor', startDate: 'May 2022', endDate: 'August 2023' },
  { organization: 'Woodward Camps, Woodward, PA', role: 'Recreational Staff', startDate: 'May 2021', endDate: 'August 2022' },
  { organization: 'Ignite Adaptive Sports', role: 'Pro Bono Graphic Design & Event Marketing, On-Snow Volunteer', startDate: 'May 2026', endDate: 'Present', description: 'Unpaid design and event marketing work for a nonprofit that opens up snowsports to athletes of all ages, disabilities and financial circumstances at Eldora Mountain Resort, plus on-snow volunteering that supports athletes in their lessons.' },
];

const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH || ''}${path}`;
export const PROFILE_PHOTO = { src: asset('/about/profile.webp'), alt: 'Portrait of Matt in front of a rock wall' };

const p = (title: string, group: string, extra: Partial<Project> = {}): Project => ({ title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), disciplines: [group], ...extra });

const MOTION_CLIPS = [['Facade', 'facade'], ['Monogram Lattice', 'monogram-lattice'], ['Team Colors', 'team-colours'], ['Light Sweep', 'light-sweep'], ['Light Trails', 'light-trails'], ['Places and Capabilities', 'places-and-capabilities'], ['States Line', 'states-line'], ['Panels', 'panels'], ['Quarter Turns', 'quarter-turns'], ['Reeded Glass', 'reeded-glass'], ['Halftone', 'halftone'], ['Tide', 'tide']].map(([title, k]) => ({ title, src: asset(`/projects/gvc-brand-motion/clips/${k}.mp4`), poster: asset(`/projects/gvc-brand-motion/kit/${k}.webp`) }));

export const SEED_PROJECTS: Project[] = [
  p('GearBook', 'Websites', {
    role: 'Co-founder & CMO: design, development & marketing',
    year: 2025,
    summary: 'GearBook is an affiliate gear catalog for outdoor professionals. Members pick the gear they actually use, GearBook builds the tracked affiliate link behind each product, hosts their catalog page, lists their picks on a public marketplace, and pays their share of every sale each month. It is built for professionals (instructors, athletes, educators and others who work in the field) and for enthusiasts who know their gear, and shoppers buy from people who actually use it. Outdoor professionals rarely have the time or the income to market themselves, so GearBook does that work for them. I am the co-founder and CMO, and I built the site with my co-founder Luke Wong, based in Boulder, CO. It is live, actively maintained, and 26 members have signed up so far.',
    heroImage: asset('/websites/gearbook/macbook-1.webp'),
    cover: asset('/websites/covers/gearbook.webp'),
    images: ['macbook-2', 'macbook-3', 'macbook-4', 'phones-gray'].map((n) => asset(`/websites/gearbook/${n}.webp`)),
    stack: { Framework: ['Next.js 16', 'React'], Styling: ['Tailwind CSS'], Data: ['Supabase (auth, Postgres, storage)'], Hosting: ['Cloudflare (OpenNext)'], Integrations: ['Impact', 'Partnerize', 'Resend'] },
    alsoTags: ['Branding'],
    kit: {
      credits: [
        { label: 'Client', value: 'GearBook, Boulder, CO' },
        { label: 'Role', value: 'Co-founder & CMO' },
        { label: 'Scope', value: 'Brand identity, brand guidelines, business cards, merch mockups, website' },
        { label: 'Team', value: 'With co-founder Luke Wong' },
      ],
      brand: {
        logos: [
          { src: asset('/projects/gearbook/wordmark.svg'), alt: 'GearBook full-length wordmark', bg: '#f0f7ee', w: 62 },
          { src: asset('/projects/gearbook/lockup.svg'), alt: 'GearBook gb lockup', bg: '#f0f7ee', w: 40 },
        ],
        palette: ['#3d3522|Bark', '#f0f7ee|Cream', '#6a8d73|Sage', '#33658a|Slate', '#f6ae2d|Amber'],
        fonts: ['Roca Bold (display)', 'Outfit (body)', 'Afacad Flux SemiBold (labels)'],
        note: 'A serif wordmark that sits on a bookmark, with a contour-map texture and an earthy palette of bark, sage, slate and amber.',
      },
      sections: [
        { title: 'Brand guidelines', cols: 2, images: [
          { src: asset('/projects/gearbook/kit/logo.webp'), alt: 'GearBook brand package: logo' },
          { src: asset('/projects/gearbook/kit/variations.webp'), alt: 'GearBook logo variations' },
          { src: asset('/projects/gearbook/kit/colour.webp'), alt: 'GearBook brand package: color' },
          { src: asset('/projects/gearbook/kit/type.webp'), alt: 'GearBook brand package: type' },
        ] },
        { title: 'Business cards', cols: 1, images: [
          { src: asset('/projects/gearbook/kit/business-cards.webp'), alt: 'GearBook business cards for Matthew Bloomfield and Luke Wong' },
        ] },
        { title: 'Merch', cols: 2, images: [
          { src: asset('/projects/gearbook/kit/tote.webp'), alt: 'GearBook tote bag mockup' },
          { src: asset('/projects/gearbook/kit/mugs.webp'), alt: 'GearBook enamel mug mockup' },
          { src: asset('/projects/gearbook/kit/mugs-2.webp'), alt: 'GearBook enamel mug mockup, second view' },
        ] },
      ],
      websiteNote: 'The member catalog, marketplace and dashboard, built in the same brand.',
    },
    href: 'https://www.gearbook.shop/',
    linkLabel: 'Visit site',
  }),
  p('Le Rêve', 'Developments', { slug: 'le-reve',
    role: 'Website, brochure & collateral',
    year: 2025,
    summary: 'Le Rêve is the marketing site for five luxury townhomes in downtown Boca Raton, built for the Gasdaska Verdiglione Conlon Team at Douglas Elliman. It needed to capture leads and inquiries while showing off the finishes, the available residences, and the teams behind the development: Advanced Development Group, Netta Architects and EAJ Services. Details came from several parties, so the hardest part was keeping every spec and claim accurate. Leads go straight to the MLS, and the site has brought in 23 leads so far on roughly $5 million residences. The Le Rêve brand identity predates my time on the team (2024); I joined in August 2025 and applied and extended it. In 2026 I designed and built the current website in Next.js, replacing the earlier Framer site, and designed the 11x17 brochure, the fact sheet and floor plans, a trifold, and signage for the site with Ilin Graves.',
    heroImage: asset('/websites/le-reve-website.webp'),
    cover: asset('/websites/covers/le-reve.webp'),
    images: ['macbook-1', 'macbook-2', 'macbook-3', 'macbook-4', 'phones'].map((n) => asset(`/websites/le-reve-${n}.webp`)),
    stack: { Framework: ['Next.js 16', 'React', 'TypeScript'], Styling: ['Tailwind CSS v4'], Hosting: ['Vercel'], Integrations: ['Resend lead form', 'Vercel Analytics', 'Vercel Speed Insights'] },
    kit: {
      credits: [
        { label: 'Location', value: 'Boca Raton, FL' },
        { label: 'Client', value: 'Gasdaska Verdiglione Conlon Team at Douglas Elliman' },
        { label: 'Developer', value: 'Advanced Development Group' },
        { label: 'Architecture', value: 'Netta Architects' },
        { label: 'Construction', value: 'EAJ Services' },
        { label: 'Scope', value: 'Website design and development (2026), brochure, fact sheet and floor plans, trifold, Art Basel event pieces, site signage' },
        { label: 'Team', value: 'Two designers, including me' },
        { label: 'Renderings', value: 'Developer and architect assets, shown with credit' },
      ],
      brand: {
        logos: [{ src: asset('/projects/le-reve/wordmark.svg'), alt: 'Le Rêve Boca Raton wordmark', bg: '#ebf1f9', w: 34 }],
        palette: ['#38496a|Navy', '#4c5f84|Slate blue', '#d7d2cb|Warm gray'],
        fonts: ['Roquila (heading)', 'Novecento Sans Light (subheading)', 'Avenir Next (text)', 'Acumin Pro Thin'],
        note: 'The identity predates my work. A hand-lettered script wordmark in deep navy, paired with a quiet sans and a restrained navy and warm gray palette; I applied and extended it across the collateral below.',
      },
      sections: [
        { title: 'Brochure, 2026', note: 'The 11x17 folded brochure.', cols: 1, images: [
          { src: asset('/projects/le-reve/kit/brochure-mockup.webp'), alt: 'Le Rêve 11x17 brochure mockup' },
        ] },
        { title: 'Fact sheet and floor plans', cols: 1, images: [
          { src: asset('/projects/le-reve/kit/factsheet-floorplan-mockup.webp'), alt: 'Le Rêve fact sheet and unit floor plan mockup' },
        ] },
        { title: 'Trifold and Art Basel', note: 'Generic and event versions of the trifold for the Art Basel Comes to Boca event on December 7, 2026, which also had an invitation, a postcard and a parking map.', cols: 1, images: [
          { src: asset('/projects/le-reve/kit/trifold-mockup.webp'), alt: 'Le Rêve trifold mockup' },
        ] },
        { title: 'Site signage', note: 'Four signs for the sales site, October 2025, designed with Ilin Graves: sold units, agents, pool lifestyle and living lifestyle.', cols: 2, images: [
          { src: asset('/projects/le-reve/kit/sign-sold.webp'), alt: 'Le Rêve sold units sign' },
          { src: asset('/projects/le-reve/kit/sign-agents.webp'), alt: 'Le Rêve agents sign' },
          { src: asset('/projects/le-reve/kit/sign-pool.webp'), alt: 'Le Rêve pool lifestyle sign' },
          { src: asset('/projects/le-reve/kit/sign-living.webp'), alt: 'Le Rêve living lifestyle sign' },
        ] },
        { title: 'Brand guidelines', cols: 1, images: [
          { src: asset('/projects/le-reve/kit/brand-guide.webp'), alt: 'Le Rêve branding guide: colors, typography and logo' },
        ] },
        { title: 'Stationery', cols: 2, images: [
          { src: asset('/projects/le-reve/kit/stationery-1.webp'), alt: 'Le Rêve stationery mockup: folder, letterhead, envelope and business cards' },
          { src: asset('/projects/le-reve/kit/stationery-2.webp'), alt: 'Le Rêve stationery mockup, second layout' },
        ] },
        { title: 'Brochure', cols: 2, images: [
          { src: asset('/projects/le-reve/kit/brochure-cover.webp'), alt: 'Le Rêve brochure cover' },
          { src: asset('/projects/le-reve/kit/brochure-welcome.webp'), alt: 'Le Rêve brochure welcome panel' },
          { src: asset('/projects/le-reve/kit/brochure-residences.webp'), alt: 'Le Rêve brochure residences panel' },
          { src: asset('/projects/le-reve/kit/brochure-back.webp'), alt: 'Le Rêve brochure back panel with contacts and map' },
        ] },
        { title: 'Fact sheet', cols: 1, images: [
          { src: asset('/projects/le-reve/kit/fact-sheet.webp'), alt: 'Le Rêve fact sheet' },
        ] },
        { title: 'Location map', cols: 1, images: [
          { src: asset('/projects/le-reve/kit/map.webp'), alt: 'Le Rêve location map of Boca Raton' },
        ] },
      ],
      websiteNote: 'One site to gather leads and inquiries while showing finishes, available units and the teams behind the building.',
    },
    href: 'https://www.lerevebocaraton.com/',
    linkLabel: 'Visit site',
  }),
  p('Casa Avenida', 'Developments', {
    role: 'Website updates & collateral',
    year: 2025,
    summary: 'Casa Avenida is the marketing site for eight luxury townhome-style condominiums one block from Atlantic Avenue in downtown Delray Beach. The brand identity and the first website assets were in place before I joined the team in August 2025. From then on I updated the Framer site and extended the identity across the sales materials, working with the developers Kastelo Development and 4TRO Development and Capital and RWB/Linares Architecture. The site captures inquiries and leads while presenting the residences, finishes, renderings and a 360 virtual tour, and in November 2026 I added a /tour landing page for Meta ads. Three of the eight residences have sold so far. It is public and still maintained.',
    heroImage: asset('/websites/casa-avenida-website-tour.webp'),
    cover: asset('/websites/covers/casa-avenida.webp'),
    images: ['macbook-1', 'macbook-2', 'macbook-3', 'macbook-4', 'phones'].map((n) => asset(`/websites/casa-avenida-${n}.webp`)),
    stack: { Framework: ['Framer'], Hosting: ['Framer'], Integrations: ['Google Analytics', 'Meta Pixel'] },
    kit: {
      credits: [
        { label: 'Location', value: 'Downtown Delray Beach, FL' },
        { label: 'Client', value: 'Gasdaska Verdiglione Conlon Team at Douglas Elliman' },
        { label: 'Developers', value: 'Kastelo Development, 4TRO Development and Capital' },
        { label: 'Architecture', value: 'RWB/Linares Architecture' },
        { label: 'Interiors', value: 'Stef Leonel Interior Design, Ava Gray Interiors' },
        { label: 'Scope', value: 'Website updates and /tour landing page, sales brochure, tear sheet and fact sheet, email campaign, Haven magazine ads, rendering boards, fence wrap, groundbreaking event pieces' },
        { label: 'Team', value: 'Two designers, including me' },
        { label: 'Renderings', value: 'Developer and architect assets, shown with credit' },
      ],
      brand: {
        logos: [
          { src: asset('/projects/casa-avenida/logo-gold.svg'), alt: 'Casa Avenida wordmark in gold and bronze', bg: '#ffffff', w: 40 },
          { src: asset('/projects/casa-avenida/logo-white.svg'), alt: 'Casa Avenida wordmark in white', bg: '#4f2c1d', w: 55 },
          { src: asset('/projects/casa-avenida/monogram.svg'), alt: 'Casa Avenida A monogram', bg: '#373a36', w: 22 },
        ],
        palette: ['#4f2c1d|Saddle', '#373a36|Lunar', '#006a8e|Bahama Blue', '#dfd1a7|Sapling', '#ffffff|Pure White'],
        fonts: ['Quake (display)', 'Nunito Sans Light (heading)', 'Helvetica Bold (subheading)', 'Afacad Flux Light (text)'],
        note: 'The identity predates my work. A high-contrast serif wordmark with a spaced CASA above it, a bold A monogram, and a palette of saddle brown, lunar charcoal, Bahama blue and sapling gold, used as flat color and as gradients; I extended it across the materials below.',
      },
      sections: [
        { title: 'Sales brochure', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/brochure-spread.webp'), alt: 'Casa Avenida sales brochure spread mockup' },
        ] },
        { title: 'Tear sheet and fact sheet', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/tear-sheet-mockup.webp'), alt: 'Casa Avenida fact sheet and finishes tear sheet mockup' },
        ] },
        { title: 'Email campaign', note: 'Six emails from November 2025 to January 2026.', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/email-mockup.webp'), alt: 'Casa Avenida email campaign on three phones' },
        ] },
        { title: 'Haven magazine ads', note: 'Full-page ads in Haven magazine for October 2025, November 2025 and January 2026.', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/haven-ads.webp'), alt: 'Casa Avenida Haven magazine ads' },
          { src: asset('/projects/casa-avenida/kit/haven-ad-jan.webp'), alt: 'Casa Avenida Haven magazine ad, January 2026' },
        ] },
        { title: 'Floor plan book', note: 'A book of branded floor plans for the residences, February 2026.', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/floorplan-book.webp'), alt: 'Casa Avenida floor plan book mockup' },
        ] },
        { title: 'Instagram', note: 'Behind the Build posts featuring the architect and the developer, February 2026.', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/instagram.webp'), alt: 'Casa Avenida Behind the Build Instagram posts on three phones' },
        ] },
        { title: 'Groundbreaking event', note: 'The event banner and folded brochure for the April 30, 2026 groundbreaking ceremony.', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/groundbreaking-mockup.webp'), alt: 'Casa Avenida groundbreaking brochure mockup' },
          { src: asset('/projects/casa-avenida/kit/groundbreaking-banner.webp'), alt: 'The Casa Avenida groundbreaking banner on the day, April 30, 2026' },
          { src: asset('/projects/casa-avenida/kit/groundbreaking-site.webp'), alt: 'The groundbreaking banner in front of the site and excavator' },
        ] },
        { title: 'Rendering boards', note: 'Large-format boards built from the developer’s renderings, 2026.', cols: 2, images: [
          { src: asset('/projects/casa-avenida/kit/board-pool.webp'), alt: 'Casa Avenida pool rendering board' },
          { src: asset('/projects/casa-avenida/kit/board-living.webp'), alt: 'Casa Avenida living room rendering board' },
          { src: asset('/projects/casa-avenida/kit/board-lounge.webp'), alt: 'Casa Avenida lounge rendering board' },
          { src: asset('/projects/casa-avenida/kit/board-bedroom.webp'), alt: 'Casa Avenida primary bedroom rendering board' },
          { src: asset('/projects/casa-avenida/kit/board-terrace.webp'), alt: 'Casa Avenida terrace rendering board' },
        ] },
        { title: 'Fence wrap', note: 'One panel of the construction fence wrap, March 2026, designed with Ilin Graves.', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/fence-wrap.webp'), alt: 'Casa Avenida fence wrap panel' },
        ] },
        { title: 'Brand guidelines', cols: 1, images: [
          { src: asset('/projects/casa-avenida/kit/brand-guide.webp'), alt: 'Casa Avenida final brand guidelines: logo, colors, typography and design elements' },
        ] },
        { title: 'Stationery', mix: true, images: [
          { src: asset('/projects/casa-avenida/kit/stationery-1.webp'), alt: 'Casa Avenida letterhead, envelope and business card mockup' },
          { src: asset('/projects/casa-avenida/kit/stationery-2.webp'), alt: 'Casa Avenida stationery mockup in blue and brown' },
          { src: asset('/projects/casa-avenida/kit/stationery-3.webp'), alt: 'Casa Avenida stationery mockup in gold' },
        ] },
        { title: 'Brochure', cols: 4, images: [
          { src: asset('/projects/casa-avenida/kit/brochure-1.webp'), alt: 'Casa Avenida brochure, page 1' },
          { src: asset('/projects/casa-avenida/kit/brochure-2.webp'), alt: 'Casa Avenida brochure, page 2' },
          { src: asset('/projects/casa-avenida/kit/brochure-4.webp'), alt: 'Casa Avenida brochure, page 4' },
          { src: asset('/projects/casa-avenida/kit/brochure-5.webp'), alt: 'Casa Avenida brochure, page 5' },
          { src: asset('/projects/casa-avenida/kit/brochure-7.webp'), alt: 'Casa Avenida brochure, page 7' },
          { src: asset('/projects/casa-avenida/kit/brochure-9.webp'), alt: 'Casa Avenida brochure, page 9' },
          { src: asset('/projects/casa-avenida/kit/brochure-13.webp'), alt: 'Casa Avenida brochure, page 13' },
          { src: asset('/projects/casa-avenida/kit/brochure-14.webp'), alt: 'Casa Avenida brochure, page 14' },
        ] },
        { title: 'Fact sheet and finishes', cols: 2, images: [
          { src: asset('/projects/casa-avenida/kit/fact-sheet.webp'), alt: 'Casa Avenida fact sheet' },
          { src: asset('/projects/casa-avenida/kit/finishes-sheet.webp'), alt: 'Casa Avenida finishes tear sheet' },
        ] },
      ],
      websiteNote: 'The marketing site for the eight residences: inquiries, finishes, renderings and a 360 virtual tour.',
    },
    href: 'https://casaavenidadelray.com/',
    linkLabel: 'Visit site',
  }),
  p('The Edge Delray', 'Developments', {
    role: 'Floor plans & 3D modeling',
    year: 2026,
    summary: 'The Edge at Pineapple Grove is a seven-townhome project in two four-story buildings in Delray Beach, designed by Netta Architects and sold by the Gasdaska Verdiglione Conlon Team at Douglas Elliman. Its branding, brochures, stationery, website and social have not been produced yet. So far my work is the branded unit and floor plans, from January 2026, and a 3D model of the site that I rebuilt in Cinema 4D from the architect’s model.',
    heroImage: asset('/projects/the-edge-delray/kit/floorplan-book-mockup.webp'),
    cover: asset('/websites/covers/the-edge-delray.webp'),
    kit: {
      credits: [
        { label: 'Location', value: '246 NE 6th Ave, Delray Beach, FL' },
        { label: 'Client', value: 'Gasdaska Verdiglione Conlon Team at Douglas Elliman' },
        { label: 'Developer', value: 'Advanced Development Group' },
        { label: 'Architecture', value: 'Netta Architects' },
        { label: 'Residences', value: '7 townhomes in two four-story buildings' },
        { label: 'Scope', value: 'Branded unit and floor plans, 3D site model (Cinema 4D)' },
        { label: 'Renderings', value: 'Developer and architect assets, shown with credit' },
      ],
      sections: [
        { title: 'Floor plan book', note: 'Branded plans for each of the seven units and for the floors and roof of both buildings.', cols: 1, images: [
          { src: asset('/projects/the-edge-delray/kit/floorplan-book-mockup.webp'), alt: 'The Edge branded floor plan book mockup' },
        ] },
        { title: 'Renderings', mix: true, images: [
          { src: asset('/projects/the-edge-delray/kit/rendering-1.webp'), alt: 'The Edge rendering at dusk from the street corner' },
          { src: asset('/projects/the-edge-delray/kit/rendering-2.webp'), alt: 'The Edge rendering of the two buildings and the walkway between them' },
          { src: asset('/projects/the-edge-delray/kit/rendering-3.webp'), alt: 'The Edge rendering in daylight' },
        ] },
        { title: 'Floor plans', note: 'Branded upper-floor plans for the townhomes and their rooftop pools.', cols: 1, images: [
          { src: asset('/projects/the-edge-delray/kit/floorplan-upper.webp'), alt: 'The Edge branded floor plans for floors three and four and the roof' },
        ] },
      ],
    },
  }),
  p('619 Bradley Ave', 'Developments', { slug: '619-bradley', last: true,
    role: 'Marketing design',
    year: 2026,
    summary: 'A new single-family home in Brielle, New Jersey, from South Street Development, sold by the Gasdaska Verdiglione Conlon Team at Douglas Elliman. For the November 21, 2026 open house, hard hat tour and meet-the-developer day I designed the property trifold, which exists in twenty versions, and the HTML invitation email.',
    heroImage: asset('/projects/619-bradley/kit/trifold-mockup.webp'),
    cover: asset('/websites/covers/619-bradley.webp'),
    kit: {
      credits: [
        { label: 'Location', value: '619 Bradley Ave, Brielle, NJ' },
        { label: 'Client', value: 'Gasdaska Verdiglione Conlon Team at Douglas Elliman' },
        { label: 'Developer', value: 'South Street Development' },
        { label: 'Scope', value: 'Property trifold (20 versions), HTML invitation email' },
        { label: 'Team', value: 'Design by me' },
      ],
      sections: [
        { title: 'Trifold', cols: 1, images: [
          { src: asset('/projects/619-bradley/kit/trifold-mockup.webp'), alt: '619 Bradley Ave property trifold mockup' },
        ] },
      ],
    },
  }),
  p('Pictorial Symbols Library', 'Websites', { slug: 'pictorial-symbols',
    role: 'Design & development',
    year: 2026,
    summary: 'A searchable library of 3,133 pictogram icons that I digitized from the 1976 Dover book Handbook of Pictorial Symbols. Each icon went through the same pipeline: scan, crop, vector trace, then name. The site lets you search by name, filter by category, sort, jump to a random icon, star favorites and download any icon as an SVG. A References page credits the source book. It is an archival personal project, not an openly licensed icon set.',
    heroImage: asset('/websites/pictorial-symbols/macbook-1.webp'),
    cover: asset('/websites/covers/pictorial-symbols-library.webp'),
    images: ['macbook-2', 'macbook-3', 'macbook-4', 'phones-gray'].map((n) => asset(`/websites/pictorial-symbols/${n}.webp`)),
    stack: { Framework: ['Hand-coded HTML, CSS & JavaScript'], Styling: ['Custom brand tokens', 'DM Sans', 'DM Mono', 'Instrument Serif'], Data: ['SVG files with a CSV index'], Hosting: ['GitHub Pages'] },
    extras: {
      figures: [
        { src: asset('/websites/pictorial-symbols/book-cover.webp'), alt: 'Front cover of Handbook of Pictorial Symbols: orange, yellow and purple squares of icons on olive green', caption: 'The source: Handbook of Pictorial Symbols, Rudolf Modley with William R. Myers, Dover, 1976. Front cover of my copy.' },
        { src: asset('/posters/04-pictorial-symbols.webp'), alt: 'Poster for Handbook of Pictorial Symbols with a grid of icons', caption: 'A poster I made for the book, also in Posters.' },
      ],
      stats: [
        { value: '3,133', label: 'icons' },
        { value: '132', label: 'scanned pages' },
        { value: '13', label: 'categories' },
      ],
      cursorIcons: ['steamroller', 'bellows-camera', 'cable-car', 'inkwell-with-quill', 'bus-side-o68', 'theater-masks', 'bridge', 'plumbing-tools', 'fuel', 'palm-tree', 'table-tennis', 'rowing', 'penguin', 'nails-saw-hammer-scattered', 'house', 'canoeing', 'cattle', 'tram', 'electrical-outlet', 'photographs', 'gymnastics-o68', 'wine-glass-baa-adca', 'javelin-throw', 'leafy-grain', 'beet', 'capitol-with-columns', 'ten-coin', 'prehistoric-monument', 'water-transportation-boat-x67', 'heliport-dfw', 'mining', 'reading-room', 'subway-beneath-tracks', 'recreation', 'electric-transformer-box', 'family-at-table', 'bathing', 'stepped-buildings-cluster', 'historic-building-nova-scotia', 'luggage-scale-dial-port', 'anchor', 'apple', 'agave', 'airplane', 'anvil', 'archery', 'badminton', 'awl', 'abc-book', 'ace-of-clubs'].map((n) => asset(`/websites/pictorial-symbols/icons/${n}.svg`)),
    },
    href: 'https://mattbloom1.github.io/pictorial-symbols-icons/',
    linkLabel: 'Visit site',
  }),
  p('Reseller Ledger', 'Websites', {
    role: 'Design & development',
    year: 2026,
    summary: 'A private, single-user tracker for reselling that follows each item from purchase to listing to sale. Buying ten of something creates ten individually traceable items, each with its own cost, and shared charges like tax and shipping are split across them to the penny. A four-column board (Arriving, In hand, Listed, Sold) shows what needs doing next, and an overview splits the money into profit, cash and stock: what the sales earned, what is still out of pocket, and what the unsold goods cost. An hourly sync reads eBay orders, earnings, shipping labels and payouts, and anything logged by hand always wins. Amounts that are not known stay unknown instead of being guessed. The login-only app is not public, so every screen shown here uses sample data.',
    heroImage: asset('/websites/reseller-ledger/laptop-overview.webp'),
    cover: asset('/websites/covers/reseller-ledger-board.webp'),
    images: ['laptop-board', 'laptop-by-month', 'laptop-board-dark', 'phones-trio'].map((n) => asset(`/websites/reseller-ledger/${n}.webp`)),
    stack: { Framework: ['React 19', 'TypeScript', 'Vite'], Data: ['Supabase (Postgres, Auth)'], Hosting: ['Cloudflare Workers'], Integrations: ['eBay API', 'Vitest', 'Playwright'] },
  }),
  p('The GVC Team', 'Websites', { slug: 'gvc-team',
    role: 'Design, development & content',
    year: 2025,
    summary: 'The home of the Gasdaska Verdiglione Conlon Real Estate Team, one of the top real estate teams working across three state markets (NY, NJ & FL). I rebuilt the site in 2025 as a single place where visitors can see what the team can do, learn who they are, and get in touch. I handled the design, development, and content, and I’ve maintained it since.',
    heroImage: asset('/websites/gvc-team-mockup.webp'),
    cover: asset('/websites/covers/the-gvc-team.webp'),
    images: ['macbook-1', 'macbook-2', 'macbook-3', 'macbook-4', 'phones-navy'].map((n) => asset(`/websites/gvc-team/${n}.webp`)),
    stack: { Framework: ['Framer'], Data: ['Framer CMS', 'Property Sync automation'] },
    kit: {
      sections: [
        { title: 'Haven magazine ad', note: 'A full-page ad from September 2025, designed with Ilin Graves.', cols: 1, images: [
          { src: asset('/projects/the-gvc-team/kit/haven-ad-mockup.webp'), alt: 'The GVC Team Haven magazine ad mockup' },
        ] },
      ],
      websiteNote: 'The team site also has a Property Sync script that pulls every listing from the Douglas Elliman team page into the Framer CMS on a schedule and logs price changes.',
    },
    href: 'https://gvcrealestateteam.com/',
    linkLabel: 'Visit site',
  }),
  p('GVC Workspace', 'Websites', {
    role: 'Design & development',
    year: 2026,
    summary: 'The internal workspace for the GVC Team, built so every listing, rental, pitch and new development lives in one place instead of across Drive, Asana and Douglas Elliman. Each job has its own page with its facts, stages, agents, marketing pieces, social posts and change log, and the sale or rental dates sit on a timeline. An Errors page flags where Asana, Elliman and Drive disagree, new developments carry milestones, a construction schedule and a budget, and a set of tools (showsheets, brochures, postcards, seller packages, signage, floor plans and more) makes the marketing straight from a job’s facts. A small desktop helper keeps Elliman and Asana in sync and saves finished PDFs into the right Drive folder. The workspace is login-only, so every screen shown here uses made-up sample data.',
    heroImage: asset('/websites/gvc-workspace/macbook-1.webp'),
    cover: asset('/websites/covers/gvc-workspace.webp'),
    images: ['macbook-2', 'laptop-phone-1', 'phones-gray', 'macbook-3', 'laptop-phone-2', 'screens-a', 'laptop-phone-3', 'macbook-4', 'phones-b', 'laptop-phone-4', 'screens-c', 'phones-c'].map((n) => asset(`/websites/gvc-workspace/${n}.webp`)),
    stack: { Framework: ['Hand-coded HTML, CSS & JavaScript', 'Node.js (desktop helper)'], Styling: ['Custom CSS', 'GSAP'], Data: ['Supabase (Postgres, Auth, row-level security)'], Hosting: ['GitHub Pages'], Integrations: ['Asana', 'Google Drive', 'Douglas Elliman listings', 'Playwright'] },
  }),
  p('Client Portfolio Site', 'Websites', { slug: 'client-portfolio',
    role: 'Design & development',
    year: 2026,
    summary: 'A fashion portfolio for Liv Polani, built to feel like a designer’s desk rather than a template. The home page is a paper collage of scanned scraps, lace and tape, with an ink-bleed hover effect, and the work lives in a ledger-style project register. Each project page carries a full case study (Endure, Distorted Bloom, Desert Wildflower, The Sweat Set and more) exported from Canva, and the résumé on the About page is embedded live from Canva so it never goes out of date. I handled the design and development.',
    heroImage: asset('/websites/liv-portfolio/macbook-1.webp'),
    cover: asset('/websites/covers/client-portfolio-site.webp'),
    images: ['macbook-2', 'macbook-3', 'macbook-4', 'phones-gray'].map((n) => asset(`/websites/liv-portfolio/${n}.webp`)),
    stack: { Framework: ['Next.js 15', 'React 19', 'TypeScript'], Styling: ['Custom CSS', 'SVG filters', 'Google Fonts'], Hosting: ['GitHub Pages (static export)'], Integrations: ['Canva embeds'] },
    href: 'https://livpolani.com',
    linkLabel: 'Visit site',
  }),
  p('NYC Real Talk Podcast', 'Branding', { slug: 'nyc-real-talk', last: true,
    role: 'Logo revamp',
    year: 2026,
    summary: 'A new logo for The Real Talk, the NYC real estate podcast with John and Jonathan, made for the Gasdaska Verdiglione Conlon Team at Douglas Elliman. The earlier mark was a one-color line logo of a house outline with a microphone. The revamp is a full-color illustrated badge: a skyline and bridge under sunburst rays, with a banner and for-sale and sold signs across the bottom. I also made the supporting logo assets, a version for motion graphics and a vertical video outro.',
    heroImage: asset('/projects/nyc-real-talk/kit/logo-new.webp'),
    cover: asset('/websites/covers/nyc-real-talk.webp'),
    kit: {
      credits: [
        { label: 'Client', value: 'Gasdaska Verdiglione Conlon Team at Douglas Elliman' },
        { label: 'Scope', value: 'Logo revamp, logo asset set, motion graphics version, video outro' },
        { label: 'Year', value: '2026' },
      ],
      sections: [
        { title: 'Before and after', note: 'The previous logo, then the revamp.', cols: 2, images: [
          { src: asset('/projects/nyc-real-talk/kit/logo-before.webp'), alt: 'The previous Real Talk logo: a one-color house outline with a microphone' },
          { src: asset('/projects/nyc-real-talk/kit/logo-new.webp'), alt: 'The revamped Real Talk logo: a full-color illustrated skyline badge' },
        ] },
      ],
    },
  }),
  p('GVC Brand Motion', 'Branding', { slug: 'gvc-brand-motion', last: true,
    role: 'Motion design',
    year: 2026,
    summary: 'A set of twelve looping brand animations for the Gasdaska Verdiglione Conlon Team at Douglas Elliman, made in October 2026 and delivered in both landscape and portrait. They run from simple pattern loops (Panels, Quarter Turns, Tide, Reeded Glass) to animated logo and monogram pieces and illustrated scenes (Facade, Places and Capabilities, Light Trails), all in the team’s navy and sky-blue palette.',
    // The 4:5 cover rather than a 16:9 still: the hero is 4:5 too, so a landscape frame would crop the team name.
    heroImage: asset('/websites/covers/gvc-brand-motion.webp'),
    cover: asset('/websites/covers/gvc-brand-motion.webp'),
    kit: {
      credits: [
        { label: 'Client', value: 'Gasdaska Verdiglione Conlon Team at Douglas Elliman' },
        { label: 'Scope', value: '12 looping brand animations, landscape and portrait' },
        { label: 'Year', value: 'October 2026' },
      ],
    },
    motion: { note: 'Twelve loops, each one a channel. The screen flips through them on its own until you pick one. These are short six-second clips of the landscape versions.', clips: MOTION_CLIPS },
  }),
  p('Trimble Business Systems', 'Branding', { slug: 'trimble',
    role: 'Brand identity & intranet design',
    year: 2025,
    summary: 'The Business Systems team within Trimble’s Digital Transformation group took me on as an intern to rebrand their systems and clean up their intranet pages. The result was a full rebrand for the Business Systems team of 400+ Trimble employees, built in Adobe Illustrator in line with the Trimble brand playbook, plus branded content published through a CMS. Some of the work cannot be shared, so only the public pieces are shown here.',
    heroImage: asset('/projects/trimble-business-systems/01.webp'),
    images: ['03'].map((n) => asset(`/projects/trimble-business-systems/${n}.webp`)),
  }),
  p('Opus', 'Branding', { summary: 'In progress.', hidden: true }),
  p('Essays in Bloom', 'Branding', { slug: 'essays-in-bloom', alsoTags: ['Websites'],
    role: 'Brand identity & website',
    year: 2026,
    summary: 'Essays in Bloom coaches high school students one on one through their college essays. I designed the identity, then designed and built the website. The mark is an open book that is also a lotus, with a pen nib for its center petal. The words and photos are edited in CMS-Control, my own content editor.',
    heroImage: asset('/websites/covers/essays-in-bloom.webp'),
    cover: asset('/websites/covers/essays-in-bloom.webp'),
    images: ['macbook-home', 'macbook-coaching', 'phones'].map((n) => asset(`/websites/essays-in-bloom/${n}.webp`)),
    imageAlts: ['Essays in Bloom home page on a laptop, headline What’s Your Story?', 'Essays in Bloom coaching page on a laptop', 'Essays in Bloom approach, coaching and workshops pages on three phones'],
    stack: { Framework: ['Astro', 'React', 'TypeScript'], Styling: ['Tailwind CSS v4', 'shadcn/ui', 'Motion'], Data: ['JSON files in GitHub'], Hosting: ['Cloudflare Workers'] },
    kit: {
      credits: [
        { label: 'Client', value: 'Essays in Bloom' },
        { label: 'Scope', value: 'Logo, brand book, business cards, letterhead, website design and development' },
      ],
      brand: {
        logos: [
          { src: asset('/projects/essays-in-bloom/lockup.svg'), alt: 'Essays in Bloom logo with the tagline What’s Your Story?', bg: '#F2EDE3', w: 34 },
          { src: asset('/projects/essays-in-bloom/lockup-horizontal.svg'), alt: 'Essays in Bloom horizontal logo with half of the mark', bg: '#F2EDE3', w: 56 },
          { src: asset('/projects/essays-in-bloom/mark-small.svg'), alt: 'Essays in Bloom small mark, a pen nib between two petals', bg: '#F2EDE3', w: 18 },
        ],
        palette: ['#133430|Evergreen', '#29603D|Hunter Green', '#E0A98D|Light Bronze', '#F2EDE3|Soft Linen', '#2B2622|Shadow Grey'],
        fonts: ['Artifex Hand CF Heavy (display)', 'The Seasons Light (heading)', 'Futura PT Demi (subheading)', 'Futura PT Light (text)'],
        note: 'The logo loses detail as it shrinks: the full lockup first, then half the flower beside the name, then the flower alone, then a nib between two petals at favicon size.',
      },
      sections: [
        { title: 'Logo directions', note: 'Six from before the final mark.', cols: 3, images: [
          { src: asset('/projects/essays-in-bloom/kit/logo-direction-1.webp'), alt: 'Logo direction 1: a flower in a rounded badge' },
          { src: asset('/projects/essays-in-bloom/kit/logo-direction-2.webp'), alt: 'Logo direction 2: a line-drawn tulip over the name' },
          { src: asset('/projects/essays-in-bloom/kit/logo-direction-3.webp'), alt: 'Logo direction 3: a flower growing out of the first O in Bloom' },
          { src: asset('/projects/essays-in-bloom/kit/logo-direction-4.webp'), alt: 'Logo direction 4: a wind-blown flower beside ruled lines' },
          { src: asset('/projects/essays-in-bloom/kit/logo-direction-5.webp'), alt: 'Logo direction 5: an open book with a pen nib and a rose' },
          { src: asset('/projects/essays-in-bloom/kit/logo-direction-6.webp'), alt: 'Logo direction 6: a flower whose stem ends in a pen nib' },
        ] },
        { title: 'Brand book', cols: 2, images: [
          { src: asset('/projects/essays-in-bloom/kit/brand-book-mark.webp'), alt: 'Brand book page: the mark in outline and solid' },
          { src: asset('/projects/essays-in-bloom/kit/brand-book-lockup.webp'), alt: 'Brand book page: the logo in linen on evergreen' },
          { src: asset('/projects/essays-in-bloom/kit/brand-book-logo-scale.webp'), alt: 'Brand book page: which logo to use at each size' },
          { src: asset('/projects/essays-in-bloom/kit/brand-book-typography.webp'), alt: 'Brand book page: typography' },
        ] },
        { title: 'Botanicals', note: 'Engraved flowers sit behind the type on print pieces, like the business card.', cols: 2, images: [
          { src: asset('/projects/essays-in-bloom/kit/brand-book-botanicals.webp'), alt: 'Brand book page: five engraved botanical drawings' },
          { src: asset('/projects/essays-in-bloom/kit/business-card.webp'), alt: 'Essays in Bloom business card front, the name over faint engraved flowers' },
        ] },
      ],
    },
    href: 'https://essays-in-bloom.mattbloom.workers.dev',
    linkLabel: 'Visit site',
  }),
  p('CMS-Control', 'Projects', {
    slug: 'cms-control', tag: 'Apps', alsoTags: ['Websites'],
    role: 'Product design & development',
    year: 2026,
    summary: 'My own content editor for the sites I build. A client changes the words, photos and order of a page in the page itself, and the type, colors and layout stay the way I designed them. Anything bigger comes to me as a note pinned to a spot on the page. Essays in Bloom is the first site on it.',
    heroImage: asset('/projects/cms-control/cover.webp'),
    cover: asset('/projects/cms-control/cover.webp'),
    stack: { Framework: ['Astro', 'React', 'TypeScript'], Styling: ['Tailwind CSS v4'], Data: ['JSON files in GitHub'], Hosting: ['Cloudflare Workers', 'Cloudflare Access'] },
    kit: {
      sections: [
        { title: 'The editor', note: 'Fields on the left, the real page on the right. Click a line on the page to rewrite it there.', cols: 1, images: [
          { src: asset('/projects/cms-control/kit/laptop.webp'), alt: 'CMS-Control on a laptop: fields for one card on the left, the live page on the right' },
        ] },
        { title: 'Moving and saving', note: 'Sections drag into a new order. A save waits if something is missing and says where. Every save is kept, and any of them can be brought back.', mix: true, images: [
          { src: asset('/projects/cms-control/kit/reorder.webp'), alt: 'Moving a section of the home page in the editor' },
          { src: asset('/projects/cms-control/kit/problem.webp'), alt: 'A message that says which line is empty before a save can go through' },
          { src: asset('/projects/cms-control/kit/history.webp'), alt: 'The history list, with a button to go back to any save' },
        ] },
        { title: 'On a phone', note: 'The same editor at phone size. On the right, a client is tapping the line a note is about.', cols: 2, images: [
          { src: asset('/projects/cms-control/kit/phone-edit.webp'), alt: 'The editor on a phone, with a card that can be edited in place' },
          { src: asset('/projects/cms-control/kit/phone-point.webp'), alt: 'Picking the spot a note is about, with the line outlined in orange' },
        ] },
      ],
    },
  }),
  p('EuroVan', 'Projects', {
    slug: 'eurovan', tag: 'Apps', alsoTags: ['Websites'],
    role: '3D modeling, design & development',
    year: 2026,
    summary: 'My 2003 VW EuroVan as a 3D model you can walk around in the browser. Open the doors, raise the pop top, change the paint and the time of day, or pull the camper build apart piece by piece. I modeled it in Blender to plan the interior, and now there is a game in it.',
    heroImage: asset('/projects/eurovan/cover.webp'),
    cover: asset('/projects/eurovan/cover.webp'),
    images: ['macbook-home', 'macbook-game', 'phones'].map((n) => asset(`/websites/eurovan/${n}.webp`)),
    imageAlts: ['The EuroVan viewer’s opening screen on a laptop, the van parked by a mountain lake', 'Last Campsite on a laptop: fighting off Bear 12 beside the van at night', 'Three phones: the van’s kitchen, the camper build pulled apart, and the Last Campsite start sheet'],
    stack: { Framework: ['three.js', 'JavaScript'], Hosting: ['GitHub Pages'] },
    kit: {
      sections: [
        { title: 'The interior', note: 'Birch ply closets, a kitchen faced in red linoleum, and a bench that slides out into the bed. A desk folds out of the counter.', cols: 2, images: [
          { src: asset('/projects/eurovan/kit/from-tailgate.webp'), alt: 'Looking forward from the tailgate: birch closets on the left, a plaid bench on the right' },
          { src: asset('/projects/eurovan/kit/kitchen.webp'), alt: 'The kitchen: a small sink, a wood counter and red cabinets with the drawer open' },
          { src: asset('/projects/eurovan/kit/bed-night.webp'), alt: 'The bed made up at night with the strip light on' },
          { src: asset('/projects/eurovan/kit/dash.webp'), alt: 'The dash and front seats from above the driver’s seat' },
        ] },
        { title: 'The pop top', cols: 2, images: [
          { src: asset('/projects/eurovan/kit/roof-closed.webp'), alt: 'The silver EuroVan with its roof down' },
          { src: asset('/projects/eurovan/kit/roof-open.webp'), alt: 'The same van with the pop top raised' },
        ] },
        { title: 'Last Campsite', note: 'Seven nights in the van. After dark, raccoons, porcupines and eventually a bear come for the cooler. You have a frying pan, whatever camping gear you picked up along the way, and the van’s horn and high beams, which drain the battery. Lose the trip and you start over with new gear unlocked.', cols: 2, images: [
          { src: asset('/projects/eurovan/kit/game-crag.webp'), alt: 'Night 4 at the crag, porcupines closing in on the cooler' },
          { src: asset('/projects/eurovan/kit/game-bear.webp'), alt: 'Night 7 in the ski lot against Bear 12' },
          { src: asset('/projects/eurovan/kit/game-map.webp'), alt: 'A topo map with three places to camp next' },
          { src: asset('/projects/eurovan/kit/game-free-box.webp'), alt: 'The free box: pick a speaker, a French press or rock skis' },
        ] },
      ],
    },
    href: 'https://mattbloom1.github.io/eurovan-viewer/',
    linkLabel: 'Open the van',
  }),
  p('CU Skate Forge', 'Projects', {
    tag: 'Community',
    role: 'Founder & President',
    year: 2023,
    summary: 'A makers and skaters club at CU Boulder whose mission is to build skateboarding obstacles from sustainable materials and make skateboarding more accessible to students on campus. As founder and president I managed the budget, navigated university approvals and training, pitched the idea to administrators, police and fire officials, handled insurance, led marketing and tabling, and cold-called sponsors. I also ran the social accounts, designed the graphics, recruited members, and built ramps and a full-sized half-pipe. In its first year the club grew to 300+ members, 200+ people attended its campus events, and it gathered 8+ sponsors, including Red Bull, Yerba Madre, 303 Boards, Satellite Boardshop, Square State Skate and Loco Skateshop.',
    heroImage: asset('/projects/cu-skate-forge/01.webp'),
    images: ['02', '03', '04', '05', '06'].map((n) => asset(`/projects/cu-skate-forge/${n}.webp`)),
    href: 'https://www.instagram.com/cuskateforge',
    linkLabel: 'Instagram',
  }),
  p('Bloc CNC', 'Projects', {
    tag: 'Hardware',
    role: 'Product designer & project manager',
    year: 2025,
    summary: 'A compact CNC machine for DIYers and makers, designed with a multidisciplinary team. It pairs gamified joystick controls with a sustainable enclosure. I led the CAD modeling, software integration and UX design, and wrote a user-friendly instructional workbook, the Bloc Innovation Guide.',
    heroImage: asset('/projects/bloc-cnc/01.webp'),
    images: ['02', '03', '04'].map((n) => asset(`/projects/bloc-cnc/${n}.webp`)),
  }),
  p('Topomaps', 'Projects', {
    tag: 'Hardware',
    role: 'Computational fabrication: Rhino & Grasshopper',
    year: 2023,
    summary: 'Topographical maps translated to 3D structures using Grasshopper and Rhino. For my project I’m creating 3D structures based on topographical maps, taking the geographic variability and turning that into a 3D model. This project includes two deliverables: the first being the 3D model with topo variability, and the second being a laser-cut template for the model to be contained within.',
    heroImage: asset('/projects/topomaps/08.webp'),
    kit: {
      sections: [
        {
          title: 'Challenge: the Grasshopper process',
          note: 'Steps from top left to bottom right. Lay out a grid of points, use an image sampler along with swatches to compare color values, and sort by nearest RGB value based on swatch order. Using the length of the swatch and given parameters, extrude cylinders to relative heights. Take the topmost point of each cylinder and apply a Delaunay mesh to the grid of points. Smooth the mesh, turn it into a Brep solid object, and union it with a cube underneath to turn it into a solid object.',
          cols: 2,
          images: [
            { src: asset('/projects/topomaps/03.webp'), alt: 'A color-coded elevation map of Boulder, CO turned into a red 3D terrain model' },
            { src: asset('/projects/topomaps/02.webp'), alt: 'Nine steps showing a flat red surface becoming a Boulder terrain mesh in Grasshopper' },
            { src: asset('/projects/topomaps/04.webp'), alt: 'A gray Rhino render of the Boulder terrain model' },
            { src: asset('/projects/topomaps/09.webp'), alt: 'A second Rhino render of the terrain from another angle' },
          ],
        },
        {
          title: 'Result',
          note: 'I finished this project by creating custom coasters with the related topography for my family. I’m quite happy with how they turned out. My one change would probably be to have 3D printed the models with a color such as white so the shadows and contours are more visible. Many of my biggest problems came with scope creep and attempting to do more work than was feasibly possible. Grasshopper also gave me lots of trouble with list ordering.',
          cols: 2,
          images: [
            { src: asset('/projects/topomaps/07.webp'), alt: 'Three finished coasters on a table' },
            { src: asset('/projects/topomaps/05.webp'), alt: 'A laser-engraved bear coaster in a wood and plywood frame' },
            { src: asset('/projects/topomaps/06.webp'), alt: 'A wood coaster engraved with a bottle, glass and bread' },
            { src: asset('/projects/topomaps/01.webp'), alt: 'The 3D printed Boulder, CO terrain model in black' },
          ],
        },
      ],
    },
  }),
  p('ClimbSmart Hangboard', 'Projects', {
    tag: 'Hardware',
    year: 2024,
    summary: 'The ClimbSmart Hangboard is an interactive rock climbing training tool with capacitive sensing, featuring a “Simon” game that enhances climbers’ grip training through illuminated holds.',
    heroImage: asset('/projects/climbsmart-hangboard/01.webp'),
    images: ['02', '03', '04'].map((n) => asset(`/projects/climbsmart-hangboard/${n}.webp`)),
    imageAlts: ['An Arduino and hand-soldered wiring inside the routed-out back of the wooden hangboard', 'The wooden hangboard from the front, with copper-lined holds', 'A close-up of the board’s corner with a clear acrylic cover held by a screw'],
  }),
  p('DocuEase', 'Projects', {
    tag: 'Apps',
    year: 2024,
    summary: 'DocuEase introduces an innovative approach to project documentation for small to medium-scale projects. Harnessing the Experience Sampling Method (ESM), DocuEase prompts users at set intervals to provide quick updates. These updates can include taking a photo and narrating or typing a brief description of their current task. Using AI, DocuEase organizes and condenses user inputs into concise bullet points, compiling them alongside collected images into a comprehensive “Working Process Document.”',
    heroImage: asset('/projects/docuease/01.webp'), focus: 'top',
    images: ['02', '03', '04'].map((n) => asset(`/projects/docuease/${n}.webp`)),
    imageAlts: ['The DocuEase home screen with a project entry', 'Choosing a reminder interval for a project update', 'A running update timer with a project note', 'A saved timestamped update for a project'],
  }),
];

const craftSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const craftImg = (slug: string, n: string) => asset(`/crafts/${slug}/${n}.webp`);
export const SEED_CRAFTS: Craft[] = [
  {
    title: 'Bloom Coffee Table', slug: 'bloom-coffee-table', year: 2023, role: '3D modeling & physical fabrication',
    summary: 'A modular folding table with a built-in lazy susan, made for everyday use and compact storage. The flower shape was inspired by Tyler, The Creator’s GOLF WANG flower. The tabletop was laser cut and jigsawed, the parts were 3D printed and prototyped, and the main challenge was engineering a stable folding leg mechanism. Made at the University of Colorado Boulder.',
    cover: craftImg('bloom-coffee-table', 'cover'),
    heroImage: craftImg('bloom-coffee-table', '01'),
    images: ['03', '04', '02'].map((n) => craftImg('bloom-coffee-table', n)),
    imageAlts: ['The flower tabletop with a black lazy susan tray holding a yellow boot planter', 'The table folding and unfolding on its legs', 'The 3D printed leg mount with a yellow flower-shaped knob under the tabletop'],
  },
  {
    title: 'Skate Rings', slug: 'skate-rings', year: 2025, role: 'Sketching & fabrication',
    summary: 'Old skateboard decks turned into rings, inspired by Bauhaus and De Stijl: geometric shapes, sharp lines and bold color contrast. Each deck was stripped of grip tape, paint and stickers, then sanded to 300 grit to reveal its layers of colored veneer. Made for Aesthetics in Design, in the BTU lab at ATLAS.',
    cover: craftImg('skate-rings', 'cover'),
    heroImage: craftImg('skate-rings', '04'),
    images: ['01', '02', '03', '05', '06'].map((n) => craftImg('skate-rings', n)),
    imageAlts: ['Stripped skateboard decks and cut yellow and teal plywood pieces on a workbench', 'Close-up of the colored plywood layers in a sanded skateboard deck', 'Three finished skate rings and a pendant on a striped teal display block', 'A skate ring on a plaster hand', 'Pencil sketches of ring shapes on grid paper'],
  },
  {
    title: 'Warped Cube', slug: 'warped-cube', year: 2024,
    summary: 'The Warped Cube project explores 3D textile structures using the warp-pulling method on a cricket loom. Through a series of swatches, different warp-pulling techniques were tested to create features such as ridges, loops, and foldable forms. The project utilized multicolored blue warp yarn and thin, sturdy pink and black weft yarn at an 8 ends-per-inch density. Key discoveries included refining the tension of the warp and weft to facilitate smoother shape formation and experimenting with edge finishes for cleaner results. The final design featured a foldable cube structure achieved by precise warp manipulation, demonstrating the potential of warp-pulling for creating dynamic and functional 3D textiles.',
    heroImage: craftImg('warped-cube', '01'),
    images: ['05', '02', '03', '04'].map((n) => craftImg('warped-cube', n)),
    imageAlts: ['The weaving pattern for the cube’s six squares, with the pulled warps marked in magenta', 'A flat cross of six squares, the cube unfolded', 'The cross folding up into a cube', 'The folded cube with an arrow showing the final warp tuck'],
    extras: { notes: [
      { heading: 'Recreation instructions', body: 'To recreate this swatch, begin by selecting two thin weft yarns of varying color, make sure they are decently strong, and cannot be broken with a tug.\n\nStart by picking the size of the box, I chose to use 1/3 of my available warp minus 4 warps for pulling, or 12 warps per square. I then used a marker to indicate the ends of each of the sides of my first square on the warp. This helped to figure out which warp to go around especially when doing three side by side.\n\nTake your center group of warps, for me 12, and take one more from the furthest side of the other two squares. For instance, the 1st and 38th warp on my cricket loom, and do two passes of the weft. After this remove those two furthest warps and glue them taut directly onto the header left from previously. Continue to weave the rest of the square, measuring the width by the length to determine when it is even, for me it took ~50 picks for each square.\n\nWhen you finish this, take the first color, pass it to the left third of your selected size, take a new color, pass it through the 2/3 or middle of the size, and the same color as the first but on a different shuttle, pass it through the last third. Make sure those glued down warps from earlier are the two furthest warps on the left and right. Weave until you have three more squares, continue the same process for the fifth, and on the last 2 picks, pass the furthest side warps from earlier back through to be used as warps in the sixth and final square.\n\nGlue or serge all of the edges before removing from the loom, but ensure the warps that are being pulled are left unstuck. Follow the diagrams from above for pulling your cube. To finish it off, tuck the top warps into the bottom squares’ wefts, pulling it all together and forming a clean cube.' },
      { heading: 'Tips', body: 'Tuck some paper or yarn inside the cube to keep a firm shape.\n\nAdd drops of glue or balls of tape to the end of the warps to be pulled, they can slip out and be lost!' },
    ] },
  },
  { title: 'Pottery', slug: 'pottery', hidden: true },
  { title: 'Recycled Climbing Rope Crafts', slug: craftSlug('Recycled Climbing Rope Crafts'), hidden: true },
];


/** One 35mm roll per month, newest first. Photos are produced by scripts/process-film.py into public/photography/<slug>/NN.webp. */
const ROLLS: { slug: string; month: string; year: number }[] = [
  { slug: 'aug-2026', month: 'August', year: 2026 },
  { slug: 'jun-2026', month: 'June', year: 2026 },
  { slug: 'apr-2026', month: 'April', year: 2026 },
  { slug: 'feb-2026', month: 'February', year: 2026 },
  { slug: 'jan-2026', month: 'January', year: 2026 },
  { slug: 'dec-2025', month: 'December', year: 2025 },
  { slug: 'oct-2025', month: 'October', year: 2025 },
  { slug: 'aug-2025', month: 'August', year: 2025 },
];
const manifest = photoManifest as Record<string, { w: number; h: number }[]>;
/** Rolls that have photos yet; the rest stay hidden. */
export const SEED_PHOTOGRAPHY: PhotoSeries[] = ROLLS.filter((r) => (manifest[r.slug] || []).length).map((r) => ({
  title: r.month, slug: r.slug, year: r.year,
  frames: manifest[r.slug].map((f, i) => ({ image: asset(`/photography/${r.slug}/${String(i + 1).padStart(2, '0')}.webp`), alt: `${r.month} ${r.year} film roll, frame ${i + 1}`, w: f.w, h: f.h })),
}));

/** Posters get their own stamp and page: personal pieces first, then the GearBook set, then Ignite. */
const poster = (title: string, file: string, w: number, h: number) => ({ title, src: asset(`/posters/${file}.webp`), alt: `${title} poster`, w, h });
export const SEED_POSTERS: PosterSet[] = [
  { title: 'Personal', items: [
    poster('Variex', '01-type-specimen', 1035, 1600),
    poster('Improve Your Golf', '02-golfer', 1224, 1584),
    poster('Handbook of Pictorial Symbols', '04-pictorial-symbols', 1236, 1600),
    poster('I’m Going to the Mountains', '05-mountain-helicopter', 1236, 1600),
  ] },
  { title: 'GearBook', items: [
    ['Sign-up Deal', 'posters-signupdeal'], ['Skier Bookmark', 'skier-bookmark'], ['Skiers Walking', 'skiers-walking'], ['Luke', 'luke'],
    ['Evan Text', 'evan-text'], ['Item Grid', 'item-grid'], ['Bookmark Cutout', 'bookmark-cutout'],
  ].map(([t, f]) => poster(`GearBook ${t}`, `gearbook/${f}`, 1167, 1500)) },
  // The gala pair is Matt's own direction, which the client didn't pick; the approved art stays off the site at his word.
  { title: 'Ignite Adaptive Sports', note: 'Pro bono. The gala posters are my own direction, not the approved design.', items: [], stacks: [
    { title: 'True Colors Gala', items: [
      poster('True Colors Gala, snowflakes', 'ignite/gala-snowflakes', 1500, 2000),
      poster('True Colors Gala, circles', 'ignite/gala-circles', 1500, 2000),
    ] },
    { title: 'Ignite the Greens', items: ['aerial', 'clover', 'photo strip', 'golf ball'].map((v, i) =>
      poster(`Ignite the Greens save the date, ${v}`, `ignite/golf-${i + 1}`, 1400, 1800)) },
  ] },
];

export interface ProjectChapter {
  tag: string;
  title: string;
  paragraphs: string[];
}

export interface ProjectShot {
  id: string;
  title: string;
  caption: string;
  aspectRatio: string;
  imageUrl: string;
  tintColor: string;
  variant: 'monitor' | 'interface' | 'mobile' | 'poster' | 'editorial';
}

export interface ArcProject {
  id: string;
  slug: string;
  number: string;
  title: string;
  year: string;
  headline: string;
  servicesLine: string;
  accentColor: string;
  glowColor: string;
  liveUrl?: string;
  meta: {
    client: string;
    year: string;
    services: string[];
    results?: string[];
  };
  lead: string;
  chapters: ProjectChapter[];
  shots: ProjectShot[];
  nextSlug: string;
}

export const IMG_REMY_CAR = '/src/assets/images/vhs_remyshoots_car_1796423973219.jpg';
export const IMG_REFRESH_BLUE = '/src/assets/images/vhs_refresh_blue_1796423975041.jpg';
export const IMG_RUMOR_ARTIST = '/src/assets/images/vhs_rumor_artist_1796423975190.jpg';
export const IMG_SHOT_MONITOR = '/src/assets/images/shot_remy_monitor_1796423977718.jpg';
export const IMG_SHOT_DEPTHFIRST = '/src/assets/images/shot_depthfirst_ui_1796423978724.jpg';
export const IMG_SHOT_RUMOR = '/src/assets/images/shot_rumor_mobile_1796423977996.jpg';

export const ARC_PROJECTS: ArcProject[] = [
  {
    id: 'remyshoots',
    slug: 'remyshoots',
    number: '001',
    title: 'RemyShoots',
    year: '2026',
    headline: 'Built to get the work seen, and recognised with four CSSDA awards',
    servicesLine: 'Web Design • Development',
    accentColor: '#e11d24',
    glowColor: 'rgba(225, 29, 36, 0.34)',
    liveUrl: 'https://www.remyshoots.co.za/',
    meta: {
      client: 'RemyShoots',
      year: '2026',
      services: ['Web Design', 'Development'],
      results: [
        'CSSDA Special Kudos',
        'CSSDA Best UI Design',
        'CSSDA Best Innovation',
        'CSSDA Best UX Design',
        'Awwwards Honorable Mention',
      ],
    },
    lead: 'RemyShoots needed a site as strong as the photography, one that gets the work seen and brings in enquiries. I designed and built it image-first, on an SEO-ready foundation made to be found. It went on to win four CSSDA awards, including Best UI and Best UX.',
    chapters: [
      {
        tag: '[The brief]',
        title: 'A site as strong as the photography.',
        paragraphs: [
          "RemyShoots' old site missed its search targets and hid the studio's other work. The brief was to keep its distinctive identity and make a site that's clear, made to be found, and a pleasure to look through.",
          "I wrote it for three people: the brand's custodian who needs a safe pair of hands, someone building a personal brand, and the aspiring shooter who wants to learn.",
        ],
      },
      {
        tag: '[01 · First impression]',
        title: "Bold, but out of the work's way.",
        paragraphs: [
          "RemyShoots' red and type, plenty of room around the work, and motion that makes it feel alive without getting in the way. You choose to come in with sound or without.",
        ],
      },
      {
        tag: '[02 · The work]',
        title: 'Three ways to browse.',
        paragraphs: [
          'The work can be seen as a slider, a grid or a list, each a click apart, with a fisheye lens and sound to turn on or off.',
        ],
      },
      {
        tag: '[03 · Projects]',
        title: 'Stills and motion, each their own way.',
        paragraphs: [
          "A project's stills run edge to edge as you scroll, and its motion plays on a timeline, with the next project waiting at the end.",
        ],
      },
      {
        tag: '[04 · Hands-free]',
        title: 'Step in front of the camera.',
        paragraphs: [
          'Turn on gestures and the camera follows your hands, all the way to taking your own portrait: a countdown, then a RemyShoots print to download.',
        ],
      },
      {
        tag: '[05 · The studio]',
        title: 'Who they are, everywhere.',
        paragraphs: [
          "The studio's pages set out who RemyShoots are, what they do and the brands they've worked with, and it all works as well on a phone.",
        ],
      },
      {
        tag: '[Outcome]',
        title: 'Seen around the world.',
        paragraphs: [
          'The site earned an Awwwards Honorable Mention and four CSSDA awards: Best UI, Best UX, Best Innovation and Special Kudos.',
          'In its first five weeks it had 31,284 page views from 12,217 visitors, about 2.6 pages each. Over a third came from Awwwards, and people visited from India, the US, France, Brazil, Germany and beyond.',
        ],
      },
    ],
    shots: [
      {
        id: 'remy-1',
        title: 'RemyShoots website on a monitor',
        caption: 'Fisheye lens showcase with sound & gesture controls',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_MONITOR,
        tintColor: '#e11d24',
        variant: 'monitor',
      },
      {
        id: 'remy-2',
        title: 'RemyShoots night editorial street photography',
        caption: 'Red-lit street editorial series — Slider, Grid & List views',
        aspectRatio: '4 / 3',
        imageUrl: IMG_REMY_CAR,
        tintColor: '#e11d24',
        variant: 'editorial',
      },
      {
        id: 'remy-3',
        title: 'Hands-free gesture camera portrait booth',
        caption: 'WebRTC hand-tracking countdown and instant print generator',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_MONITOR,
        tintColor: '#ff3b30',
        variant: 'interface',
      },
    ],
    nextSlug: 'depthfirst',
  },
  {
    id: 'depthfirst',
    slug: 'depthfirst',
    number: '002',
    title: 'DepthFirst',
    year: '2025',
    headline: 'Leading all design from pre‑seed to a $500m valuation',
    servicesLine: 'Web Design • Web App',
    accentColor: '#6e56cf',
    glowColor: 'rgba(110, 86, 207, 0.35)',
    liveUrl: 'https://depthfirst-mirror.netlify.app/',
    meta: {
      client: 'DepthFirst',
      year: '2025',
      services: ['Web Design', 'UI/UX Design'],
      results: ['$40 Million Series A', '$80 Million Series B'],
    },
    lead: "We led all of Depth First's design from their earliest days through their $80m Series B, evolving the brand, product, and marketing as the company scaled, so the team could stay focused on building.",
    chapters: [
      {
        tag: '[The website]',
        title: 'A website that leads with proof.',
        paragraphs: [
          "We designed DepthFirst's marketing site for desktop and mobile: the landing page, About, Research, customer stories and case studies, and booking a demo. The landing page goes from what General Security Intelligence does to its benchmark results, customer quotes and the lab's research, with a demo a click away throughout.",
        ],
      },
      {
        tag: '[The product]',
        title: 'A security platform that fixes what it finds.',
        paragraphs: [
          "DepthFirst connects to a team's GitHub repositories and scans their code, dependencies, containers and secrets, then opens pull requests that repair what it finds. An AI Security Reviewer comments on every pull request.",
        ],
      },
      {
        tag: '[01 · Repositories]',
        title: 'From a log to a to-do list.',
        paragraphs: [
          'A repository now opens on its overview: vulnerabilities by severity, how many dependencies are vulnerable and how many of those are direct, and the fixes merged, open or failed. Below it, every available update, with whether the vulnerable code is reachable, the version to move to and a button to do it.',
        ],
      },
      {
        tag: '[02 · Home]',
        title: 'A home that starts with the most urgent thing.',
        paragraphs: [
          "The dashboard leads with the day's security to-do list, the most urgent finding first with a one-click fix, beside live incidents that say whether a public attack reaches you, failed scans, and posture trends. It took six passes to get the balance right.",
        ],
      },
      {
        tag: '[03 · Security Reviewer]',
        title: "Making the AI's work visible.",
        paragraphs: [
          "The Security Reviewer comments on pull requests on its own. Its analytics show what it did over any period: pull requests reviewed, comments made and addressed, feedback and what it learned, with each review's findings.",
        ],
      },
      {
        tag: '[Outcome]',
        title: 'From pre-seed to a $500m valuation.',
        paragraphs: [
          "We've designed DepthFirst's product, brand and marketing from its earliest days through a $40m Series A, an $80m Series B and a $500m valuation, as it grew from scanning code into a platform that finds, fixes and reviews.",
        ],
      },
    ],
    shots: [
      {
        id: 'df-1',
        title: 'DepthFirst Security Intelligence Console',
        caption: 'Repository vulnerability overview & automated pull-request repairs',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_DEPTHFIRST,
        tintColor: '#6e56cf',
        variant: 'interface',
      },
      {
        id: 'df-2',
        title: 'AI Security Reviewer Analytics & Workflows',
        caption: 'Semantic dark & light mode design system across 1,600+ tokens',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_DEPTHFIRST,
        tintColor: '#4f46e5',
        variant: 'monitor',
      },
    ],
    nextSlug: 'makereign-academy',
  },
  {
    id: 'makereign-academy',
    slug: 'makereign-academy',
    number: '003',
    title: 'MakeReign Academy',
    year: '2023',
    headline: 'A 3D Web Experience Meets Talent Acquisition at MakeReign',
    servicesLine: 'Web Design • Webflow Development',
    accentColor: '#8d8b55',
    glowColor: 'rgba(141, 139, 85, 0.32)',
    liveUrl: 'https://mr-graduate-programme.netlify.app/',
    meta: {
      client: 'MakeReign',
      year: '2023',
      services: ['Web Design', 'Development'],
      results: ['Interactive 3D Webflow & Three.js Experience'],
    },
    lead: 'As part of MakeReign’s new initiative, Labs focused on upskilling internal talent, I contributed to launching the MakeReign Academy site, designed to attract top design graduates to the agency. Alongside this, I explored and implemented 3D web experiences using Three.js and Spline, bringing interactive 3D websites to life in Webflow.',
    chapters: [
      {
        tag: '[The initiative]',
        title: 'Attracting the next generation of product designers.',
        paragraphs: [
          'MakeReign Academy was built to give emerging designers a clear pathway into high-craft digital product design. The site pairs editorial typography with interactive 3D artifacts that respond as candidates explore the curriculum.',
        ],
      },
      {
        tag: '[01 · 3D Craft]',
        title: 'Three.js and Spline inside Webflow.',
        paragraphs: [
          'Real-time 3D shaders and dot-matrix portrait sculptures anchor each chapter of the graduate programme, running smoothly across desktop and mobile.',
        ],
      },
    ],
    shots: [
      {
        id: 'mr-1',
        title: 'MakeReign Academy 3D Graduate Portal',
        caption: 'Interactive Three.js dot-matrix sculpture & graduate application flow',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_MONITOR,
        tintColor: '#8d8b55',
        variant: 'monitor',
      },
    ],
    nextSlug: 'refresh',
  },
  {
    id: 'refresh',
    slug: 'refresh',
    number: '004',
    title: 'Refresh',
    year: '2024',
    headline: 'Boosting Online Presence with a Bold Interactive One-Pager',
    servicesLine: 'Web Design',
    accentColor: '#1d4ed8',
    glowColor: 'rgba(29, 78, 216, 0.38)',
    liveUrl: 'https://refresh-beta.vercel.app/',
    meta: {
      client: 'Refresh',
      year: '2024',
      services: ['Web Design'],
      results: ['One Page Love Featured', 'Love Letter #63 Spotlight'],
    },
    lead: 'Refresh, a digital product design studio in Johannesburg, had a holding page: its name, one line about what it does, a photo and "launching soon". I designed a bold, interactive one-pager to show who they are, what they do and who for, and worked closely with Salt & Pepper’s developers to build it.',
    chapters: [
      {
        tag: '[01 · The team]',
        title: 'Meet the people at their desks.',
        paragraphs: [
          'The team section is a photo of the studio at work, with a hotspot over each person to find out who they are and what they do. The bubbles and the way they animate are taken from Figma, where you see your collaborators’ cursors and names move around a shared file, so the studio feels like you’ve just opened their working file.',
        ],
      },
      {
        tag: '[02 · The work]',
        title: 'What they do, and who for.',
        paragraphs: [
          'Two disciplines, product design and branding, each with what it covers. Then the partners, from Standard Bank and Spotify to Accenture, Airbnb and Nestlé, each with a line on what was made.',
        ],
      },
      {
        tag: '[03 · Proof]',
        title: "The studio, and its clients' words.",
        paragraphs: [
          'A gallery of the studio at work scrolls by, then clients have their say in a testimonial slider.',
        ],
      },
      {
        tag: '[04 · The ask]',
        title: "Get in touch, and let's get to work.",
        paragraphs: [
          'It ends where every section points: getting in touch, with the project’s type, budget and timeline asked up front, over the studio’s sign-off, "Tech Forward. Design Led. Human Made."',
        ],
      },
      {
        tag: '[Outcome]',
        title: 'Featured on One Page Love.',
        paragraphs: [
          'One Page Love featured the site in its Portfolio collection on 31 October 2024, calling out the team’s hotspots and the testimonial slider ("very impressive"), and spotlighted it in its Love Letter #63.',
        ],
      },
    ],
    shots: [
      {
        id: 'rf-1',
        title: 'Refresh Studio Live Figma-Cursor Team Hotspots',
        caption: 'Interactive studio photograph with live collaborator cursor bubbles',
        aspectRatio: '4 / 3',
        imageUrl: IMG_REFRESH_BLUE,
        tintColor: '#1d4ed8',
        variant: 'editorial',
      },
      {
        id: 'rf-2',
        title: 'Refresh One-Pager Partner Matrix & Testimonial Slider',
        caption: 'Tech Forward. Design Led. Human Made.',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_DEPTHFIRST,
        tintColor: '#2563eb',
        variant: 'interface',
      },
    ],
    nextSlug: 'scza',
  },
  {
    id: 'scza',
    slug: 'scza',
    number: '005',
    title: 'SCZA',
    year: '2023',
    headline: "An online home for South Africa's fastest-growing startup community.",
    servicesLine: 'Web Design • Development',
    accentColor: '#9a3412',
    glowColor: 'rgba(154, 52, 18, 0.35)',
    liveUrl: 'https://scza.netlify.app/',
    meta: {
      client: 'SCZA',
      year: '2023',
      services: ['Web Design', 'Development'],
      results: ['South Africa Startup Ecosystem Hub'],
    },
    lead: "Startup Club ZA brings South Africa's founders, investors and enablers together every month. I helped design and build its online platform, with ecosystem news, upcoming events and partners in one place and a newsletter to grow the community between meetups.",
    chapters: [
      {
        tag: '[The community]',
        title: 'Connecting founders, investors and enablers.',
        paragraphs: [
          'From Cape Town to Johannesburg, Startup Club ZA hosts monthly gatherings and pitch nights. The platform centralises event RSVPs, ecosystem dispatches, and partner resources in a fast, editorial layout.',
        ],
      },
    ],
    shots: [
      {
        id: 'scza-1',
        title: 'Startup Club ZA Community Platform',
        caption: 'Ecosystem news, monthly founder meetups, and investor directory',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_MONITOR,
        tintColor: '#9a3412',
        variant: 'monitor',
      },
    ],
    nextSlug: 'rumor',
  },
  {
    id: 'rumor',
    slug: 'rumor',
    number: '006',
    title: 'Rumor',
    year: '2026',
    headline: 'Event infrastructure powering 1,000+ of the most exclusive events',
    servicesLine: 'UI/UX Design',
    accentColor: '#d6d3d1',
    glowColor: 'rgba(214, 211, 209, 0.28)',
    meta: {
      client: 'Rumor',
      year: '2026',
      services: ['UI/UX Design'],
      results: ['$3M client Investment'],
    },
    lead: 'After cycling through agencies and using freelancers, Rumor consolidated all of their design & engineering to Parallel Studio. We rebuilt their entire platform for the Summer 2.0 release.',
    chapters: [
      {
        tag: '[The brief]',
        title: 'One team for the whole platform.',
        paragraphs: [
          'After cycling through agencies and freelancers, Rumor moved all of its design and engineering to Parallel Studio. The brief: rebuild the platform behind 1,000+ of the most exclusive events for its Summer 2.0 release. That’s the host portal on the web, and the host and guest apps.',
        ],
      },
      {
        tag: '[01 · Events]',
        title: 'From a wall of posters to live events.',
        paragraphs: [
          'The old dashboard was a grid of posters, each with a name and a date. Now every event is a card in its own flyer’s colours: how soon it starts, where, how many are invited, requesting and confirmed, and invite, check-in and share a click away.',
        ],
      },
      {
        tag: '[06 · Home]',
        title: 'Posters first, on a wheel you can spin.',
        paragraphs: [
          'In the app, Home opens on the events Rumor is spotlighting, their posters standing on a 3D wheel. Drag it and it carries your momentum, with a click you can feel as each poster passes the front, then settles on the nearest one, the page glowing softly in its colours.',
        ],
      },
      {
        tag: '[09 · The ticket]',
        title: 'The code, made into an orb.',
        paragraphs: [
          'The QR code became an orb: 2,400 grains in the event’s colour around the Rumor R, which gather when the ticket opens and scatter under your finger. The ticket’s code rides in a faint colour pattern beneath them, which the host’s iPhone reads from live video, alongside ordinary QR codes.',
        ],
      },
      {
        tag: '[11 · Design system]',
        title: 'One system, light and dark.',
        paragraphs: [
          'Web and app share one design system: semantic colours for light and dark, a serif for display beside a clean sans for everything else, nearly 4,800 icons in four styles, and around 1,650 component variants.',
        ],
      },
      {
        tag: '[Outcome]',
        title: 'Live for Summer 2.0.',
        paragraphs: [
          'The rebuilt platform shipped as Rumor’s Summer 2.0 release, behind 1,000+ of the most exclusive events, with design and engineering now in one place.',
        ],
      },
    ],
    shots: [
      {
        id: 'rm-1',
        title: 'Rumor Summer 2.0 iOS App — 3D Poster Wheel & Particle Orb Ticket',
        caption: '2,400-grain interactive particle orb QR code & 3D event flyer wheel',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_RUMOR,
        tintColor: '#e5e5e5',
        variant: 'mobile',
      },
      {
        id: 'rm-2',
        title: 'Rumor Host Portal & Live Guest Check-In',
        caption: 'Real-time guest curation, floor plan seating, and post-event media value impact report',
        aspectRatio: '3 / 4',
        imageUrl: IMG_RUMOR_ARTIST,
        tintColor: '#d6d3d1',
        variant: 'editorial',
      },
    ],
    nextSlug: 'pollen',
  },
  {
    id: 'pollen',
    slug: 'pollen',
    number: '007',
    title: 'Pollen',
    year: '2025',
    headline: 'An agentic platform turning your top customers into social proof',
    servicesLine: 'Brand • UI/UX Design',
    accentColor: '#a39e18',
    glowColor: 'rgba(163, 158, 24, 0.34)',
    meta: {
      client: 'Pollen',
      year: '2025',
      services: ['Brand Identity', 'UI/UX Design'],
      results: ['Zero-to-One Agentic Growth OS'],
    },
    lead: 'I helped take Pollen from idea to design partners in a matter of months, building a product that helps companies turn real customer love into social proof that drives demand in a crowded world.',
    chapters: [
      {
        tag: '[The platform]',
        title: 'The AI Customer Growth OS.',
        paragraphs: [
          'Pollen identifies moments of customer delight across product usage, support threads, and calls, then orchestrates authentic case studies, referrals, and social proof campaigns with agentic workflows.',
        ],
      },
    ],
    shots: [
      {
        id: 'pl-1',
        title: 'Pollen — The AI Customer Growth OS',
        caption: 'Agentic customer advocacy workflows and automated social proof engine',
        aspectRatio: '16 / 10',
        imageUrl: IMG_SHOT_DEPTHFIRST,
        tintColor: '#a39e18',
        variant: 'interface',
      },
    ],
    nextSlug: 'remyshoots',
  },
];

export const PROFILE_DATA = {
  bio: 'A multi-disciplinary designer and Awwwards Juror with over 7 years of experience crafting digital products for agencies, studios and startups.',
  engagements: [
    'SPOTIFY',
    'PEUGEOT',
    'MINI',
    'HONDA',
    'STANDARD BANK',
    'WOOLWORTHS',
  ],
  achievements: [
    { label: 'AWWWARDS JURY' },
    { label: 'CSSDA WEBSITE OF THE DAY' },
    { label: 'AWWWARDS NOMINEE' },
    { label: 'AWWWARDS HONORABLE MENTION' },
    { label: 'CSSDA SPECIAL KUDOS' },
    { label: 'CSSDA BEST UI DESIGN X2' },
    { label: 'CSSDA BEST INNOVATION X2' },
    { label: 'CSSDA BEST UX DESIGN X2' },
    {
      label: '$80M CLIENT SERIES B',
      url: 'https://depthfirst.com/post/series-b-announcement',
    },
    {
      label: '$3M CLIENT INVESTMENT',
      url: 'https://traded.co/vc/deal/rumor-secures-3-million-investment-from-pete-davidson-and-others-for-event-platform-expansion/',
    },
  ],
  history: [
    { role: 'PARALLEL STUDIO', period: '2024–PRESENT' },
    { role: 'REFRESH', period: '2023–2024' },
    { role: 'MAKEREIGN', period: '2020–2023' },
    { role: 'FREELANCING', period: '2018–PRESENT' },
  ],
  socials: [
    {
      label: 'LINKEDIN',
      url: 'https://www.linkedin.com/in/thapelo-marumo-3a1a23165/',
    },
    {
      label: 'EMAIL',
      url: 'mailto:hello@arcmarumo.com',
    },
    {
      label: 'AWWWARDS',
      url: 'https://www.awwwards.com/Arc_Marumo/',
    },
    {
      label: 'DRIBBBLE',
      url: 'https://dribbble.com/_thapelomarumo',
    },
  ],
  tapeDate: '03/08/1997',
  tapeCredits: {
    starring: 'Spotify · Peugeot · Mini · Honda · Standard Bank · Woolworths',
    honours:
      'Awwwards Jury · CSSDA Website of the Day · Awwwards Nominee · Awwwards Honorable Mention · CSSDA Special Kudos · CSSDA Best UI Design x2 · CSSDA Best Innovation x2 · CSSDA Best UX Design x2 · $80M client series B · $3M client Investment',
    availability: 'Available for new opportunities',
    legal:
      'Arc Home Video presents an Arc production · starring Spotify, Peugeot, Mini, Honda, Standard Bank, Woolworths · design and development Arc · now at Parallel Studio · © 2026 Arc Home Video · all rights reserved · unauthorised duplication, hire or broadcast of this portfolio is not permitted',
    barcode: '0 26 1997 0308 4',
    specs: ['Colour', 'Hi-Fi Stereo', 'PAL'],
  },
};

export const NEWS_WATCH_TICKER: string[] = [
  'ARCMARUMO.COM WINS CSSDA WEBSITE OF THE DAY',
  'ARCMARUMO.COM WINS CSSDA BEST UI DESIGN/BEST UX DESIGN/BEST INNOVATION',
  'ARCMARUMO.COM FEATURED ON CODROPS',
  'ARCMARUMO.COM IS AN AWWWARDS NOMINEE',
  'ARCMARUMO.COM FEATURED IN MUZLI PICKS',
  'DEPTHFIRST RAISED $40 MILLION SERIES A',
  'DEPTHFIRST RAISED $80 MILLION SERIES B',
  'REMYSHOOTS WINS CSSDA SPECIAL KUDOS / BEST UI DESIGN/BEST INNOVATION / BEST UX DESIGN',
  'RUMOR SECURES $3M CLIENT INVESTMENT',
  'REMYSHOOTS IS AN AWWWARDS SITE OF THE DAY NOMINEE',
  'REMYSHOOTS WINS AWWWARDS HONORABLE MENTION',
];

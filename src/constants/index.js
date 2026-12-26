// const base = import.meta.env.BASE_URL;

// const navLinks = [
//   {
//     id: 1,
//     name: "Projects",
//     type: "finder",
//   },
//   {
//     id: 3,
//     name: "Contact",
//     type: "contact",
//   },
//   {
//     id: 4,
//     name: "Resume",
//     type: "resume",
//   },
// ];

// const navIcons = [
//   {
//     id: 1,
//     img: `${base}icons/wifi.svg`,
//   },
//   {
//     id: 2,
//     img: `${base}icons/search.svg`,
//   },
//   {
//     id: 3,
//     img: `${base}icons/user.svg`,
//   },
//   {
//     id: 4,
//     img: `${base}icons/mode.svg`,
//   },
// ];

// const dockApps = [
//   {
//     id: "finder",
//     name: "Portfolio",
//     icon: "finder.png",
//     canOpen: true,
//     showOnMobile: true,
//   },
//   {
//     id: "safari",
//     name: "Articles",
//     icon: "safari.png",
//     canOpen: true,
//     showOnMobile: true,
//   },
//   {
//     id: "photos",
//     name: "Gallery",
//     icon: "photos.png",
//     canOpen: true,
//     showOnMobile: true,
//   },
//   {
//     id: "contact",
//     name: "Contact",
//     icon: "contact.png",
//     canOpen: true,
//     showOnMobile: true,
//   },
//   {
//     id: "terminal",
//     name: "Skills",
//     icon: "terminal.png",
//     canOpen: true,
//     showOnMobile: false,
//   },
//   {
//     id: "trash",
//     name: "Archive",
//     icon: "trash.png",
//     canOpen: false,
//     showOnMobile: false,
//   },
// ];

// const blogPosts = [
//   {
//     id: 1,
//     date: "2026",
//     title: "Einstein's Block Universe and the Illusion of Free Will",
//     image: `${base}images/4LB3RT.png`,
//     link: "https://sudhanshudubey.github.io/Blog/",
//   },
//   {
//     id: 2,
//     date: "2026",
//     title: "Quantum Entanglement",
//     image: `${base}images/entanglement.png`,
//     link: "https://sudhanshudubey.github.io/Blog/",
//   },
//   {
//     id: 3,
//     date: "2026",
//     title: "Exploring the Architecture of Reality",
//     image: `${base}images/Personal Illustrations  1 - Eduardo Soldatti.png`,
//     link: "https://sudhanshudubey.github.io/Blog/",
//   },
// ];

// const techStack = [
//   {
//     category: "Frontend",
//     items: ["React.js", "Next.js", "TypeScript"],
//   },
//   {
//     category: "AI & Deep Learning",
//     items: ["RAG", "RLM", "Supervised Fine-Tuning (SFT)"],
//   },
//   {
//     category: "Styling",
//     items: ["Tailwind CSS", "Sass", "CSS"],
//   },
//   {
//     category: "Backend",
//     items: ["Node.js", "Express", "NestJS", "Hono"],
//   },
//   {
//     category: "Database",
//     items: ["MongoDB", "PostgreSQL"],
//   },
//   {
//     category: "Language",
//     items: ["Python", "Java", "JavaScript"],
//   },
// ];

// const socials = [
//   {
//     id: 1,
//     text: "Github",
//     icon: `${base}icons/github.svg`,
//     bg: "#f4656b",
//     link: "https://github.com/sudhanshudubey",
//   },
//   {
//     id: 2,
//     text: "Platform",
//     icon: `${base}icons/atom.svg`,
//     bg: "#4bcb63",
//     link: "https://sudhanshudubey.github.io/Blog/",
//   },
//   {
//     id: 3,
//     text: "Twitter/X",
//     icon: `${base}icons/twitter.svg`,
//     bg: "#ff866b",
//     link: "https://x.com/iamcyrusdux",
//   },
//   {
//     id: 4,
//     text: "LinkedIn",
//     icon: `${base}icons/linkedin.svg`,
//     bg: "#05b6f6",
//     link: "https://www.linkedin.com/in/sudhanshu-dubey-8a2296186/",
//   },
// ];

// const photosLinks = [
//   {
//     id: 1,
//     icon: `${base}icons/gicon1.svg`,
//     title: "Library",
//   },
//   {
//     id: 2,
//     icon: `${base}icons/gicon2.svg`,
//     title: "Memories",
//   },
//   {
//     id: 3,
//     icon: `${base}icons/file.svg`,
//     title: "Places",
//   },
//   {
//     id: 4,
//     icon: `${base}icons/gicon4.svg`,
//     title: "People",
//   },
//   {
//     id: 5,
//     icon: `${base}icons/gicon5.svg`,
//     title: "Favorites",
//   },
// ];

// const gallery = [
//   {
//     id: 1,
//     img: `${base}images/IMG_3006.JPG`,
//   },
//   {
//     id: 2,
//     img: `${base}images/IMG_2486.JPG`,
//   },
//   {
//     id: 3,
//     img: `${base}images/IMG_2653.JPG`,
//   },
//   {
//     id: 4,
//     img: `${base}images/IMG_2985.jpg`,
//   },
// ];

// export {
//   navLinks,
//   navIcons,
//   dockApps,
//   blogPosts,
//   techStack,
//   socials,
//   photosLinks,
//   gallery,
// };

// const WORK_LOCATION = {
//   id: 1,
//   type: "work",
//   name: "Work",
//   icon: `${base}icons/work.svg`,
//   kind: "folder",
//   children: [
//     // ▶ Project 1
//     {
//       id: 5,
//       name: "Gta_landing_page",
//       icon: `${base}images/folder.png`,
//       kind: "folder",
//       position: "top-10 left-10",
//       windowPosition: "top-[5vh] left-5",
//       children: [
//         {
//           id: 1,
//           name: "Gta_landing_page.txt",
//           icon: `${base}images/txt.png`,
//           kind: "file",
//           fileType: "txt",
//           position: "top-5 left-10",
//           description: [
//             "The GTA landing page is a sleek and modern platform designed for showcasing the latest GTA releases.",
//             "Instead of a cluttered, outdated site, users get a visually stunning experience with easy access to game details, trailers, and news.",
//             "The page features immersive visuals, intuitive navigation, and dynamic content sections that highlight the excitement of the GTA universe.",
//             "It's built with Next.js and Tailwind, ensuring fast performance, responsive design, and a clean, premium look.",
//           ],
//         },
//         {
//           id: 2,
//           name: "gta6.com",
//           icon: `${base}images/safari.png`,
//           kind: "file",
//           fileType: "url",
//           href: "https://sudhanshu-gta-clone.netlify.app",
//           position: "top-10 right-20",
//         },
//       ],
//     },

//     // ▶ Project 2
//     {
//       id: 6,
//       name: "Divinark AI",
//       icon: `${base}images/folder.png`,
//       kind: "folder",
//       position: "top-10 left-40",
//       windowPosition: "top-[20vh] left-45",
//       children: [
//         {
//           id: 1,
//           name: "Divinark AI Project.txt",
//           icon: `${base}images/txt.png`,
//           kind: "file",
//           fileType: "txt",
//           position: "top-5 right-10",
//           description: ["", "", "", ""],
//         },
//         {
//           id: 2,
//           name: "in development",
//           icon: `${base}images/safari.png`,
//           kind: "file",
//           fileType: "url",
//           href: "",
//           position: "top-20 left-20",
//         },
//       ],
//     },

//     // ▶ Project 3
//     {
//       id: 7,
//       name: "Cryptoverse",
//       icon: `${base}images/folder.png`,
//       kind: "folder",
//       position: "top-10 left-70",
//       windowPosition: "top-[33vh] left-70",
//       children: [
//         {
//           id: 1,
//           name: "Cryptoverse Project.txt",
//           icon: `${base}images/txt.png`,
//           kind: "file",
//           fileType: "txt",
//           position: "top-5 left-10",
//           description: [
//             "Cryptoverse is a dynamic crypto dashboard that offers global market stats, trending coins, and the latest news in one polished experience.",
//             "Instead of fragmented market tools, users get a central spot for crypto prices, exchange data, and real-time sentiment updates.",
//             "The app shows top 10 cryptocurrencies, detailed coin pages, market overview cards, and a dedicated news feed for staying ahead of market moves.",
//             "It's built as a responsive React web app with live API data, crisp visuals, and fast navigation across markets, exchanges, and news.",
//           ],
//         },
//         {
//           id: 2,
//           name: "cryptoverse.netlify.app",
//           icon: `${base}images/safari.png`,
//           kind: "file",
//           fileType: "url",
//           href: "https://sudhanshu-cryptoverse.netlify.app",
//           position: "top-10 right-20",
//         },
//       ],
//     },

//     // ▶ Project 4
//     {
//       id: 8,
//       name: "Divinark VC",
//       icon: `${base}images/folder.png`,
//       kind: "folder",
//       position: "top-40 left-20",
//       windowPosition: "top-[30vh] left-5",
//       children: [
//         {
//           id: 1,
//           name: "Divinark VC Project.txt",
//           icon: `${base}images/txt.png`,
//           kind: "file",
//           fileType: "txt",
//           position: "top-5 left-10",
//           description: [
//             "Divinark VC is a modern venture capital portal designed for fast investor onboarding and seamless dealflow tracking.",
//             "It centralizes sign-in, deal review, and portfolio management with a clean, professional experience.",
//             "The interface is built to feel familiar yet efficient, helping investors and founders move from interest to investment quickly.",
//             "It's developed with React and modern web tooling to ensure responsive performance and polished interaction.",
//           ],
//         },
//         {
//           id: 2,
//           name: "divinark-vc.netlify.app",
//           icon: `${base}images/safari.png`,
//           kind: "file",
//           fileType: "url",
//           href: "https://divinark-vc.netlify.app/sign-in?redirect_url=https%3A%2F%2Fdivinark-vc.netlify.app%2F",
//           position: "top-20 right-20",
//         },
//       ],
//     },

//     // ▶ Project 5
//     {
//       id: 9,
//       name: "Web3 Crowdfund",
//       icon: `${base}images/folder.png`,
//       kind: "folder",
//       position: "top-40 left-60",
//       windowPosition: "top-[46vh] left-40",
//       children: [
//         {
//           id: 1,
//           name: "Web3 Crowdfund Project.txt",
//           icon: `${base}images/txt.png`,
//           kind: "file",
//           fileType: "txt",
//           position: "top-5 left-10",
//           description: [
//             "Web3 Crowdfund is a blockchain-powered fundraising platform for decentralized campaigns and community-led projects.",
//             "It makes it easy to create, back, and manage campaigns with transparent token-based funding mechanics.",
//             "By combining decentralized finance with intuitive design, it opens fundraise flows to both creators and supporters.",
//             "The build is centered on Web3 infrastructure, smart contract integration, and responsive UX.",
//           ],
//         },
//         {
//           id: 2,
//           name: "web3-crowdfund.com",
//           icon: `${base}images/safari.png`,
//           kind: "file",
//           fileType: "url",
//           href: "https://thirdweb.com/login?next=%2Fcontracts%2Fdeploy%2FQmUNb6tbkwcdUnyAtYzKtLasxHNmLknwbfziaQUzMF3f8n",
//           position: "top-20 right-20",
//         },
//       ],
//     },
//     // ▶ Project 6
//     {
//       id: 10,
//       name: "Forecasting platform",
//       icon: `${base}images/folder.png`,
//       kind: "folder",
//       position: "top-40 left-80",
//       windowPosition: "top-[60vh] left-10",
//       children: [
//         {
//           id: 1,
//           name: "Forecasting platform.txt",
//           icon: `${base}images/txt.png`,
//           kind: "file",
//           fileType: "txt",
//           position: "top-5 left-10",
//           description: [
//             "I turned two years of sales data into a clean system that predicts future demand across global markets for a sustainable footwear brand.",
//             "By tracking holiday shopping spikes and seasonal differences between hemispheres, I helped the company move from guessing to making smart, data-backed decisions.",
//           ],
//         },
//         {
//           id: 2,
//           name: "Forecasting platform",
//           icon: `${base}images/safari.png`,
//           kind: "file",
//           fileType: "url",
//           href: "https://vivaia-demand-forecasting.vercel.app",
//           position: "top-20 right-20",
//         },
//       ],
//     },
//   ],
// };

// const ABOUT_LOCATION = {
//   id: 2,
//   type: "about",
//   name: "About me",
//   icon: `${base}icons/info.svg`,
//   kind: "folder",
//   children: [
//     {
//       id: 1,
//       name: "Aawwkward",
//       icon: `${base}images/IMG_3006.JPG`,
//       kind: "file",
//       fileType: "img",
//       position: "top-10 left-5",
//       imageUrl: `${base}images/IMG_3006.JPG`,
//     },
//     {
//       id: 2,
//       name: "Cringe",
//       icon: `${base}images/IMG_2653.JPG`,
//       kind: "file",
//       fileType: "img",
//       position: "top-28 right-72",
//       imageUrl: `${base}images/IMG_2653.JPG`,
//     },
//     {
//       id: 3,
//       name: "Google_conference.png",
//       icon: `${base}images/IMG_2985.jpg`,
//       kind: "file",
//       fileType: "img",
//       position: "top-52 left-80",
//       imageUrl: `${base}images/IMG_2985.jpg`,
//     },
//     {
//       id: 4,
//       name: "about-me.txt",
//       icon: `${base}images/txt.png`,
//       kind: "file",
//       fileType: "txt",
//       position: "top-60 left-5",
//       subtitle: "Meet the Developer Behind the Code",
//       image: `${base}images/IMG_2486.JPG`,
//       description: [
//         "Hey! I'm Sudhanshu 👋, a web developer who enjoys building sleek, interactive websites that actually work well.",
//         "I specialize in JavaScript, React, and Next.js—and I love making things feel smooth, fast, and just a little bit delightful.",
//         "I'm big on clean UI, good UX, and writing code that doesn't need a search party to debug.",
//         "Outside of dev work, you'll find me tweaking layouts at 2AM, sipping overpriced coffee, or impulse-buying gadgets I absolutely convinced myself I needed 😅",
//       ],
//     },
//   ],
// };

// const RESUME_LOCATION = {
//   id: 3,
//   type: "resume",
//   name: "Resume",
//   icon: `${base}icons/file.svg`,
//   kind: "folder",
//   children: [
//     {
//       id: 1,
//       name: "Resume.pdf",
//       icon: `${base}images/pdf.png`,
//       kind: "file",
//       fileType: "pdf",
//     },
//   ],
// };

// const TRASH_LOCATION = {
//   id: 4,
//   type: "trash",
//   name: "Trash",
//   icon: `${base}icons/trash.svg`,
//   kind: "folder",
//   children: [
//     {
//       id: 1,
//       name: "trash1.png",
//       icon: `${base}images/Wallpaper pc pulple aesthetic y2k.webp`,
//       kind: "file",
//       fileType: "img",
//       position: "top-10 left-10",
//       imageUrl: `${base}images/Wallpaper pc pulple aesthetic y2k.webp`,
//     },
//     {
//       id: 2,
//       name: "trash2.png",
//       icon: `${base}images/levi-ackerman-red-glitch-profile-desktop-wallpaper-4K.jpg`,
//       kind: "file",
//       fileType: "img",
//       position: "top-40 left-80",
//       imageUrl: `${base}images/levi-ackerman-red-glitch-profile-desktop-wallpaper-4K.jpg`,
//     },
//   ],
// };

// export const locations = {
//   work: WORK_LOCATION,
//   about: ABOUT_LOCATION,
//   resume: RESUME_LOCATION,
//   trash: TRASH_LOCATION,
// };

// const INITIAL_Z_INDEX = 1000;

// const WINDOW_CONFIG = {
//   finder: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
//   contact: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
//   resume: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
//   safari: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
//   photos: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
//   terminal: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
//   txtfile: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
//   imgfile: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
// };

// export { INITIAL_Z_INDEX, WINDOW_CONFIG };



const base = import.meta.env.BASE_URL;

const navLinks = [
  {
    id: 1,
    name: "Projects",
    type: "finder",
  },
  {
    id: 3,
    name: "Contact",
    type: "contact",
  },
  {
    id: 4,
    name: "Resume",
    type: "resume",
  },
];

const navIcons = [
  {
    id: 1,
    img: `${base}icons/wifi.svg`,
  },
  {
    id: 2,
    img: `${base}icons/search.svg`,
  },
  {
    id: 3,
    img: `${base}icons/user.svg`,
  },
  {
    id: 4,
    img: `${base}icons/mode.svg`,
  },
];

const dockApps = [
  {
    id: "finder",
    name: "Portfolio",
    icon: "finder.png",
    canOpen: true,
    showOnMobile: true,
  },
  {
    id: "safari",
    name: "Articles",
    icon: "safari.png",
    canOpen: true,
    showOnMobile: true,
  },
  {
    id: "photos",
    name: "Gallery",
    icon: "photos.png",
    canOpen: true,
    showOnMobile: true,
  },
  {
    id: "contact",
    name: "Contact",
    icon: "contact.png",
    canOpen: true,
    showOnMobile: true,
  },
  {
    id: "terminal",
    name: "Skills",
    icon: "terminal.png",
    canOpen: true,
    showOnMobile: false,
  },
  {
    id: "trash",
    name: "Archive",
    icon: "trash.png",
    canOpen: false,
    showOnMobile: false,
  },
];

const blogPosts = [
  {
    id: 1,
    date: "2026",
    title: "Einstein's Block Universe and the Illusion of Free Will",
    image: `${base}images/4LB3RT.png`,
    link: "https://sudhanshudubey.github.io/Blog/",
  },
  {
    id: 2,
    date: "2026",
    title: "Quantum Entanglement",
    image: `${base}images/entanglement.png`,
    link: "https://sudhanshudubey.github.io/Blog/",
  },
  {
    id: 3,
    date: "2026",
    title: "Exploring the Architecture of Reality",
    image: `${base}images/Personal Illustrations  1 - Eduardo Soldatti.png`,
    link: "https://sudhanshudubey.github.io/Blog/",
  },
];

const techStack = [
  {
    category: "Languages",
    items: ["Python", "SQL", "TypeScript", "JavaScript"],
  },
  {
    category: "ML & Data",
    items: ["PyTorch", "scikit-learn", "LightGBM", "pandas", "NumPy", "Databricks"],
  },
  {
    category: "LLMs & Agents",
    items: ["Ollama", "Local LLM inference", "Tool calling", "Agent telemetry", "LLM evaluation"],
  },
  {
    category: "Forecasting",
    items: ["Time-series validation", "Walk-forward backtests", "Baselines"],
  },
  {
    category: "Backend & Ops",
    items: ["FastAPI", "Node.js", "PostgreSQL", "Docker", "GitHub Actions"],
  },
  {
    category: "Frontend",
    items: ["React", "Streamlit"],
  },
];

const socials = [
  {
    id: 0,
    text: "Email",
    icon: `${base}icons/mail.svg`,
    bg: "#475569",
    link: "mailto:sudhanshudubey919@gmail.com",
  },
  {
    id: 1,
    text: "Github",
    icon: `${base}icons/github.svg`,
    bg: "#f4656b",
    link: "https://github.com/sudhanshudubey",
  },
  {
    id: 2,
    text: "Blog",
    icon: `${base}icons/atom.svg`,
    bg: "#4bcb63",
    link: "https://sudhanshudubey.github.io/Blog/",
  },
  {
    id: 3,
    text: "Twitter/X",
    icon: `${base}icons/twitter.svg`,
    bg: "#ff866b",
    link: "https://x.com/iamcyrusdux",
  },
  {
    id: 4,
    text: "LinkedIn",
    icon: `${base}icons/linkedin.svg`,
    bg: "#05b6f6",
    link: "https://www.linkedin.com/in/sudhanshu-dubey-8a2296186/",
  },
];

const photosLinks = [
  {
    id: 1,
    icon: `${base}icons/gicon1.svg`,
    title: "Library",
  },
  {
    id: 2,
    icon: `${base}icons/gicon2.svg`,
    title: "Memories",
  },
  {
    id: 3,
    icon: `${base}icons/file.svg`,
    title: "Places",
  },
  {
    id: 4,
    icon: `${base}icons/gicon4.svg`,
    title: "People",
  },
  {
    id: 5,
    icon: `${base}icons/gicon5.svg`,
    title: "Favorites",
  },
];

const gallery = [
  { id: 1, img: `${base}images/IMG_2985.jpg`, title: "At Google" },
  { id: 2, img: `${base}images/IMG_2486.JPG`, title: "Portrait" },
  { id: 3, img: `${base}images/4LB3RT.png`, title: "Einstein's block universe (blog)" },
  { id: 4, img: `${base}images/entanglement.png`, title: "Quantum entanglement (blog)" },
];

export {
  navLinks,
  navIcons,
  dockApps,
  blogPosts,
  techStack,
  socials,
  photosLinks,
  gallery,
};

const WORK_LOCATION = {
  id: 1,
  type: "work",
  name: "Work",
  icon: `${base}icons/work.svg`,
  kind: "folder",
  children: [
    // ▶ Project 1
    {
      id: 5,
      name: "Speaker ID",
      icon: `${base}images/folder.png`,
      kind: "folder",
      position: "top-10 left-10",
      windowPosition: "top-[12vh] left-[6vw]",
      children: [
        {
          id: 1,
          name: "Speaker ID.txt",
          icon: `${base}images/txt.png`,
          kind: "file",
          fileType: "txt",
          position: "top-5 left-10",
          description: [
            "Who is speaking? A speaker recognition project from my deep learning course at emlyon: 35 classmates, 5 short recordings each.",
            "My first model scored 100%. On a simulated new microphone it fell to 28%, and it could still name the speaker from only the quietest 10% of each clip (58%, chance is 3%). It had partly learned the room and the microphone, not the voice.",
            "A pretrained speaker model (WavLM, fine-tuned for speaker verification) held up much better: 96% on the class recordings and 69% on the simulated new microphone.",
            "The demo runs that model in your browser: record two or more people, then it guesses who is talking. No recording leaves your device.",
            "Limits: one recording session per person, only three real new-microphone tests, and it always picks someone, even a stranger.",
          ],
        },
        {
          id: 2,
          name: "live demo",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: "https://sudhanshudubey.github.io/speaking-model/",
          position: "top-10 right-20",
        },
        {
          id: 3,
          name: "github repo",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: "https://github.com/sudhanshudubey/speaking-model",
          position: "top-20 left-20",
        },
      ],
    },

    // ▶ Project 2
    {
      id: 6,
      name: "Divinark AI",
      icon: `${base}images/folder.png`,
      kind: "folder",
      position: "top-10 left-40",
      windowPosition: "top-[16vh] left-[38vw]",
      children: [
        {
          id: 1,
          name: "Divinark AI Project.txt",
          icon: `${base}images/txt.png`,
          kind: "file",
          fileType: "txt",
          href: "",
          position: "top-5 right-10",
          description: ["A local coding agent with real-time inference monitoring",
                        "tool-execution telemetry, and evidence-based failure investigation","all wrapped in a retro CRT dashboard."
                      ],
        },
        {
          id: 2,
          name: "in development",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: "https://github.com/sudhanshudubey/Divinark",
          position: "top-20 left-20",
        },
      ],
    },

    // ▶ Project 3
    {
      id: 7,
      name: "Cryptoverse",
      icon: `${base}images/folder.png`,
      kind: "folder",
      position: "top-20 left-70",
      windowPosition: "top-[10vh] left-[82vw]",
      children: [
        {
          id: 1,
          name: "Cryptoverse Project.txt",
          icon: `${base}images/txt.png`,
          kind: "file",
          fileType: "txt",
          position: "top-5 left-10",
          description: [
            "Cryptoverse is a dynamic crypto dashboard that offers global market stats, trending coins, and the latest news in one polished experience.",
            "Instead of fragmented market tools, users get a central spot for crypto prices, exchange data, and real-time sentiment updates.",
            "The app shows top 10 cryptocurrencies, detailed coin pages, market overview cards, and a dedicated news feed for staying ahead of market moves.",
            "It's built as a responsive React web app with live API data, crisp visuals, and fast navigation across markets, exchanges, and news.",
          ],
        },
        {
          id: 2,
          name: "cryptoverse.netlify.app",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: "https://sudhanshu-cryptoverse.netlify.app",
          position: "top-10 right-20",
        },
      ],
    },

    // ▶ Project 4
    {
      id: 8,
      name: "Divinark VC",
      icon: `${base}images/folder.png`,
      kind: "folder",
      position: "top-40 left-20",
      windowPosition: "top-[76vh] left-[14vw]",
      children: [
        {
          id: 1,
          name: "Divinark VC Project.txt",
          icon: `${base}images/txt.png`,
          kind: "file",
          fileType: "txt",
          position: "top-5 left-10",
          description: [
            "Divinark VC is a modern venture capital portal designed for fast investor onboarding and seamless dealflow tracking.",
            "It centralizes sign-in, deal review, and portfolio management with a clean, professional experience.",
            "The interface is built to feel familiar yet efficient, helping investors and founders move from interest to investment quickly.",
            "It's developed with React and modern web tooling to ensure responsive performance and polished interaction.",
          ],
        },
        {
          id: 2,
          name: "divinark-vc.netlify.app",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: "https://divinark-vc.netlify.app/sign-in?redirect_url=https%3A%2F%2Fdivinark-vc.netlify.app%2F",
          position: "top-20 right-20",
        },
      ],
    },

    // ▶ Project 5
    {
      id: 9,
      name: "Do Patterns Survive?",
      icon: `${base}images/folder.png`,
      kind: "folder",
      position: "top-40 left-60",
      windowPosition: "top-[66vh] left-[58vw]",
      children: [
        {
          id: 1,
          name: "Do Patterns Survive.txt",
          icon: `${base}images/txt.png`,
          kind: "file",
          fileType: "txt",
          position: "top-5 left-10",
          description: [
            "Two published claims, one test. A 2015 paper says the galaxy PG 1553+113 brightens every 2.18 years. A 2002 paper says stocks do better from November to April. I froze each pattern at its original data and checked it on the years that came after.",
            "The galaxy's rhythm held up: only about 0.6% of 2,000 simulated galaxies with no rhythm matched as well. The stock market pattern was much weaker: about 8% of shuffled markets did just as well, so it could be luck.",
            "Real doesn't mean useful. Using all past data, the rhythm barely improved forecasts. Using only the last 5 years, it cut squared error by 10 to 16% from 13 weeks ahead. I tried that second version after seeing the first result, and it's borderline significant.",
            "I tested the method too: it finds a known rhythm in prime numbers, and finds nothing in three comparison galaxies.",
            "Time series course project at emlyon, with public data from NASA's Fermi telescope and Kenneth French's library.",
          ],
        },
        {
          id: 2,
          name: "simulator",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: `${base}projects/pattern_simulator.html`,
          position: "top-10 right-20",
        },
        {
          id: 3,
          name: "full report",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: `${base}projects/patterns_report.html`,
          position: "top-20 left-20",
        },
      ],
    },
    // ▶ Project 6
    {
      id: 10,
      name: "Forecasting Platform",
      icon: `${base}images/folder.png`,
      kind: "folder",
      position: "top-40 left-80",
      windowPosition: "top-[80vh] left-[86vw]",
      children: [
        {
          id: 1,
          name: "Forecasting platform.txt",
          icon: `${base}images/txt.png`,
          kind: "file",
          fileType: "txt",
          position: "top-5 left-10",
          description: [
            "I turned two years of sales data into a clean system that predicts future demand across global markets for a sustainable footwear brand.",
            "By tracking holiday shopping spikes and seasonal differences between hemispheres, I helped the company move from guessing to making smart, data-backed decisions.",
          ],
        },
        {
          id: 2,
          name: "Forecasting platform",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: "https://vivaia-demand-forecasting.vercel.app",
          position: "top-20 right-20",
        },
      ],
    },
    // ▶ Project 7
    {
      id: 11,
      name: "ML Class Project",
      icon: `${base}images/folder.png`,
      kind: "folder",
      position: "top-60 left-20",
      windowPosition: "top-[52vh] left-[40vw]",
      children: [
        {
          id: 1,
          name: "ML_Class_Project.txt",
          icon: `${base}images/txt.png`,
          kind: "file",
          fileType: "txt",
          position: "top-5 left-10",
          description: [
            "Read my github repository of this ML class project where I implemented all my learning and knowledge of machine learning to solve a real world problem.",
            "This project is done by using the concepts of supervised learning and regression techniques to predict the outcome."," This project can be better by using some advance techniques of machine learning and deep learning."
          ],
        },
        {
          id: 2,
          name: "ML_Class_Project",
          icon: `${base}images/safari.png`,
          kind: "file",
          fileType: "url",
          href: "https://github.com/sudhanshudubey/ML_class_project",
          position: "top-20 right-20",
        },
      ],
    },
  ],
};

// the order projects appear in: AI/ML work first
const PROJECT_ORDER = ["Divinark AI", "Do Patterns Survive?", "Forecasting Platform", "Speaker ID", "ML Class Project", "Divinark VC", "Cryptoverse"];
const rank = (name) => (PROJECT_ORDER.indexOf(name) + 1 || PROJECT_ORDER.length + 1);
WORK_LOCATION.children.sort((a, b) => rank(a.name) - rank(b.name));

const ABOUT_LOCATION = {
  id: 2,
  type: "about",
  name: "About me",
  icon: `${base}icons/info.svg`,
  kind: "folder",
  children: [
    {
      id: 1,
      name: "about-me.txt",
      icon: `${base}images/txt.png`,
      kind: "file",
      fileType: "txt",
      subtitle: "Evals over vibes",
      description: [
        "Hi, I'm Sudhanshu. I'm doing an MSc in Data Science & AI Strategy at emlyon business school in Paris (2025–2027), and I'm looking for applied AI and LLM engineering work.",
        "Before the master's, I spent three years on web products: building websites and SaaS features for clients through my small studio, Divinark, and working on the CoHire SaaS platform.",
        "Now I build and test LLM agents. My main project, Divinark AI, adds local Ollama inference, telemetry and a failure investigator to a terminal coding agent, and tests how far you can trust the graders that score it.",
        "I also work on forecasting: demand forecasting for VIVAIA, and a retail simulation where a lower forecast error didn't always mean fewer stock-outs.",
        "The rule I try to work by: measure it before you claim it. That's what \"evals over vibes\" on the front page means.",
        "Outside of work, I'm learning French and exploring physics. I'm curious about how reality works at its most basic level, and I write explainers on ideas like Einstein's block universe and quantum entanglement on my blog (open Articles in the Dock).",
      ],
    },
    {
      id: 2,
      name: "at-google.jpg",
      icon: `${base}images/IMG_2985.jpg`,
      kind: "file",
      fileType: "img",
      imageUrl: `${base}images/IMG_2985.jpg`,
    },
    {
      id: 3,
      name: "portrait.jpg",
      icon: `${base}images/IMG_2486.JPG`,
      kind: "file",
      fileType: "img",
      imageUrl: `${base}images/IMG_2486.JPG`,
    },
  ],
};

const RESUME_LOCATION = {
  id: 3,
  type: "resume",
  name: "Resume",
  icon: `${base}icons/file.svg`,
  kind: "folder",
  children: [
    {
      id: 1,
      name: "Resume.pdf",
      icon: `${base}images/pdf.png`,
      kind: "file",
      fileType: "pdf",
    },
  ],
};

const TRASH_LOCATION = {
  id: 4,
  type: "trash",
  name: "Trash",
  icon: `${base}icons/trash.svg`,
  kind: "folder",
  children: [
    {
      id: 1,
      name: "vibes-based-eval.txt",
      icon: `${base}images/txt.png`,
      kind: "file",
      fileType: "txt",
      subtitle: "vibes-based-eval.txt",
      description: [
        "\"It looked right when I tried it.\"",
        "Moved to Trash. See the front page.",
      ],
    },
  ],
};

export const locations = {
  work: WORK_LOCATION,
  about: ABOUT_LOCATION,
  resume: RESUME_LOCATION,
  trash: TRASH_LOCATION,
};

const INITIAL_Z_INDEX = 1000;

const WINDOW_CONFIG = {
  finder: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
  contact: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
  resume: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
  safari: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
  photos: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
  terminal: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
  txtfile: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
  imgfile: { isOpen: false, zIndex: INITIAL_Z_INDEX, data: null },
};

export { INITIAL_Z_INDEX, WINDOW_CONFIG };

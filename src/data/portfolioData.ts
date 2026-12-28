import {
  Monitor,
  Database,
  Wrench,
  Code2,
  Users,
  Smartphone,
  Server
} from 'lucide-react';

export const HERO_DATA = {
  name: "Sekhar Ghosh",
  title: "Sr. Software Engineer",
  description: "Hi, I'm Sekhar Ghosh, a Sr. Software Engineer at Statmagic Sports. I build web and mobile apps that are fast and easy to use. I enjoy solving problems and learning new things.",
  socials: {
    email: "sekhar.gh25@gmail.com",
    github: "https://github.com/sekharg62/",
    linkedin: "https://www.linkedin.com/in/sekhar-ghosh-cse26/",
  }
};

export const SKILLS = [
  {
    title: "Frontend",
    description: "Fast, clean interfaces for web and mobile.",
    icon: Monitor,
    skills: [
      "React.js",
      "Next.js",
      "TypeScript",
      "JavaScript",
      "Tailwind CSS",
      "Material UI",
      "Zustand",
      "HTML & CSS",
    ],
  },
  {
    title: "Mobile Apps",
    description: "Android and iOS apps from one codebase or native.",
    icon: Smartphone,
    skills: [
      "React Native",
      "Flutter",
      "Kotlin",
    ],
  },
  {
    title: "Backend",
    description: "Reliable APIs and secure services.",
    icon: Server,
    skills: [
      "Node.js",
      "Nest.js",
      "Express.js",
      "REST APIs",
      "JWT Auth",
    ],
  },
  {
    title: "Databases",
    description: "Storing and fetching data quickly.",
    icon: Database,
    skills: [
      "PostgreSQL",
      "MongoDB",
      "MySQL",
      "Supabase",
      "Redis",
    ],
  },
  {
    title: "Cloud & Tools",
    description: "Shipping and maintaining apps in production.",
    icon: Wrench,
    skills: [
      "AWS",
      "AWS EC2",
      "AWS S3",
      "AWS Lambda",
      "AWS MediaConvert",
      "Docker",
      "Git & GitHub",
      "Postman",
    ],
  },
  {
    title: "Publishing, SEO & Analytics",
    description: "Launching apps, getting them found, and tracking results.",
    icon: Smartphone,
    skills: [
      "Google Play Console",
      "Apple App Store Connect",
      "TestFlight",
      "App Release Management",
      "SEO",
      "ASO (App Store Optimization)",
      "AI SEO (GEO)",
      "Google Analytics",
      "Google Search Console",
      "PostHog",
    ],
  },
  {
    title: "Languages & CS",
    description: "Strong programming fundamentals.",
    icon: Code2,
    skills: [
      "TypeScript",
      "JavaScript",
      "Java",
      "C / C++",
      "Python",
      "DSA",
      "OOP",
    ],
  },
  {
    title: "How I Work",
    description: "Leading and working well with people.",
    icon: Users,
    skills: [
      "Team Collaboration",
      "Problem Solving",
      "Communication",
      "Time Management",
    ],
  },
];

export const PROJECTS = [
  {
    title: "Racing Moto",
    date: "January 2024",
    description: [
      "Basically this game is for child",
      "Make this game using HTML5 , CSS & JS",
      "Score features also added"
    ],
    link: "https://sekharg62.github.io/car-game-github.io/"
  },
  {
    title: "E-Commerce",
    date: "February 2024",
    description: [
      "A responsive e-commerce frontend built using React.",
      "Features a dynamic shopping cart for adding and managing products.",
      "Users can browse a variety of products with ease."
    ],
    link: "https://noorjahan-bd.netlify.app/"
  },
 /*  {
    title: "Social Media",
    date: "August 2024",
    description: [
      "A comprehensive social media platform which is currently under development.",
      "Currently it is only post page for mobile screen",
      "Built with a modern tech stack including NEXT for the frontend ",
      "Features will include user authentication, profile management, and real-time messaging."
    ],
    link: "https://third-zone-ym8u.vercel.app/"
  }, */
  /* {
    title: "Blog-site",
    date: "August 2024",
    description: [
      "A comprehensive blog platform which is currently under development.",
      "Making using NEXT.js, MONGODB, EXPRESS and NODE.js",
      "Authentication using google, github and manual features available,",
      "Fully responsive this project and dark and light theme available."
    ],
    link: "https://next-blog-ruby-three.vercel.app/"
  }, */
  {
    title: "3D-Portfolio",
    date: "July 2024",
    description: [
      "A comprehensive 3D-Portfolio platform.",
      "Making using NEXT.js",
      "Use here three.js and map.js,"
    ],
    link: "https://portfolio-sekhar-ghoshs-projects.vercel.app/"
  }
];

export const EXPERIENCE = [
  {
    company: "Statmagic Sports LLP (PlayerNation)",
    position: "Sr. Software Engineer",
    duration: "Oct 2026 - Present",
    location: "Onsite – Bangalore, India",
    responsibilities: [
      "Own the PlayerNation mobile app end to end, now used by 20K+ active users. I built it from scratch and manage its releases on both the Google Play Store and the Apple App Store."
    ]
  },
  {
    company: "Statmagic Sports LLP (PlayerNation)",
    position: "Software Engineer",
    duration: "Aug 2025 - Sep 2026",
    location: "Onsite – Bangalore, India",
    responsibilities: [
      "Built and launched the PlayerNation mobile app from scratch using React Native and Tailwind CSS. Players can upload match videos, analyze their football performance, and track match history. Published on the Google Play Store and Apple App Store.",
      "Built fast REST APIs with NestJS and PostgreSQL. Redis caching, better database indexing, and a modular structure cut API response times by 20% while users grew 5–10% every month."
    ]
  },
  {
    company: "Infomaticae Technologies Pvt. Ltd.",
    position: "Software Developer",
    duration: "Oct 2024 - Jul 2025",
    location: "Remote – West Bengal, India",
    responsibilities: [
      "Built an ERP platform for H.K. Exports using React.js, Material UI, and NestJS. It simplified daily work and cut manual reporting effort by 30%.",
      "Built core parts of a psychometric test platform used by 3,000+ students (React.js, ShadCN, Tailwind CSS, Zod) and connected the Paytm payment gateway to the backend APIs.",
      "Made pages load 30% faster, and improved SEO, by using Static Site Generation (SSG)."
    ]
  },
];

export const CLIENT_PROJECTS: {
  client: string;
  title: string;
  category: string;
  description: string;
  techStack: string[];
  link: string;
  year: string;
  highlight?: string;
  image?: string;
}[] = [
  {
    client: "TechFlix BD",
    title: "Streaming Subscription Store",
    category: "E-Commerce & SaaS",
    description:
      "An online store for Netflix, Prime Video and other streaming subscriptions in Bangladesh. Customers can browse products by category, pay securely, track their order, and download their bill. It has instant activation, 24/7 support, WhatsApp chat, and light and dark themes.",
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "PostgreSQL", "Vercel", "Cloudinary", "ExonHost"],
    link: "http://techflixbd.com/",
    year: "2026",
    image: "/clients/techflix.jpg",
  },
  {
    client: "Shreeni Collection",
    title: "Handwoven Saree Store",
    category: "Saree Store",
    description:
      "An online saree boutique for handwoven Bengal Tant and Baluchori silk. Customers can browse by category, save favourites to a wishlist, add to cart, and order with free shipping above ₹1999. It also has a journal (blog) and WhatsApp chat.",
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "PostgreSQL", "AWS EC2", "AWS S3", "GoDaddy"],
    link: "https://www.shreeni-collection.in/",
    year: "2026",
    image: "/clients/shreeni.jpg",
  },
  {
    client: "DigitalAccess DA",
    title: "Digital Subscription E-Commerce Platform",
    category: "E-Commerce & SaaS",
    description:
      "An online store with 100+ premium subscriptions (Netflix, ChatGPT, CapCut, Adobe CC, VPN) in one place. It works in Bengali and English, supports local payments (bKash, Nagad, Rocket), tracks orders, and has a custom admin dashboard for managing products, orders, and content.",
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "PostgreSQL (Supabase)", "JWT Auth", "Vercel", "Cloudinary", "ExonHost"],
    link: "https://digitalaccessda.com",
    year: "2025",
    highlight: "3,283+ happy customers · 200+ daily orders",
    image: "/clients/digitalaccess.jpg",
  },
  {
    client: "1stCollege.com",
    title: "Psychometric Career Assessment Platform",
    category: "EdTech Platform",
    description:
      "An online psychometric test platform. Students take the assessment online, pay securely, and instantly get a personalized report about their strengths and career options.",
    techStack: ["React.js", "ShadCN UI", "Tailwind CSS", "Zod", "Hono", "Express.js", "MongoDB"],
    link: "https://1stcollege.com/psychometric/",
    year: "2024",
    highlight: "3,000+ students assessed",
  },
];

export const EDUCATION = [
  {
    degree: "B.Tech (Computer Science & Engineering)",
    school: "Maulana Abul Kalam Azad University of Technology, West Bengal",
    duration: "2021 – 2025",
    score: "CGPA: 8.2/10",
  },
];

export const RESUME_CONTACT = {
  phone: "+91 62964 46556",
  portfolio: "https://portfolio-website-wheat-ten.vercel.app/",
};

export const STATS = [
  { value: 20, suffix: "K+", label: "Active app users", note: "PlayerNation, live now" },
  { value: 5, suffix: "+", label: "Projects delivered", note: "Stores, subscriptions & EdTech" },
  { value: 2, suffix: "", label: "App stores", note: "Google Play & Apple App Store" },
  { value: 2.5, suffix: "+", label: "Years of experience", note: "Building real products" },
];

/** Design demos: standalone pages in /coconut, /bookshop, /perfume and /train. */
export const CREATIVE_DEMOS = [
  {
    name: "Tanaporen",
    kind: "Saree shop",
    description: "A saree hangs on the line and moves like real cloth. Pull it, pick a weave, then watch the new dye soak in from where you touched.",
    href: "/saree/",
    image: "/creative/saree.jpg",
  },
  {
    name: "KOKO",
    kind: "Product page",
    description: "A coconut water brand told as one film. Scroll and the coconut cracks open, splashes, and fills the bottle.",
    href: "/coconut/",
    image: "/creative/coconut.jpg",
  },
  {
    name: "Spine Street Books",
    kind: "Bookshop",
    description: "Twelve classics orbit the page in 3D. Throw one, open it to its first line, or find one to suit your mood.",
    href: "/bookshop/",
    image: "/creative/bookshop.jpg",
  },
  {
    name: "Obela",
    kind: "Perfume",
    description: "Pick three notes to mix a perfume. The 3D bottle sprays, and the mist repaints the whole page.",
    href: "/perfume/",
    image: "/creative/perfume.jpg",
  },
  {
    name: "The Bhor Mail",
    kind: "Travel",
    description: "Scroll to ride a night train from Kolkata to Darjeeling, and watch the window go from midnight to snow peaks.",
    href: "/train/",
    image: "/creative/train.jpg",
  },
  {
    name: "Loadshedding Records",
    kind: "Music",
    description: "Drop the needle and the whole page moves with the song. Scratch the record, or cut the power and hear it wind down.",
    href: "/music/",
    image: "/creative/music.jpg",
  },
  {
    name: "Dokkhin Khola",
    kind: "Real estate",
    description: "Turn a small 3D flat, step into a room, and see where Kolkata's real sun falls at any hour, in winter or summer.",
    href: "/flat/",
    image: "/creative/flat.jpg",
  },
  {
    name: "Prohor",
    kind: "Watch",
    description: "Scroll to take a mechanical watch apart. Its wheels mesh, tick and show your own time while it floats in pieces.",
    href: "/watch/",
    image: "/creative/watch.jpg",
  },
  {
    name: "Bhap",
    kind: "Tea",
    description: "Pour hot water on the leaves and watch the colour curl through the glass. Stir it, add milk, or turn a blue tea pink with lemon.",
    href: "/tea/",
    image: "/creative/tea.jpg",
  },
  {
    name: "Jonaki",
    kind: "Jewellery",
    description: "Your cursor is a firefly. Hold it to a ring, change the stone, cut and metal, and watch the jeweller's bill add up.",
    href: "/jewellery/",
    image: "/creative/jewellery.jpg",
  },
];

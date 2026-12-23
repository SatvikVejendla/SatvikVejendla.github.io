/**
 * All portfolio content. Kept free of presentation concerns so the 3D die
 * floorplan (regions.ts) and the HUD panels can both read from one source.
 */

export const ACCENT = {
  cyan: "#22d3ee",
  purple: "#a855f7",
  pink: "#f472b6",
  orange: "#f97316",
  green: "#4ade80",
  yellow: "#facc15",
} as const;

export type AccentName = keyof typeof ACCENT;

/** Where the site lives. */
export const SITE = "https://satvikvejendla.com";

export const IDENTITY = {
  name: "Satvik Vejendla",
  first: "SATVIK",
  last: "VEJENDLA",
  roles: ["GPU Programmer", "ML Engineer"],
  headline: "SDE @ AWS · Master's in CS @ UIUC",
  device: "SATVIK-VEJENDLA",
  arch: "GPU PROGRAMMER / ML ENGINEER",
  blurb:
    "Curious enough to build things myself at the level where abstractions disappear.",
  known: "Experienced in CUDA, LLM evals, and RL environments.",
};

/* ------------------------------------------------------------------ *
 * EDUCATION  →  L2 CACHE region
 * ------------------------------------------------------------------ */

export type Degree = {
  school: string;
  /** Internal key linking a degree to its COURSEWORK entries — not displayed;
   *  the cards identify a school by its full name. */
  short: string;
  degree: string;
  span: string;
  color: string;
  honors: readonly string[];
  /** Path under /public. The card reserves the space either way. */
  logo?: string;
  /** Fraction of the slot the logo is fitted to, for marks whose file is
   *  cropped tighter than the rest. Defaults to 1. */
  logoScale?: number;
};

export const EDUCATION: Degree[] = [
  {
    school: "University of Illinois Urbana-Champaign",
    short: "UIUC",
    degree: "Master's in Computer Science",
    span: "Sep 2026 — Present",
    /** Illinois Orange — matches the hero's UIUC accent. */
    logo: "/uiuc.png",
    color: "#E84A27",
    honors: [],
  },
  {
    school: "Rutgers University — Honors College",
    short: "RUTGERS",
    degree: "B.S. Computer Science",
    span: "Sep 2023 — May 2026",
    /** Rutgers Scarlet. */
    logo: "/rutgers.png",
    // Cropped to its own edges (the mark fills 97% of the file, against 56%
    // for the Block I), so it needs trimming to sit at a matching weight.
    logoScale: 0.85,
    color: "#E8193C",
    honors: [
      "Magna Cum Laude",
      "Honors Scholar with Distinction",
      "Dean's List",
    ],
  },
];

/** `school` matches an EDUCATION entry's `short`, so each degree owns its own
 *  courses. `grad` marks graduate-level work taken as an undergraduate. */
export const COURSEWORK = [
  { name: "Parallel Programming", school: "UIUC", grad: true },
  { name: "Applied Machine Learning", school: "UIUC", grad: true },

  { name: "Data Structures", school: "RUTGERS", grad: false },
  { name: "Multivariable Calculus", school: "RUTGERS", grad: false },
  { name: "Computer Architecture", school: "RUTGERS", grad: false },
  { name: "Computer Algorithms", school: "RUTGERS", grad: false },
  { name: "Statistical Inference", school: "RUTGERS", grad: false },
  { name: "Data Science", school: "RUTGERS", grad: false },
  { name: "Artificial Intelligence", school: "RUTGERS", grad: true },
  { name: "Computer Graphics", school: "RUTGERS", grad: true },
  { name: "Computational Robotics", school: "RUTGERS", grad: true },
  { name: "Brain-Inspired Computing", school: "RUTGERS", grad: true },
  { name: "Reinforcement Learning", school: "RUTGERS", grad: true },
] as const;

export const courseworkFor = (school: string) =>
  COURSEWORK.filter((c) => c.school === school);

export const STATS = [
  { label: "YEARS CODING", value: "7", unit: "yrs" },
  { label: "PROJECTS", value: "30", unit: "+" },
  { label: "INTERNSHIPS", value: "14", unit: "mo" },
  { label: "LANGS / FRAMEWORKS", value: "20", unit: "+" },
] as const;

/* ------------------------------------------------------------------ *
 * EXPERIENCE  →  KERNEL QUEUE region (each role is an in-flight kernel)
 * ------------------------------------------------------------------ */

export type Job = {
  id: string;
  org: string;
  short: string;
  role: string;
  team?: string;
  note?: string;
  start: string;
  end: string;
  active: boolean;
  accent: AccentName;
  /** Brand colour, from the logo: what this role lights up in when selected. */
  color: string;
  /** Paint for its block on the board, where `color` is too pale for the white text. */
  block?: string;
  bullets: string[];
  /** Path under /public. The card reserves the space either way. */
  logo?: string;
  /** Fraction of the slot the logo is fitted to, for marks cropped tighter
   *  than the rest. Defaults to 1, which fills the square edge to edge. */
  logoScale?: number;
};

export const EXPERIENCE: Job[] = [
  {
    id: "aws",
    org: "Amazon Web Services",
    short: "AWS",
    role: "Software Development Engineer",
    logo: "/aws.png",
    logoScale: 0.8,
    team: "OpenSearch",
    note: "GPU-Accelerated Vector Search Team",
    start: "Aug 2026",
    end: "Present",
    active: true,
    accent: "orange",
    color: "#FF9900",
    bullets: [
      "Joining the GPU-Accelerated Vector Search team building high-throughput ANN retrieval into OpenSearch.",
    ],
  },
  {
    id: "teachshare",
    org: "TeachShare",
    short: "TEACHSHARE",
    role: "Software Engineer Intern",
    logo: "/teachshare.jpeg",
    start: "Jun 2025",
    end: "Apr 2026",
    active: false,
    accent: "pink",
    color: "#7B7BFF",
    bullets: [
      "Orchestrated a unified multimodal grading pipeline with rubric-aware prompting and structured feedback generation",
      "Engineered HTML parsing and chunking to reduce LLM token usage on large Polotno JSON inputs",
      "Developed backend services and evaluation workflows using Solid.js, Vertex AI, and Zod schema validation",
      "Implemented chained multi-step tool-calling for an LLM-powered chat system supporting dynamic task execution",
    ],
  },
  {
    id: "jpmc",
    org: "JPMorgan Chase",
    short: "JPMC",
    role: "Machine Learning Intern",
    logo: "/jpmc.png",
    logoScale: 1.3,
    start: "Jun 2025",
    end: "Aug 2025",
    active: false,
    accent: "cyan",
    color: "#C98A55",
    bullets: [
      "Developed and deployed an LLM Evaluation & Regression Testing framework for internal teams with support for Phoenix and Langsmith",
      "Provided an asynchronous modular pipeline with trace-level observability and LLM-as-judge evaluation for firm-wide LLM workflow benchmarking",
      "Built a generalized document Q&A pipeline for high-volume workflows (RFPs, compliance) via procedural chunking and retrieval-augmented generation",
    ],
  },
  {
    id: "hone",
    org: "Hone Health",
    short: "HONE HEALTH",
    role: "Data Intern",
    logo: "/hone.jpeg",
    start: "Jan 2025",
    end: "May 2025",
    active: false,
    accent: "green",
    color: "#F2EA3A",
    bullets: [
      "Developed a custom content-injection Azure DevOps extension for processing ticket similarity with vector embedding search to display similar work items",
      "Engineered Azure ETL pipelines to ingest Customer.io webhook data to Azure Blob Storage into KQL eventhouse",
      "Architected a migration pipeline for bulk SQL scripts to transfer staging data to a production history database",
    ],
  },
  {
    id: "depton",
    org: "Depton LLC",
    short: "DEPTON",
    role: "Software Engineer Intern",
    logo: "/depton.png",
    start: "May 2024",
    end: "Aug 2024",
    active: false,
    accent: "purple",
    color: "#D9DDE3",
    block: "#0C0D10",
    bullets: [
      "Engineered a distributed web scraping framework for real-time stock ticker aggregation, processing 2k data points daily",
      "Led the end-to-end development of the company's main internal web platform using Next.js, including authentication, API integration, component design, and deployment",
    ],
  },
  {
    id: "rutgers",
    org: "Rutgers University",
    short: "RUTGERS",
    role: "Undergraduate Research Assistant",
    logo: "/rutgers.png",
    logoScale: 0.7,
    start: "Sep 2023",
    end: "May 2025",
    active: false,
    accent: "cyan",
    color: "#E8193C",
    bullets: [
      "Assisted with the development of a pose estimation robotic arm control system",
      "Managed puppeteer scripts for automatic inventory document management",
    ],
  },
  {
    id: "vex",
    org: "VEX 750B",
    short: "VEX 750B",
    role: "Captain & Lead Programmer",
    logo: "/vex.png",
    start: "Sep 2020",
    end: "Aug 2023",
    active: false,
    accent: "yellow",
    color: "#E83A3A",
    bullets: [
      "Designed a modular robot control framework with PID motion tuning, Odometry, and Pure Pursuit path tracking",
      "Programmed a completely autonomous skills routine which got 1st place in the NJ State competition of 50+ teams, qualifying for VEX Worlds for the first time in 4 years",
      "Developed a React Native scouting app with optimized heuristics to predict match performance from live telemetry data",
    ],
  },
];

/* ------------------------------------------------------------------ *
 * PROJECTS  →  HBM STACK region (each project is a memory bank)
 * ------------------------------------------------------------------ */

/** DEPLOYED is up now, and shows as Live. LAUNCHED ran, and has no site to visit. */
export type ProjectStatus =
  "COMPLETE" | "IN_PROGRESS" | "RESEARCH" | "DEPLOYED" | "LAUNCHED";

export type Project = {
  id: string;
  name: string;
  tagline: string;
  tech: string[];
  date: string;
  accent: AccentName;
  category: string;
  bullets: string[];
  links: { github?: string; live?: string; docs?: string };
  status: ProjectStatus;
};

/** One per memory chip on the board (MEM_N in chip.ts), in reading order. */
export const PROJECTS: Project[] = [
  {
    id: "evals",
    name: "Early Eval Prediction",
    tagline: "Predicting model eval results early to design better evals",
    tech: ["LLM Evals", "Benchmark Design", "Sample Efficiency"],
    date: "Dec 2026",
    accent: "orange",
    category: "RESEARCH",
    bullets: [
      "Researching how early signals, such as partial runs and small question subsets, can predict a model's full evaluation results",
      "Using those predictions to compare and optimize evaluation formats, from prompt style and answer format to question count",
      "Aiming for evals that need fewer samples and less compute while keeping model rankings reliable",
    ],
    links: {},
    status: "IN_PROGRESS",
  },
  {
    id: "rasc",
    name: "RASC",
    tagline: "Research paper implementation with my own extension, merged into PyHealth",
    tech: ["Python", "LightGBM", "PyHealth", "Clinical Data"],
    date: "Dec 2026",
    accent: "cyan",
    category: "AI",
    bullets: [
      "Implemented the LightGBM classifier from the paper \"Retrieve, Then Classify\", which automates building the medical code lists that define a condition",
      "Extended the paper's method with title matching, which finds relevant codes that retrieval alone misses",
      "Added data leakage experiments the paper doesn't report, showing that most of the gain comes from code lists that share a title",
      "Merged into PyHealth, an open-source healthcare machine learning library, with tests and documentation",
    ],
    links: { docs: "https://pyhealth.readthedocs.io/en/latest/api/models/pyhealth.models.LightGBMModel.html" },
    status: "COMPLETE",
  },
  {
    id: "mcsr",
    name: "MCSR Split Lab",
    tagline: "Split analysis and improvement planning for ranked Minecraft speedrunning",
    tech: ["JavaScript", "Python", "Cloudflare Workers", "GitHub Actions"],
    date: "Nov 2026",
    accent: "orange",
    category: "FULLSTACK",
    bullets: [
      "Breaks every MCSR Ranked run into seven segments and compares them with any rank to show exactly where a player loses time",
      "Turns the biggest gaps into a daily practice plan, and adds up a player's best splits into a Potential PB",
      "Projects a player's future elo by simulating matches from their recent splits",
      "Refreshes rank averages daily from thousands of match timelines",
    ],
    links: { live: "https://mcsrsplits.com/" },
    status: "DEPLOYED",
  },
  {
    id: "xec",
    name: "Xec",
    tagline: "Developer CLI tool for using local LLMs to debug workflows",
    tech: ["Go", "Cobra", "Ollama"],
    date: "Jun 2026",
    accent: "orange",
    category: "LLM",
    bullets: [
      "Runs build, test, and run steps from a YAML Xecfile and repairs the ones that fail using a local LLM, with no cloud API keys",
      "Parses Python, Go, JavaScript, and Java stack traces to give the model only the source lines around the failure",
      "Diagnoses each failure as a code or environment issue, then patches the source or runs recovery commands",
      "Rejects low-confidence fixes, feeds past attempts into each retry, and escalates to the developer when it can't recover",
    ],
    links: { github: "https://github.com/SatvikVejendla/xec" },
    status: "COMPLETE",
  },
  {
    id: "cuda-gpt",
    name: "CUDA GPT",
    tagline: "GPT-style Transformer built in raw C++/CUDA",
    tech: ["CUDA", "C++", "Nsight Compute", "Transformers", "RTX 5080"],
    date: "Apr 2026",
    accent: "orange",
    category: "COMPUTE",
    bullets: [
      "GPT-style Transformer inference and training engine from the ground up in C++/CUDA, bypassing high-level libraries (PyTorch/TensorFlow/Thrust)",
      "Fused Multi-Head Attention & LayerNorm reducing global memory round-trips and maximizing arithmetic intensity",
      "GEMM optimization via shared memory tiling, double buffering, vectorized float4 loads",
      "Softmax & Cross-Entropy with intra-warp reductions for memory-efficient backprop",
      "Profiled on NVIDIA Blackwell (RTX 5080) via Nsight Compute — resolved cache bottlenecks",
    ],
    links: { github: "#" },
    status: "IN_PROGRESS",
  },
  {
    id: "rl-agents",
    name: "CUDA RL Environment",
    tagline: "RL environment for training and evaluating RL agents in CUDA",
    tech: ["CUDA", "C++", "Python", "Torch", "RL", "Docker"],
    date: "Apr 2026",
    accent: "cyan",
    category: "AI",
    bullets: [
      "Designed RL training environment for LLM agents to synthesize CUDA/C++ attention kernels (targeting FlashAttention)",
      "Formulating multi-objective reward infrastructure for RL agents operating over program space, integrating stress testing, numerical stability, and GPU memory throughput into a unified objective for iterative policy optimization",
      "Built a containerized Docker sandbox for agent execution in isolated environments with GPU/CUDA support for scoring",
    ],
    links: {},
    status: "COMPLETE",
  },
  {
    id: "snn",
    name: "SNN Quadruped Locomotion",
    tagline:
      "Diffusion-generated quadruped locomotion with SNN temporal extractors",
    tech: ["Python", "Gymnasium", "Torch", "Mujoco", "PPO", "SNN"],
    date: "Nov 2025",
    accent: "orange",
    category: "ROBOTICS",
    bullets: [
      "Designed a hybrid locomotion system with adaptive spiking neural networks (ALIF) as temporal extractors",
      "Trained diffusion models on path trajectories in Mujoco quadruped environments",
      "Combined temporal extractors with PPO to generate efficient locomotion policies",
    ],
    links: { github: "#" },
    status: "RESEARCH",
  },
  {
    id: "sqlengine",
    name: "GPU-Accelerated SQL Query Engine",
    tagline: "GPU-accelerated SQL query engine for large-scale data processing",
    tech: ["CUDA", "C++", "SQL", "Nsight Compute", "RTX 5080"],
    date: "Apr 2026",
    accent: "orange",
    category: "COMPUTE",
    bullets: [
      "GPU-accelerated SQL query engine for large-scale data processing",
      "Profiled on NVIDIA Blackwell (RTX 5080) via Nsight Compute — resolved cache bottlenecks",
    ],
    links: {},
    status: "IN_PROGRESS",
  },
  {
    id: "melm",
    name: "MeLM",
    tagline: "Fine-tuned LLM replicating personal style",
    tech: ["Python", "LangChain", "LoRA", "Llama 3.1 8B", "RTX A4500"],
    date: "Jan 2025",
    accent: "pink",
    category: "LLM",
    bullets: [
      "Reverse-engineered iMessage SQLite schema with SQL-based data extraction pipelines for entity data",
      "Fine-tuned Llama 3.1 8B with LoRA on RTX A4500 to replicate personal linguistic style",
    ],
    links: { github: "#" },
    status: "RESEARCH",
  },
  {
    id: "kernelsearch",
    name: "Kernel Configuration Search",
    tagline: "Automated CUDA kernel performance exploration",
    tech: ["CUDA", "C++", "Nsight Compute", "RTX 5080"],
    date: "Mar 2026",
    accent: "orange",
    category: "COMPUTE",
    bullets: [
      "Designed a CUDA kernel performance exploration system that automates structured parameter sweeps across execution configurations",
      "Supports block size, warp scheduling, memory tiling hierarchy, and grid decomposition strategies",
    ],
    links: {},
    status: "IN_PROGRESS",
  },
  {
    id: "vex",
    name: "VEX 750B",
    tagline: "Competition robot with autonomous path tracking",
    tech: ["C++", "PROS", "PID", "React Native"],
    date: "Apr 2023",
    accent: "cyan",
    category: "ROBOTICS",
    bullets: [
      "Modular robot control framework with PID motion tuning, Odometry, and Pure Pursuit path tracking",
      "React Native scouting app with optimized heuristics to predict match performance from live telemetry data",
    ],
    links: { github: "#" },
    status: "COMPLETE",
  },
  {
    id: "reflev",
    name: "Reflevapp.com",
    tagline: "AI journaling with mood intelligence",
    tech: ["Next.js", "TypeScript", "PostgreSQL", "Llama 3.2", "Zustand"],
    date: "Dec 2025",
    accent: "purple",
    category: "FULLSTACK",
    bullets: [
      "AI-driven journaling platform with automatic mood classification and semantic tag extraction using Llama 3.2",
      "LLM companion with context-aware responses via RAG and semantic embedding search pipelines",
      "Query restructuring pipeline transforming free-form messages into structured semantic outputs for reliable intent extraction",
      "Personalized adaptive room space with mood-based lighting and customizable badge accessories",
    ],
    links: {},
    status: "LAUNCHED",
  },
  {
    id: "kanzure",
    name: "Kanzure.com",
    tagline: "Modern productivity suite for integrated task management",
    tech: [
      "Next.js",
      "TypeScript",
      "PostgreSQL",
      "Tailwind CSS",
      "Supabase",
      "Vercel",
      "Google OAuth",
    ],
    date: "Oct 2025",
    accent: "purple",
    category: "FULLSTACK",
    bullets: [
      "Jira-inspired productivity platform featuring time blocking, task management, and Kanban workflows",
      "Implemented custom OAuth2 authentication, user analytics, and calendar integrations with Google API",
      "Designed custom session tracking and role-based access control (RLS) to enforce data isolation",
    ],
    links: {},
    status: "LAUNCHED",
  },
  {
    id: "mentalth",
    name: "Mentalth",
    tagline: "AI-powered Discord moderation bot for mental health",
    tech: [
      "Node.js",
      "Python",
      "Keras",
      "TensorFlow.js",
      "Word2Vec",
      "LSTM",
      "NLP",
      "Discord.js",
    ],
    date: "Feb 2021",
    accent: "pink",
    category: "NLP",
    bullets: [
      "Built Mentalth, an AI-powered Discord bot for real-time detection of cyberbullying and mental health risk signals across user conversations",
      "Developed a dual-model architecture combining a TensorFlow toxicity classifier (Node.js) and a custom NLP pipeline (Python + Keras) for depression and suicide risk detection",
      "Trained a hybrid NLP model (Word2Vec embeddings + CNN + LSTM) on combined Twitter and sentiment datasets to classify depressive language patterns",
      "Implemented end-to-end data pipeline including data collection, preprocessing (stemming, tokenization), embedding generation, and model serialization for production use",
    ],
    links: { github: "https://github.com/SatvikVejendla/Mentalth" },
    status: "COMPLETE",
  },
  {
    id: "neatjs",
    name: "Neat.js",
    tagline:
      "NeuroEvolution of Augmenting Topologies from scratch in JavaScript",
    tech: ["JavaScript", "Node.js"],
    date: "Mar 2021",
    accent: "cyan",
    category: "AI",
    bullets: [
      "Implemented NeuroEvolution of Augmenting Topologies (NEAT) from scratch in JavaScript, creating a flexible and extensible framework for evolving artificial neural networks",
      "Built genetic algorithm components including mutation, crossover, and speciation to evolve neural network architectures over generations",
      "Designed dynamic network topology evolution, enabling models to grow in complexity through node and connection mutations",
      "Packaged and published as an npm module for reusable experimentation with evolutionary AI methods",
    ],
    links: { github: "https://github.com/SatvikVejendla/neat-js" },
    status: "COMPLETE",
  },
];

/* ------------------------------------------------------------------ *
 * SKILLS  →  SM CLUSTER region
 * ------------------------------------------------------------------ */

export type SkillCluster = {
  id: string;
  label: string;
  accent: AccentName;
  skills: string[];
};

export const SKILL_CLUSTERS: SkillCluster[] = [
  {
    id: "languages",
    label: "LANGUAGES",
    accent: "cyan",
    skills: [
      "JavaScript",
      "TypeScript",
      "Python",
      "Java",
      "C",
      "C++",
      "SQL",
      "R",
      "CUDA",
      "Bash",
      "HTML",
      "CSS",
    ],
  },
  {
    id: "frameworks",
    label: "FRAMEWORKS",
    accent: "purple",
    skills: [
      "React",
      "Next.js",
      "Node.js",
      "Flask",
      "FastAPI",
      "Express",
      "PySpark",
      "TensorFlow",
    ],
  },
  {
    id: "ai-ml",
    label: "AI / ML",
    accent: "pink",
    skills: [
      "LLMs",
      "RAG",
      "LoRA Fine-tuning",
      "LangChain",
      "HuggingFace",
      "Transformers",
      "Reinforcement Learning",
    ],
  },
  {
    id: "libraries",
    label: "LIBRARIES",
    accent: "orange",
    skills: [
      "Pandas",
      "NumPy",
      "Matplotlib",
      "OpenCV",
      "scikit-learn",
      "Puppeteer",
      "Selenium",
      "jQuery",
    ],
  },
  {
    id: "cloud",
    label: "CLOUD & DB",
    accent: "green",
    skills: [
      "AWS",
      "Azure",
      "Google Cloud",
      "MongoDB",
      "PostgreSQL",
      "Redis",
      "Docker",
      "Kubernetes",
    ],
  },
  {
    id: "devtools",
    label: "DEV TOOLS",
    accent: "yellow",
    skills: [
      "Git",
      "Graphite",
      "CI/CD",
      "Jenkins",
      "VS Code",
      "Jira",
      "Agile/Scrum",
      "Nsight Compute",
    ],
  },
];

/* ------------------------------------------------------------------ *
 * PERSONAL  →  REGISTER FILE region (small, fast, always resident)
 * ------------------------------------------------------------------ */

// \u2060 keeps "100%-ing" from splitting across two lines.
export const PERSONAL_BLURB = [
  "Beyond engineering, I'm an avid gamer who enjoys speedrunning and 100%-\u2060ing difficult games. The harder the boss, the better.",
  "I'm also a movie enthusiast who enjoys watching cinematic masterpieces, with a bias for anything scored by Hans Zimmer or Ludwig Göransson.",
];

export const STEAM = {
  url: "https://steamcommunity.com/profiles/76561199102097306/",
  name: "BunglingCoder1",
};

type Favorite = {
  reg: string;
  label: string;
  value: string;
  /** What the card opens up to say when it is pointed at. */
  facts: { value: string; label?: string }[];
  /** Second to fifth place. */
  runners: string[];
};

export const FAVORITES: Favorite[] = [
  {
    reg: "R0",
    label: "MOVIE",
    value: "Dune: Part Two",
    facts: [
      { value: "8×", label: "in theaters" },
      { value: "15×", label: "in total" },
    ],
    runners: ["Across the Spider-Verse", "Into the Spider-Verse", "Joker", "Tenet"],
  },
  {
    reg: "R1",
    label: "GAME",
    value: "Hollow Knight: Silksong",
    facts: [
      { value: "100%", label: "achievements" },
      { value: "1:55", label: "speedrun PR" },
    ],
    runners: ["Minecraft Speedrunning", "Resident Evil Requiem", "Ghost of Tsushima", "Cuphead"],
  },
  {
    reg: "R2",
    label: "ARTIST",
    value: "Don Toliver",
    facts: [{ value: "VOGUE", label: "favorite song" }],
    runners: ["Yeat", "Kanye", "VOILÀ", "Kid Cudi"],
  },
  {
    reg: "R3",
    label: "SHOW",
    value: "Arcane",
    facts: [{ value: "Need I say more?" }],
    runners: ["Loki", "How I Met Your Mother", "You", "Moon Knight"],
  },
];

/* ------------------------------------------------------------------ *
 * CONTACT  →  PCIe / HOST INTERFACE region
 * ------------------------------------------------------------------ */

export type ContactLink = {
  label: string;
  value: string;
  href: string;
  accent: AccentName;
  description: string;
  copyable: boolean;
  lane: string;
};

export const CONTACT: ContactLink[] = [
  {
    label: "EMAIL",
    value: "satvej1@gmail.com",
    href: "mailto:satvej1@gmail.com",
    accent: "cyan",
    description: "Primary channel",
    copyable: true,
    lane: "LANE 0",
  },
  {
    label: "PHONE",
    value: "(609) 578-8198",
    href: "tel:6095788198",
    accent: "green",
    description: "Direct line",
    copyable: true,
    lane: "LANE 1",
  },
  {
    label: "LINKEDIN",
    value: "linkedin.com/in/satvikvejendla",
    href: "https://linkedin.com/in/satvikvejendla",
    accent: "purple",
    description: "Professional network",
    copyable: false,
    lane: "LANE 2",
  },
  {
    label: "GITHUB",
    value: "github.com/satvikvejendla",
    href: "https://github.com/satvikvejendla",
    accent: "orange",
    description: "Open source",
    copyable: false,
    lane: "LANE 3",
  },
];

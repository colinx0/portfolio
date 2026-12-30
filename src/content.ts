/**
 * EVERYTHING YOU NEED TO EDIT LIVES IN THIS FILE.
 *
 * Roles since October 2025 come from LinkedIn, earlier ones from the June 2025 resume.
 * Projects come from the resume and the project folders next to this one.
 */
import type { DemoName } from "./algos";
import type { CoverName } from "./covers";

export interface Project {
  id: string;
  name: string;
  year: string;
  blurb: string;
  /** Shown when the project is opened. */
  body: string[];
  /** What kind of work it was, shown next to the year. */
  kind: string;
  stack: string[];
  /** Punched artwork. Set `image` to use a real screenshot instead (put the file in /public). */
  cover: CoverName;
  image?: string;
  links: { label: string; href: string }[];
  /** Featured projects take up the full height of the strip. */
  featured?: boolean;
}

export interface Role {
  title: string;
  org: string;
  /** First and last month, "YYYY-MM". The slot is cut to this length. Without `from` it is a single hole. */
  from?: string;
  to: string | "present";
  summary: string;
  /** What you used. Skills link to a role when one of these also appears in the skill's note. */
  stack?: string[];
}

/** A branch of a course's mind map. */
export interface Unit { name: string; topics: string[] }

/** One pluckable row. With `units` it opens a mind map, and `demo` adds an algorithm to run (see `algos.ts`). */
export interface Row { code?: string; name: string; note: string; units?: Unit[]; demo?: DemoName }

export const person = {
  first: "Colin",
  last: "Xie",
  intro:
    "I study computer science at the University of Washington. Scroll to turn the crank and hear my work.",
  email: "colinx@uw.edu",
  links: [
    { label: "GitHub", href: "https://github.com/colinx0" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/colin-xie-uw" },
  ],
};

export const projects: Project[] = [
  {
    id: "bonsai",
    name: "Bonsai",
    year: "2026",
    blurb: "A study app for computer science that maps what you know and trains what you don't.",
    body: [
      "Add your notes, links or videos and Bonsai builds a map of the material. Short rounds of testing, lessons and practice fill it in as you improve.",
      "Lessons are checked before you see them. Algorithm visuals are worked out by real code, and example programs run in a sandbox first.",
    ],
    kind: "Web app",
    stack: ["TypeScript", "React", "Hono", "D3", "Gemini API"],
    cover: "tree",
    links: [],
    featured: true,
  },
  {
    id: "housing",
    name: "Housing data pipeline",
    year: "2025-2026",
    blurb: "Turns housing market reports from several MLS formats into one clean dataset.",
    body: [
      "Researchers were copying numbers out of reports by hand. This reads the PDF and CSV files, finds the listings, sales and regional totals, and puts them into one shared format.",
      "It has processed more than 200 reports. Work runs in parallel, up to 3.5 times faster, and you can choose how much of the computer it uses.",
    ],
    kind: "UW Runstad Department of Real Estate",
    stack: ["Python", "JavaScript", "React"],
    cover: "houses",
    links: [],
  },
  {
    id: "budget",
    name: "Budgeting tool",
    year: "2023",
    blurb: "Tracks bank transactions and adjusts your budget as you spend.",
    body: [
      "A full-stack app that uses the Plaid API to follow transactions, adjust budgets automatically and show updates in real time on an e-commerce site.",
      "I built it during my mentorship at StarRocks and CelerData.",
    ],
    kind: "Mentorship project",
    stack: ["Plaid API"],
    cover: "steps",
    links: [],
  },
  {
    id: "relay",
    name: "Decentralized relay learning",
    year: "2025",
    blurb: "A research proposal for training shared models without a central owner.",
    body: [
      "Relay learning passes a model from one trainer to the next. My proposal builds on a 2025 paper and looks at what would make it practical for the public.",
      "It covers a marketplace for model access, lighter encryption for updates, and rules for when a model should grow. It also plans PyTorch simulations to test them.",
    ],
    kind: "Research proposal",
    stack: ["PyTorch", "homomorphic encryption", "smart contracts"],
    cover: "relay",
    links: [{ label: "Original paper", href: "https://doi.org/10.1109/tmc.2025.3558544" }],
    featured: true,
  },
  {
    id: "mindmapper",
    name: "MindMapper",
    year: "2025",
    blurb: "A mind map editor where ideas are bubbles you drag, color and connect.",
    body: [
      "Double-click to add a bubble, click two bubbles to join them, and drag to rearrange. You can keep several maps and switch between them.",
      "Everything is saved in the browser, so there is no server to run.",
    ],
    kind: "Web app",
    stack: ["React", "JavaScript"],
    cover: "network",
    links: [],
  },
  {
    id: "emoji",
    name: "Emoji Generator",
    year: "2026",
    blurb: "A Discord bot that turns a short description into an emoji-style avatar.",
    body: [
      "Type a slash command with a few traits, such as red hair and glasses, and the bot replies with a matching avatar.",
      "It passes the description to an image model with instructions that keep the style consistent.",
    ],
    kind: "Discord bot",
    stack: ["Python", "discord.py", "OpenAI API"],
    cover: "shades",
    links: [],
  },
];

/** Shown in this order, so keep the newest first. */
export const roles: Role[] = [
  {
    // TODO: add `from: "YYYY-MM"` to give this one a full-length slot.
    title: "VP of Platform", org: "Husky Home Finder", to: "present",
    summary: "Lead a group of 20 engineers in a student-run organization that helps students find housing at UW.",
  },
  {
    title: "Software development engineer intern", org: "Amazon Web Services", from: "2026-06", to: "2026-09",
    stack: ["Go", "distributed systems"],
    summary: "Built an event delivery service in Go that supports more than 10 internal services and millions of infrastructure events. Cut end-to-end delivery latency by over 90%.",
  },
  {
    title: "Website maintainer", org: "Puget Sound Council Reviews", from: "2026-03", to: "present",
    stack: ["PHP", "Flight PHP"],
    summary: "Engineer and maintain the site for a nonprofit that reviews children's and young adult books for education collections across King County.",
  },
  {
    title: "AI engineering intern", org: "RTF Labs, Text Maddie", from: "2026-03", to: "2026-06",
    stack: ["LLM fine-tuning", "retrieval-augmented generation", "Pydantic AI"],
    summary: "Fine-tuned AI sales agents, improving response accuracy by 25%. Cut inference latency by 40% while supporting more than 500 concurrent requests.",
  },
  {
    title: "Research software engineer", org: "UW Runstad Department of Real Estate", from: "2025-10", to: "2026-06",
    summary: "Built a pipeline that turns housing reports in many formats into one consistent dataset, with parallel processing that runs up to 3.5 times faster.",
  },
  {
    title: "Mentee", org: "StarRocks, CelerData", from: "2023-06", to: "2023-08",
    summary: "Built full-stack apps and gave more than 70 technical standup presentations.",
  },
  {
    // The two resume versions disagree on the end date: "June-Aug 2023" and "June 2023 - Present".
    title: "Software engineering intern", org: "Shenzhen Alpha Cloud Technology", from: "2023-06", to: "2023-08",
    summary: "Cleaned stock data for a production machine learning model and added automated trading logic.",
  },
  {
    title: "President", org: "Key Club", from: "2022-09", to: "2024-06",
    summary: "Ran weekly meetings for over 40 members, organized monthly service events and trained the 2023-2024 board.",
  },
];

export const skills: Row[] = [
  { name: "Languages", note: "Python, Java, Go, JavaScript, TypeScript, PHP, C, C#, Dart, SQL and assembly." },
  { name: "Web", note: "React, Node.js, FastAPI, Flight PHP, HTML, CSS, Sass, Bootstrap and jQuery." },
  { name: "AI and machine learning", note: "LLM fine-tuning, retrieval-augmented generation, Pydantic AI, TensorFlow, NumPy and Pandas." },
  { name: "Databases", note: "PostgreSQL, MongoDB, Snowflake and Firebase." },
  { name: "Cloud and systems", note: "AWS, distributed systems, Linux, Docker, Git and Postman." },
  { name: "Mobile and design", note: "Flutter and Figma." },
];

/**
 * Units describe what each class generally covers; check them against your own syllabus.
 * Four to six units with about three topics each fit best. If this is empty, the section disappears.
 */
export const courses: Row[] = [
  {
    code: "CSE 123", demo: "maze", name: "Programming III", note: "Object-oriented design, linked structures and recursion in Java.",
    units: [
      { name: "Object design", topics: ["Interfaces", "Inheritance", "Abstract classes"] },
      { name: "Linked lists", topics: ["Nodes and references", "Adding and removing", "Edge cases"] },
      { name: "Recursion", topics: ["Base and recursive cases", "Tracing calls", "Backtracking"] },
      { name: "Binary trees", topics: ["Traversals", "Search trees", "Modifying trees"] },
      { name: "Program quality", topics: ["Runtime basics", "Testing", "Clear documentation"] },
    ],
  },
  {
    code: "CSE 311", demo: "sieve", name: "Foundations of Computing", note: "Logic, proofs and the limits of what computers can do.",
    units: [
      { name: "Logic", topics: ["Propositions", "Predicates", "Formal inference"] },
      { name: "Number theory", topics: ["Modular arithmetic", "Primes and GCD", "Euclid's algorithm"] },
      { name: "Induction", topics: ["Ordinary and strong", "Recursive definitions", "Structural induction"] },
      { name: "Languages", topics: ["Regular expressions", "Context-free grammars", "Relations and graphs"] },
      { name: "Finite machines", topics: ["DFAs and NFAs", "Minimization", "Irregularity proofs"] },
      { name: "Computability", topics: ["Countability", "The halting problem", "Undecidability"] },
    ],
  },
  {
    code: "CSE 312", demo: "galton", name: "Probability and Statistics", note: "Reasoning about chance, data and randomized algorithms.",
    units: [
      { name: "Counting", topics: ["Permutations", "Combinations", "Inclusion-exclusion"] },
      { name: "Probability", topics: ["Conditioning", "Bayes' theorem", "Independence"] },
      { name: "Random variables", topics: ["Expectation", "Variance", "Common distributions"] },
      { name: "Continuous models", topics: ["Density functions", "Normal distribution", "Central limit theorem"] },
      { name: "Bounds", topics: ["Markov", "Chebyshev", "Chernoff"] },
      { name: "Estimation", topics: ["Maximum likelihood", "Bias", "Applications in computing"] },
    ],
  },
  {
    code: "CSE 331", demo: "flag", name: "Software Design", note: "Building programs that can be trusted and changed.",
    units: [
      { name: "Reasoning", topics: ["Preconditions", "Postconditions", "Loop invariants"] },
      { name: "Specs", topics: ["Writing contracts", "Comparing strength", "Abstract data types"] },
      { name: "Correct data", topics: ["Abstraction functions", "Rep invariants", "Rep exposure"] },
      { name: "Testing", topics: ["Choosing cases", "Coverage", "Debugging"] },
      { name: "Design", topics: ["Modularity", "Subtypes and generics", "Design patterns"] },
    ],
  },
  {
    code: "CSE 332", demo: "heapsort", name: "Data Structures", note: "Choosing structures and algorithms, and proving the choice.",
    units: [
      { name: "Analysis", topics: ["Big-O bounds", "Recurrences", "Amortized cost"] },
      { name: "Trees and heaps", topics: ["Priority queues", "AVL trees", "B-trees"] },
      { name: "Hashing", topics: ["Hash functions", "Collisions", "Resizing"] },
      { name: "Sorting", topics: ["Comparison sorts", "Lower bounds", "Linear-time sorts"] },
      { name: "Graphs", topics: ["Traversals", "Shortest paths", "Spanning trees"] },
      { name: "Parallelism", topics: ["Fork-join", "Race conditions", "Locks"] },
    ],
  },
  {
    code: "CSE 333", demo: "buffer", name: "Systems Programming", note: "Writing C and C++ close to the operating system.",
    units: [
      { name: "C", topics: ["Pointers", "Memory management", "Build tools"] },
      { name: "C++", topics: ["Classes", "References", "Templates and STL"] },
      { name: "Ownership", topics: ["Constructors", "Destructors", "Smart pointers"] },
      { name: "Files and system calls", topics: ["POSIX I/O", "Buffering", "Error handling"] },
      { name: "Networking", topics: ["Sockets", "Clients and servers", "HTTP"] },
      { name: "Concurrency", topics: ["Threads", "Processes", "Event-driven code"] },
    ],
  },
  {
    code: "CSE 351", demo: "cache", name: "Hardware and Software Interface", note: "What a program looks like from the processor's side.",
    units: [
      { name: "Data", topics: ["Integers", "Floating point", "Bit operations"] },
      { name: "Assembly", topics: ["x86-64", "Control flow", "Arrays and structs"] },
      { name: "Procedures", topics: ["The stack", "Calling conventions", "Buffer overflows"] },
      { name: "Caches", topics: ["Memory hierarchy", "Associativity", "Locality"] },
      { name: "Processes", topics: ["Exceptions", "Fork and exec", "Context switches"] },
      { name: "Memory", topics: ["Virtual memory", "Address translation", "Allocation"] },
    ],
  },
  {
    code: "CSE 421", demo: "align", name: "Algorithms", note: "Designing efficient algorithms, and knowing when none is likely to exist.",
    units: [
      { name: "Graph algorithms", topics: ["BFS and DFS", "Topological order", "Bipartite testing"] },
      { name: "Greedy", topics: ["Interval scheduling", "Exchange arguments", "Spanning trees"] },
      { name: "Divide and conquer", topics: ["Recurrences", "Closest pair", "Fast multiplication"] },
      { name: "Dynamic programming", topics: ["Subproblems", "Knapsack", "Sequence alignment"] },
      { name: "Network flow", topics: ["Max flow and min cut", "Augmenting paths", "Bipartite matching"] },
      { name: "Hard problems", topics: ["Reductions", "P and NP", "NP-completeness"] },
    ],
  },
  {
    code: "MATH 208", demo: "matrix", name: "Matrix Algebra", note: "Vectors, matrices and the spaces they describe.",
    units: [
      { name: "Linear systems", topics: ["Row reduction", "Solution sets", "Applications"] },
      { name: "Vectors", topics: ["Span", "Linear independence", "Vector equations"] },
      { name: "Matrices", topics: ["Matrix algebra", "Inverses", "Linear maps"] },
      { name: "Subspaces", topics: ["Basis", "Dimension", "Rank and null space"] },
      { name: "Determinants", topics: ["Computing them", "Properties", "Invertibility"] },
      { name: "Eigenvalues", topics: ["Eigenvectors", "Diagonalization", "Change of basis"] },
    ],
  },
];

export const about = {
  /** Put a photo in /public and set e.g. "/me.jpg" to replace the punched face. */
  portrait: "" as string,
  text: [
    "I want to build machine learning that helps people reach their goals.",
    "I'm a computer science student in UW's Allen School. I spent the summer of 2026 at Amazon Web Services working on event delivery, and I lead 20 engineers at Husky Home Finder.",
  ],
  facts: [
    { group: "University of Washington", items: "Computer science, 2024 to present" },
    { group: "Tesla STEM High School", items: "2020 to 2024" },
  ],
};

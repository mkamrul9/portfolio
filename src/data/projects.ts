export type Project = {
  id: number;
  name: string;
  category: string;
  image: string;
  imageAlt: string;
  imageSource: string;
  description: string;
  focus: string;
  lessonTitle: string;
  lesson: string;
  techStack: string[];
  /** Left out when there's nowhere to try it but your own terminal. */
  liveLink?: string;
  liveLabel?: string;
  githubLink?: string;
  role: string;
  /** What only this one does: the titles go on its advert. */
  features: { title: string; detail: string }[];
  /** The engineering underneath, for whoever is hiring. Never the same twice. */
  tech: { name: string; detail: string }[];
  challenges: string;
  futurePlans: string;
};

/** The adverts run in this order; `campaigns` follows it. */
export const projectData: Project[] = [
  {
    id: 1,
    name: "Funding Panda",
    category: "Full-stack · Crowdfunding",
    image: "/projects/funding-panda-dashboard.jpg",
    imageAlt:
      "Funding Panda's real student dashboard with funding analytics and project status",
    imageSource: "Captured from the public student demo",
    description:
      "Students pitch research and sponsors pay for it, on a crowdfunding site made for universities.",
    focus: "Payments, roles, and money that has to add up.",
    lessonTitle: "Payments are workflows.",
    lesson:
      "Checkout, webhook events, and the funding record need to tell the same story.",
    techStack: [
      "Next.js",
      "TypeScript",
      "PostgreSQL",
      "Prisma",
      "Node.js",
      "Express",
      "BetterAuth",
      "Socket.io",
      "Stripe",
      "Zod",
      "Cloudinary",
      "TanStack Query",
      "Tailwind CSS",
    ],
    liveLink: "https://funding-panda-frontend.vercel.app/",
    liveLabel: "Live website",
    githubLink: "https://github.com/mkamrul9/fundingPanda-frontend",
    role: "Full-stack development",
    features: [
      {
        title: "Borrow lab equipment, not just money",
        detail:
          "Sponsors can lend hardware as well as fund a project. Claiming the last unit runs inside one database transaction, so two students can never get the same one.",
      },
      {
        title: "A payment counts once Stripe confirms it",
        detail:
          "The browser saying “paid” isn’t enough. Funding totals only move when Stripe’s signed message reaches the backend.",
      },
      {
        title: "Every project keeps a public diary",
        detail:
          "Students post dated milestones with pictures, so sponsors see what their money did instead of asking.",
      },
    ],
    tech: [
      {
        name: "Signed Stripe webhooks",
        detail:
          "The backend checks Stripe’s signature on the raw request before it touches a donation.",
      },
      {
        name: "Streaming LLM assistant",
        detail:
          "PandaBot answers questions about the site with Google’s Gemini, and the reply appears as it is written.",
      },
      {
        name: "Database transactions",
        detail:
          "Stock is checked and claimed in a single PostgreSQL transaction, so it can’t be oversold.",
      },
    ],
    challenges:
      "Coordinating secure socket connections with payment processing. The engineering challenge was keeping funding updates timely while handling Stripe webhook events safely on the backend.",
    futurePlans:
      "More useful analytics for campaign creators and better discovery for sponsors looking for projects to support.",
  },
  {
    id: 2,
    name: "Kidraw",
    category: "Frontend · Notes and whiteboards",
    image: "/projects/kidraw-notebooks.jpg",
    imageAlt:
      "Kidraw's live homepage, with a handwritten notebook page beside a shared whiteboard",
    imageSource: "Captured from the live website",
    description:
      "Notebooks you can type or handwrite in, next to a whiteboard that never runs out.",
    focus: "Canvas rendering, interaction design, and drawing performance.",
    lessonTitle: "Pixels have a budget.",
    lesson:
      "Drawing made pointer input and rendering cost part of the same design problem.",
    techStack: ["Next.js", "TypeScript", "Canvas API", "React", "Tailwind CSS"],
    liveLink: "https://kidraw-canvas-app.vercel.app/",
    liveLabel: "Live website",
    githubLink: "https://github.com/mkamrul9/Kidraw-canvas-app",
    role: "Frontend development",
    features: [
      {
        title: "Type and handwrite on the same page",
        detail:
          "Headings and checklists sit right next to pen strokes. PDFs can be brought in, written on, and saved again.",
      },
      {
        title: "Turns a sketch into React code",
        detail:
          "Pick shapes on the board and export them as React and Tailwind. Diagrams go in and out as Mermaid, too.",
      },
      {
        title: "Lasso, frames and a fading laser pointer",
        detail:
          "Circle a messy group to select it, frame it, then present from the same board with a pointer that leaves a tail.",
      },
    ],
    tech: [
      {
        name: "Vision AI",
        detail:
          "A picture of a rough sketch goes to a multimodal model, which sends back shapes as data that can be dropped on the board.",
      },
      {
        name: "Redis pub/sub",
        detail:
          "A change on one server reaches everybody on that board, even if they’re connected to another.",
      },
      {
        name: "Conflict-safe autosave",
        detail:
          "Every save names the revision it started from. An out-of-date one is refused, so it can’t overwrite newer work.",
      },
    ],
    challenges:
      "Keeping drawing responsive as users interact with the canvas. This project pushed me to think about rendering work and input handling together, rather than treating performance as an afterthought.",
    futurePlans:
      "Continue developing collaboration and expand the drawing tools available in the workspace.",
  },
  {
    id: 3,
    name: "Mystic",
    category: "Full-stack · Private file sharing",
    image: "/projects/mystic.jpg",
    imageAlt:
      "Mystic's workspace with a whole project folder ready to send to a phone",
    imageSource: "Captured from the app with sample files",
    description:
      "Send whole folders straight from one device to another. No account, and no copy on a server.",
    focus: "Peer connections, recovery after failure, and encryption in the browser.",
    lessonTitle: "Plan for the dropped line.",
    lesson:
      "A transfer that can only start again is broken on a bad connection. So both sides save where they got to, check it, and carry on from there.",
    techStack: [
      "JavaScript",
      "WebRTC",
      "Web Crypto",
      "Node.js",
      "PWA",
      "Playwright",
      "Docker",
    ],
    liveLink: "https://mystic-hgyb.onrender.com",
    liveLabel: "Open Mystic",
    githubLink: "https://github.com/mkamrul9/mystic",
    role: "Full-stack development",
    features: [
      {
        title: "Stops halfway? Sends only the rest",
        detail:
          "Reconnect and pick the same files. Mystic checks the part that arrived, then sends what’s missing.",
      },
      {
        title: "Both ends check every byte",
        detail:
          "Sender and receiver each work out a SHA-256 fingerprint of the full file. The receipt shows whether they match.",
      },
      {
        title: "An encrypted library on your own disk",
        detail:
          "Received files can live in a folder you choose, locked with your passphrase, outside the browser’s own storage.",
      },
    ],
    tech: [
      {
        name: "WebRTC data channels",
        detail:
          "Files go from browser to browser. The server only introduces the two devices.",
      },
      {
        name: "AES-GCM encryption",
        detail:
          "The key is made from your passphrase with PBKDF2, in the browser, and never leaves it.",
      },
      {
        name: "Backpressure",
        detail:
          "Sending slows down when the receiver falls behind, so a huge folder doesn’t fill up the memory.",
      },
    ],
    challenges:
      "A browser tab can close, a phone can lock, and Wi-Fi drops. The hard part was picking up a half-sent folder safely: proving the saved part still matches the original before sending a single new byte.",
    futurePlans:
      "Make handing over a complete project, and recovering it later, even more straightforward on phones.",
  },
  {
    id: 4,
    name: "KanbanSync",
    category: "Full-stack · Team collaboration",
    image: "/projects/kanbansync-board.jpg",
    imageAlt: "KanbanSync's real project interface showing its team task board",
    imageSource: "Captured from the public demo",
    description:
      "A shared task board that shows a team’s work the moment it moves. Built by two of us.",
    focus: "Optimistic updates and keeping shared state consistent.",
    lessonTitle: "Instant is not always consistent.",
    lesson:
      "Optimistic updates need reconciliation so a server event does not apply the same change twice.",
    techStack: [
      "Next.js",
      "TypeScript",
      "WebSockets",
      "PostgreSQL",
      "Node.js",
      "Express",
      "Prisma",
      "Tailwind CSS",
    ],
    liveLink: "https://kanbansync-pc3d.onrender.com/",
    liveLabel: "Try the demo",
    githubLink: "https://github.com/mkamrul9/KanbanSync",
    role: "Full-stack development · Team of 2",
    features: [
      {
        title: "Columns that say when to stop",
        detail:
          "Give a column a limit and it warns the team once more has been started than anyone can finish.",
      },
      {
        title: "Works out where tasks get stuck",
        detail:
          "Lead time, cycle time and a cumulative flow diagram come straight from the board. Nobody fills in a report.",
      },
      {
        title: "Leader, reviewer, member",
        detail:
          "One table decides who may move a card to done, change a priority or invite people, and every action checks it.",
      },
    ],
    tech: [
      {
        name: "WebSocket updates",
        detail:
          "A moved card appears on every open board without a refresh.",
      },
      {
        name: "Optimistic drag and drop",
        detail:
          "The card lands at once on your screen while the server is still checking the move.",
      },
      {
        name: "Sliding-window rate limits",
        detail:
          "Requests are counted in Redis over a moving window, so one user can’t flood the app.",
      },
    ],
    challenges:
      "Keeping optimistic updates consistent when multiple people edit a board. I focused on reconciling server events without duplicate updates or jarring changes in the interface.",
    futurePlans:
      "Explore calendar integrations and improve the experience for mobile users.",
  },
  {
    id: 5,
    name: "StreamShare CLI",
    category: "Command-line tool · Open source",
    image: "/projects/streamshare-interface.jpg",
    imageAlt:
      "StreamShare's actual browser interface for sharing files and receiving uploads",
    imageSource: "Captured locally from the published npm package",
    description:
      "One command, and every phone on your Wi-Fi can take files from your computer or send some back.",
    focus: "HTTP range requests, file streams, and cross-platform tooling.",
    lessonTitle: "HTTP is more than JSON.",
    lesson:
      "Video seeking connects byte-range requests to file streams and partial responses.",
    techStack: ["Node.js", "HTTP", "File streams", "CLI"],
    liveLink: "https://www.npmjs.com/package/streamshare-cli",
    liveLabel: "Get it on npm",
    githubLink: "https://github.com/mkamrul9/streamshare-cli",
    role: "CLI and web interface development",
    features: [
      {
        title: "Zero dependencies, only Node.js",
        detail:
          "The server, the uploads and the page your phone sees are all built on Node’s own modules.",
      },
      {
        title: "Skip through a film without downloading it",
        detail:
          "Your phone asks for the seconds it needs and gets just those, so a two-hour video opens at once.",
      },
      {
        title: "Scan a QR code and you’re in",
        detail:
          "It finds a free port, prints the address and shows a code to scan. Nothing to install on the phone.",
      },
    ],
    tech: [
      {
        name: "HTTP range requests",
        detail:
          "The server answers with exactly the bytes a video player asks for.",
      },
      {
        name: "Node.js streams",
        detail:
          "Files are piped from the disk to the network, so a 10 GB film never sits in memory.",
      },
      {
        name: "Port discovery",
        detail:
          "If a port is taken, it tries the next one and prints the address that works.",
      },
    ],
    challenges:
      "Building file transfer and media streaming directly on Node.js primitives. Handling byte ranges and stream I/O made the relationship between HTTP and the filesystem tangible.",
    futurePlans:
      "Improve the transfer experience and continue refining the cross-platform CLI workflow.",
  },
  {
    id: 7,
    name: "RepoChurn CLI",
    category: "Command-line tool · Open source",
    image: "/projects/repochurn.jpg",
    imageAlt: "RepoChurn's report on the Mystic repository, in a terminal",
    imageSource: "RepoChurn’s report, with the figures from Mystic’s own git history",
    description:
      "Point it at a GitHub repository and it shows which files keep changing, and which ones only one person knows.",
    focus: "API limits, batching requests, and turning history into a decision.",
    lessonTitle: "History knows where it hurts.",
    lesson:
      "The file that changes every week and has a single author is where the next bug will come from. The commit log already says so.",
    techStack: ["TypeScript", "Node.js", "GitHub API", "Commander", "CLI"],
    githubLink: "https://github.com/mkamrul9/repochurn-cli",
    role: "CLI development",
    features: [
      {
        title: "Reads a repo without cloning it",
        detail:
          "Everything comes from GitHub’s API, so a huge project takes a name, not a download.",
      },
      {
        title: "Scores the risk in every file",
        detail:
          "Lines changed, divided by the number of people who have touched them, on a scale to 100. A high score means one person holds the knowledge.",
      },
      {
        title: "Puts two repositories head to head",
        detail:
          "The compare command lines up commits, contributors and worst hotspots. Reports also come as JSON, CSV or Markdown.",
      },
    ],
    tech: [
      {
        name: "GitHub REST API",
        detail:
          "It follows GitHub’s page links through up to 500 commits of history.",
      },
      {
        name: "Batched requests with retries",
        detail:
          "Calls go out in small groups, and a failed one is tried again.",
      },
      {
        name: "Bus-factor scoring",
        detail:
          "Churn is divided by the number of authors, then scaled so files can be compared.",
      },
    ],
    challenges:
      "GitHub only answers so many questions an hour. RepoChurn asks in small batches, looks deeply at the latest hundred commits, and when it does hit the limit it tells you exactly when to come back.",
    futurePlans:
      "Publish it on npm so it runs with one command, and let teams set a limit that fails a build.",
  },
  {
    id: 6,
    name: "ScoopCast",
    category: "Mobile · Audio recording",
    image: "",
    imageAlt:
      "ScoopCast Studio interface preview based on its original source code",
    imageSource: "Interface preview based on the original Studio screen source",
    description:
      "A voice recorder for interviews and lectures, for finding the good bit again later.",
    focus: "Audio lifecycle, local storage, and gesture-driven interaction.",
    lessonTitle: "Recording is a lifecycle.",
    lesson:
      "Audio capture, temporary files, and saved sessions must stay in sync when recording starts and stops.",
    techStack: ["React Native", "Expo", "Audio", "Local storage"],
    liveLink:
      "https://expo.dev/accounts/mkamrul9/projects/EchoRoute/builds/7808b865-f81c-45d0-b84d-b48909eb1483",
    liveLabel: "Expo build",
    githubLink: "https://github.com/mkamrul9/ScoopCast",
    role: "Mobile application development",
    features: [
      {
        title: "Double-tap to flag a moment",
        detail:
          "The mark lands on the exact second while the recording keeps running, so you never look away from the person talking.",
      },
      {
        title: "Never needs a signal",
        detail:
          "Recordings, flags and names are saved on the phone, ready to play back anywhere.",
      },
      {
        title: "Your fingerprint to delete",
        detail:
          "A recording can’t be redone, so deleting one asks for a face, a finger or your PIN.",
      },
    ],
    tech: [
      {
        name: "Skia GPU waveform",
        detail:
          "The live waveform is painted by the graphics chip, so it stays smooth while recording.",
      },
      {
        name: "Native gestures",
        detail:
          "The double-tap is caught by the phone’s own gesture system, not by a button.",
      },
      {
        name: "Durable file storage",
        detail:
          "Recordings are moved out of the temporary folder, which the phone may empty at any time.",
      },
    ],
    challenges:
      "Coordinating the audio lifecycle, gestures, and persistent session data. The mobile workflow needs recording state and stored files to stay in sync as users start, mark, and save sessions.",
    futurePlans:
      "Refine the recording and playback experience and prepare for broader mobile distribution.",
  },
];

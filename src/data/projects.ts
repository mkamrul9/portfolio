export type Project = {
  id: number;
  name: string;
  category: string;
  image: string;
  imageAlt: string;
  imageSource: string;
  preview: "website" | "native-preview";
  color: string;
  description: string;
  focus: string;
  artTheme: "dark" | "light";
  lessonTitle: string;
  lesson: string;
  techStack: string[];
  liveLink: string;
  liveLabel: string;
  githubLink?: string;
  role: string;
  features: { title: string; detail: string }[];
  challenges: string;
  futurePlans: string;
};

export const projectData: Project[] = [
  {
    id: 1,
    name: "Funding Panda",
    category: "Full-stack · Crowdfunding",
    image: "/projects/funding-panda-dashboard.jpg",
    imageAlt:
      "Funding Panda's real student dashboard with funding analytics and project status",
    imageSource: "Captured from the public student demo",
    preview: "website",
    color: "mint",
    description:
      "Academic crowdfunding with secure payments, distinct user roles, and live funding updates.",
    focus: "Secure payments, role-based access, and live funding updates.",
    artTheme: "dark",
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
        title: "From idea to funding",
        detail:
          "Students pitch projects; sponsors discover ideas, contribute funding, and follow progress.",
      },
      {
        title: "Different roles, clear boundaries",
        detail:
          "Separate student, sponsor, and admin workflows backed by authentication and role-based access.",
      },
      {
        title: "Payments and live updates",
        detail:
          "Stripe payment integration and socket-driven funding updates connect the product experience to its backend.",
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
    preview: "website",
    color: "lilac",
    description:
      "Notebooks you can type or handwrite in, and an endless whiteboard to share live.",
    focus: "Canvas rendering, interaction design, and drawing performance.",
    artTheme: "dark",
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
        title: "Type it or write it by hand",
        detail:
          "Headings and checklists sit right next to pen strokes on the same page. PDFs can be imported, written on, and saved again.",
      },
      {
        title: "A whiteboard with no edges",
        detail:
          "Shapes, sticky notes, images, and arrows that stay connected, on an endless board where the line has to keep up with the hand.",
      },
      {
        title: "Share a board, see the cursors",
        detail:
          "Everyone’s cursors and changes show as they happen. Work is saved as you go, and waits on the device if the connection drops.",
      },
    ],
    challenges:
      "Keeping drawing responsive as users interact with the canvas. This project pushed me to think about rendering work and input handling together, rather than treating performance as an afterthought.",
    futurePlans:
      "Continue developing collaboration and expand the drawing tools available in the workspace.",
  },
  {
    id: 3,
    name: "SkillBridge",
    category: "Full-stack · Education",
    image: "/projects/skillbridge-light.jpg",
    imageAlt:
      "SkillBridge's real student dashboard with bookings and learning activity",
    imageSource: "Captured from the public student demo",
    preview: "website",
    color: "sand",
    description:
      "Tutor discovery, session booking, and learning workflows for students and mentors.",
    focus: "Authentication, access policies, and structured data fetching.",
    artTheme: "light",
    lessonTitle: "Roles shape the data model.",
    lesson:
      "Learner, tutor, and admin workflows made access boundaries a first-class design decision.",
    techStack: [
      "Next.js",
      "TypeScript",
      "PostgreSQL",
      "Prisma",
      "Node.js",
      "Express",
      "BetterAuth",
      "TanStack Form",
      "Tailwind CSS",
    ],
    liveLink: "https://skillbridge-frontend-phi.vercel.app/",
    liveLabel: "Live website",
    githubLink: "https://github.com/mkamrul9/SkillBridge-frontend",
    role: "Full-stack development",
    features: [
      {
        title: "Tutor discovery",
        detail:
          "Learners can explore tutors and find an option that fits their learning goals.",
      },
      {
        title: "Booking workflows",
        detail:
          "Session booking connects learner needs with a tutor's availability.",
      },
      {
        title: "Role-aware access",
        detail:
          "Authentication and access policies support the different responsibilities of learners, tutors, and admins.",
      },
    ],
    challenges:
      "Designing access rules that stayed understandable across different user roles, alongside predictable data fetching with the native Fetch API.",
    futurePlans:
      "Explore in-app video sessions and a certification workflow as the learning experience grows.",
  },
  {
    id: 4,
    name: "KanbanSync",
    category: "Full-stack · Team collaboration",
    image: "/projects/kanbansync-board.jpg",
    imageAlt: "KanbanSync's real project interface showing its team task board",
    imageSource: "Captured from the public demo",
    preview: "website",
    color: "blue",
    description:
      "Shared task boards with real-time updates. Built in a team of two.",
    focus: "Optimistic updates and keeping shared state consistent.",
    artTheme: "dark",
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
        title: "Shared task boards",
        detail:
          "Organize work into columns so a team can see what needs attention and what is moving forward.",
      },
      {
        title: "Real-time synchronization",
        detail:
          "WebSocket updates keep connected clients informed when shared tasks change.",
      },
      {
        title: "Responsive interactions",
        detail:
          "Optimistic UI updates make changes feel immediate while the server reconciles shared state.",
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
    category: "Developer tool · Open source",
    image: "/projects/streamshare-interface.jpg",
    imageAlt:
      "StreamShare's actual browser interface for sharing files and receiving uploads",
    imageSource: "Captured locally from the published npm package",
    preview: "website",
    color: "peach",
    description:
      "Zero-dependency file sharing and media streaming over local Wi-Fi.",
    focus: "HTTP range requests, file streams, and cross-platform tooling.",
    artTheme: "light",
    lessonTitle: "HTTP is more than JSON.",
    lesson:
      "Video seeking connects byte-range requests to file streams and partial responses.",
    techStack: ["Node.js", "HTTP", "File streams", "CLI"],
    liveLink: "https://www.npmjs.com/package/streamshare-cli",
    liveLabel: "View on npm",
    role: "CLI and web interface development",
    features: [
      {
        title: "Two-way file transfer",
        detail:
          "Share files from a computer and receive uploads through a browser on another device.",
      },
      {
        title: "Seekable media streams",
        detail:
          "HTTP range requests allow video playback and seeking without downloading an entire file first.",
      },
      {
        title: "Zero runtime dependencies",
        detail:
          "The published package uses standard Node.js modules for its server, filesystem, and network handling.",
      },
    ],
    challenges:
      "Building file transfer and media streaming directly on Node.js primitives. Handling byte ranges and stream I/O made the relationship between HTTP and the filesystem tangible.",
    futurePlans:
      "Improve the transfer experience and continue refining the cross-platform CLI workflow.",
  },
  {
    id: 6,
    name: "ScoopCast",
    category: "Mobile · Audio recording",
    image: "",
    imageAlt:
      "ScoopCast Studio interface preview based on its original source code",
    imageSource: "Interface preview based on the original Studio screen source",
    preview: "native-preview",
    color: "lilac",
    description:
      "An offline audio recorder with timestamped flags and a local session library.",
    focus: "Audio lifecycle, local storage, and gesture-driven interaction.",
    artTheme: "dark",
    lessonTitle: "Recording is a lifecycle.",
    lesson:
      "Audio capture, temporary files, and saved sessions must stay in sync when recording starts and stops.",
    techStack: ["React Native", "Expo", "Audio", "Local storage"],
    liveLink:
      "https://expo.dev/accounts/mkamrul9/projects/EchoRoute/builds/7808b865-f81c-45d0-b84d-b48909eb1483",
    liveLabel: "View Expo build",
    githubLink: "https://github.com/mkamrul9/ScoopCast",
    role: "Mobile application development",
    features: [
      {
        title: "A focused recording studio",
        detail:
          "One-tap recording with an audio waveform and elapsed-time display.",
      },
      {
        title: "Mark important moments",
        detail:
          "Double-tap while recording to add timestamped flags that preserve context.",
      },
      {
        title: "A local session library",
        detail:
          "Save recordings on the device and return to earlier sessions without depending on connectivity.",
      },
    ],
    challenges:
      "Coordinating the audio lifecycle, gestures, and persistent session data. The mobile workflow needs recording state and stored files to stay in sync as users start, mark, and save sessions.",
    futurePlans:
      "Refine the recording and playback experience and prepare for broader mobile distribution.",
  },
];

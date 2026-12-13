export const demoProjects = [
  {
    slug: "lead-management",
    title: "Lead Management",
    videoUrl: new URL(
      "./2-2026-12-13 at 3.35.37 PM.mp4",
      import.meta.url,
    ).href,
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDDVtB5mFLsRdPPH22uMq4pc-W_0v9rKSGHhni18Oo8DD03EqWUhIeT7cpYUvP-Aw-ykyCP7rX9FI6C6vm8-WYXmqmWxg0oJEID8dsUSzXDGUZYCn9otjjXFT9ZL0inUgnzobE6JYC3MaeBVzMECr46Oh1GPux7wfXtKxa3zGQXJb92d2k5c7JIoNUQ_nBGkXHG_pKAHuB0e2xiHxUm_kV7Wat324oe8y1y_ZAZeOA1cxTjGThlHEQdFKUDLafw",
    accent: "#ff4d2e",
    duration: "02:45",
    cohort: "Practice School '26",
    headline:
      "A fast, keyboard-first CRM pipeline built for high-velocity sales teams.",
    description: [
      "Lead Management replaces bloated spreadsheet trackers with an instant kanban and table workspace designed around daily follow-ups. Teams can qualify inbound leads, assign owners, and log touchpoints without leaving the pipeline view.",
      "Built with optimistic UI updates, automated stage-aging alerts, and a clean audit log so nothing slips through the cracks between discovery and close.",
    ],
    stack: ["React", "TypeScript", "Node.js", "PostgreSQL", "Tailwind CSS"],
    github: "https://github.com/practice-school/lead-management",
    githubLabel: "practice-school/lead-management",
    liveUrl: "https://leadflow.practiceschool.dev",
    liveLabel: "leadflow.practiceschool.dev",
    isHosted: true,
    lead: {
      name: "Aarav Mehta",
      initials: "AM",
      role: "Team Lead · System Architecture & Pipeline Engine",
      github: "https://github.com/aaravmehta",
      handle: "@aaravmehta",
    },
    members: [
      {
        name: "Riya Nair",
        initials: "RN",
        role: "Frontend & Motion",
        detail:
          "Built the drag-and-drop kanban board, keyboard shortcuts, and optimistic state sync.",
        github: "https://github.com/riyanair",
        handle: "@riyanair",
      },
      {
        name: "Kabir Verma",
        initials: "KV",
        role: "Backend & API",
        detail:
          "Designed the PostgreSQL schema, webhook ingestion, and role-based access control.",
        github: "https://github.com/kabirverma",
        handle: "@kabirverma",
      },
      {
        name: "Sneha Iyer",
        initials: "SI",
        role: "Analytics & QA",
        detail:
          "Implemented conversion funnel charts, CSV import/export, and end-to-end test suites.",
        github: "https://github.com/snehaiyer",
        handle: "@snehaiyer",
      },
    ],
  },
  {
    slug: "skill-tracker",
    title: "Skill Tracker",
    videoUrl: new URL(
      "./4atsApp Video 2026-12-13 at 3.35.38 PM.mp4",
      import.meta.url,
    ).href,
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDb5fVKiA6Ql_RlryuhQdcBACoq7KYrNcZ3mrdoG-lBenxwuuc4k0g_xDu3fgi_Foii-iztf77L0woyU1ozG5eo-M9OZ6bLml0uDN8j9XJ9Y_ieRh2VlxQ6Qy1n79ODT0adddERcjb0mBhBIOBcTRqRM9PgWcPudrL9wq6HxJZGfh8NUt69kf_MDANYcuZp4lTzG0WOESeguda-RhmLAyAY0rk_mx7AhQEhYy_XTgy5wlBB994eah63KrUPzw",
    accent: "#dfbb7e",
    duration: "02:18",
    cohort: "Practice School '26",
    headline:
      "Visualizing team competencies, learning arcs, and mentorship readiness.",
    description: [
      "Skill Tracker gives engineering and design cohorts a shared map of capabilities across frontend, systems, and craft. Mentors can spot skill gaps early and pair learners with targeted practice modules.",
      "Features interactive radar matrices, milestone verification, and weekly reflection logs tied directly to project deliverables.",
    ],
    stack: ["Next.js", "TypeScript", "Prisma", "D3.js", "PostgreSQL"],
    github: "https://github.com/practice-school/skill-tracker",
    githubLabel: "practice-school/skill-tracker",
    liveUrl: "https://skills.practiceschool.dev",
    liveLabel: "skills.practiceschool.dev",
    isHosted: true,
    lead: {
      name: "Diya Kulkarni",
      initials: "DK",
      role: "Team Lead · Product Design & Competency Graph",
      github: "https://github.com/diyakulkarni",
      handle: "@diyakulkarni",
    },
    members: [
      {
        name: "Rohan Das",
        initials: "RD",
        role: "Data Visualization",
        detail:
          "Crafted the custom D3 radar charts and cohort progression heatmaps.",
        github: "https://github.com/rohandas",
        handle: "@rohandas",
      },
      {
        name: "Ananya Sen",
        initials: "AS",
        role: "Full-Stack",
        detail:
          "Built mentor endorsement workflows, notifications, and Prisma data models.",
        github: "https://github.com/ananyasen",
        handle: "@ananyasen",
      },
      {
        name: "Vikram Joshi",
        initials: "VJ",
        role: "Auth & Infra",
        detail:
          "Set up SSO authentication, role permissions, and CI/CD preview deployments.",
        github: "https://github.com/vikramjoshi",
        handle: "@vikramjoshi",
      },
    ],
  },
  {
    slug: "skill-tracker-mobile-app",
    title: "Skill Tracker Mobile App",
    videoUrl: new URL("./3.mp4", import.meta.url).href,
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrAHUAfeD6UPNyhJG2v8adXLqphSVXD9rQYbxgmYSXjEouyPLemVFsXrh8w7MNxt8GYLVtFV4Ahfk7Zu3AUC4resQecYuQ4klvkvyqc3vgibdy10cZfVzA_NbwxzRceCHgAchc7ACdhe_btQn9zV3xzA3tOb1_w8DT2ZSW5AvJhyt7_WfyQP85La-mjfWopNDiLu4ru7YGSG9i5TmI_ebrgaKwoRSoVSYKudLw6xwogUU1FmC2ckQedauwtsE68AlfJyD-67",
    accent: "#91a7bb",
    duration: "01:54",
    cohort: "Practice School '26",
    headline: "Daily practice streaks and quick skill check-ins in your pocket.",
    description: [
      "The companion mobile app brings Skill Tracker's habit loop to iOS and Android. Learners log 60-second daily reflections, track practice streaks, and receive mentor feedback on the go.",
      "Designed for offline-first reliability with background sync and tactile gesture interactions.",
    ],
    stack: ["React Native", "Expo", "TypeScript", "SQLite", "REST API"],
    github: "https://github.com/practice-school/skill-tracker-mobile",
    githubLabel: "practice-school/skill-tracker-mobile",
    liveUrl: "https://expo.dev/@practice-school/skill-tracker",
    liveLabel: "expo.dev/@practice-school/skill-tracker",
    isHosted: true,
    lead: {
      name: "Nikhil Rao",
      initials: "NR",
      role: "Team Lead · Mobile Architecture & Offline Sync",
      github: "https://github.com/nikhilrao",
      handle: "@nikhilrao",
    },
    members: [
      {
        name: "Tara Pillai",
        initials: "TP",
        role: "Mobile UI & Gestures",
        detail:
          "Implemented animated streak rings, haptic feedback, and bottom-sheet check-ins.",
        github: "https://github.com/tarapillai",
        handle: "@tarapillai",
      },
      {
        name: "Devansh Gupta",
        initials: "DG",
        role: "Local Storage",
        detail:
          "Built SQLite offline queue and conflict-free background synchronization.",
        github: "https://github.com/devanshgupta",
        handle: "@devanshgupta",
      },
      {
        name: "Meera Krishnan",
        initials: "MK",
        role: "Notifications & QA",
        detail:
          "Configured Expo push notifications and cross-device regression testing.",
        github: "https://github.com/meerakrishnan",
        handle: "@meerakrishnan",
      },
    ],
  },
  {
    slug: "timegen",
    title: "Timegen",
    videoUrl: new URL(
      "./5tsApp Video 2026-12-13 at 3.35.38 PM.mp4",
      import.meta.url,
    ).href,
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDf4KZbsacOlsqP11pi3d81OC1RbVpFSVs2V-M50hgl3Z3cenv6MQYxnAzL7Bwi8LncFfd98Ud_vpj5vjwGjh9G0DgLd8ZZiCZCBd-U6jHAs3ecA9qRosdxlrDmgiLTtPC12k05G1eOjadhmCeK8bk9cxbqp_KTpXj3v3pqwE68De05LYRWN_64GbNeIkg-eiIOQsDXZCs8GUdz9SDV6XPJhBb6DpCurSc1yeYBq3TW0nqNr6WDEA",
    accent: "#a5b8a0",
    duration: "02:32",
    cohort: "Practice School '26",
    headline: "Calm, constraint-aware schedule generation for deep work blocks.",
    description: [
      "Timegen turns a messy task backlog and calendar constraints into a realistic, balanced daily schedule. Instead of packing every hour, it protects focus blocks and automatically buffers transitions.",
      "Includes one-click re-planning when meetings shift and a monospace timeline view built for clarity.",
    ],
    stack: ["React", "TypeScript", "Python", "FastAPI", "OR-Tools"],
    github: "https://github.com/practice-school/timegen",
    githubLabel: "practice-school/timegen",
    liveUrl: "https://timegen.practiceschool.dev",
    liveLabel: "timegen.practiceschool.dev",
    isHosted: true,
    lead: {
      name: "Siddharth Menon",
      initials: "SM",
      role: "Team Lead · Scheduling Solver & FastAPI Backend",
      github: "https://github.com/siddharthmenon",
      handle: "@siddharthmenon",
    },
    members: [
      {
        name: "Ishita Roy",
        initials: "IR",
        role: "Timeline UI",
        detail:
          "Designed and built the interactive drag-to-resize time-blocking canvas.",
        github: "https://github.com/ishitaroy",
        handle: "@ishitaroy",
      },
      {
        name: "Arjun Kapoor",
        initials: "AK",
        role: "Calendar Sync",
        detail:
          "Integrated two-way Google Calendar OAuth sync and conflict detection.",
        github: "https://github.com/arjunkapoor",
        handle: "@arjunkapoor",
      },
      {
        name: "Neha Bhat",
        initials: "NB",
        role: "Constraint Engine",
        detail:
          "Tuned priority weighting and energy-level heuristics in the Python solver.",
        github: "https://github.com/nehabhat",
        handle: "@nehabhat",
      },
    ],
  },
  {
    slug: "ai-counsellor",
    title: "AI Counsellor",
    videoUrl: new URL(
      "./WhatsApp Video 2026-12-13 at 3.35.37 PM.mp4",
      import.meta.url,
    ).href,
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrBJYuDhCqfhMxLMal0r_B_Nfs7LK7Z9NH0EGUX4MCKd3GpqPnWfPCv8VLUXCd0b64XTh_HpUINdnet-vu7pKna9uWEKYj6BFK8Y9HLBfU2ug_nIQ5Ij9r5h6jKSuIQ7JJAvJFrJeV-Gt1ZO_0_9UQUZsws8TCI1ORWxELtiV3WtRUvv1lphtXa7D7D2DIjFhZ532oh6yYZiuOTsFUDHPBOVOU7mSUGGO8UI3KSY6nXsXA1XDElqCytzw8Vts-KTy4",
    accent: "#b7a6d9",
    duration: "03:04",
    cohort: "Practice School '26",
    headline:
      "Structured career and academic guidance backed by real curriculum data.",
    description: [
      "AI Counsellor helps students navigate course selections, project tracks, and career pathways through grounded, conversational sessions. Rather than generic chat, it outputs structured roadmaps and actionable next steps.",
      "Powered by retrieval over verified institutional handbooks, prerequisite graphs, and alumni outcome data.",
    ],
    stack: ["Next.js", "TypeScript", "Python", "pgvector", "Tailwind CSS"],
    github: "https://github.com/practice-school/ai-counsellor",
    githubLabel: "practice-school/ai-counsellor",
    liveUrl: "https://counsellor.practiceschool.dev",
    liveLabel: "counsellor.practiceschool.dev",
    isHosted: true,
    lead: {
      name: "Karan Malhotra",
      initials: "KM",
      role: "Team Lead · RAG Pipeline & Evaluation",
      github: "https://github.com/karanmalhotra",
      handle: "@karanmalhotra",
    },
    members: [
      {
        name: "Pooja Sharma",
        initials: "PS",
        role: "Conversational UI",
        detail:
          "Built streaming response cards, citation drawers, and pathway previews.",
        github: "https://github.com/poojasharma",
        handle: "@poojasharma",
      },
      {
        name: "Aditya Jain",
        initials: "AJ",
        role: "Vector Indexing",
        detail:
          "Implemented pgvector embeddings, chunking, and prerequisite graph queries.",
        github: "https://github.com/adityajain",
        handle: "@adityajain",
      },
      {
        name: "Zoya Khan",
        initials: "ZK",
        role: "Safety & Guardrails",
        detail:
          "Added citation verification, hallucination checks, and feedback telemetry.",
        github: "https://github.com/zoyakhan",
        handle: "@zoyakhan",
      },
    ],
  },
];

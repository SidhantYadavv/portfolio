import type { WaveId } from "@/lib/waves";

export type Channel = 1 | 2 | 3 | 4;

export type Project = {
  title: string;
  /** Oscilloscope channel — sets the project's accent colour */
  channel: Channel;
  /** What the hero scope shows when this project's channel button is pressed */
  signal: { name: string; wave: WaveId; label: string; line: string };
  /** One sentence: what it is */
  overview: string;
  /** What I built — specific pieces of the work */
  built: string[];
  /** The headline result or defining trait */
  highlight: string;
  /** Role and dates, when it was paid work */
  role?: string;
  tags: string[];
  href?: string;
  /** Drop your screen recording in public/videos/ with this filename */
  video?: string;
};

export const projects: Project[] = [
  {
    title: "Voice-Controlled ML Robot Arm",
    channel: 1,
    signal: {
      name: "Robot Arm",
      wave: "servo",
      label: "Servo pulses",
      line: "A voice-controlled arm I'm teaching to grasp from its own attempts.",
    },
    overview:
      "A 6-DOF robot arm designed to take spoken commands and teach itself to grasp from its own attempts.",
    built: [
      "Built the arm with servo control in Arduino C++; a Python control layer is in development.",
      "A custom CNN, designed and trained from scratch in PyTorch on images the arm captures and labels through its own grasp attempts.",
      "An OpenCV vision system that detects colored blocks from an overhead camera and maps pixels to real-world coordinates with ArUco marker calibration.",
      "Voice control (\"Hey Claw\") using Whisper speech recognition and an LLM that turns spoken commands into structured pick-and-place actions.",
    ],
    highlight: "Arm built, learning and voice in progress",
    tags: ["Python", "PyTorch", "OpenCV", "Whisper", "LLM", "Arduino", "C++"],
  },
  {
    title: "Almagest: Citation-Grounded RAG for Research Papers",
    channel: 2,
    signal: {
      name: "Almagest",
      wave: "stream",
      label: "Token stream",
      line: "Cited answers over research papers, with each source passage highlighted.",
    },
    overview:
      "Full-stack RAG app that streams cited answers over research papers via SSE; each citation opens the source PDF with the exact passage highlighted via PDF.js.",
    built: [
      "pgvector retrieval on PostgreSQL with an HNSW index, Alembic migrations, and transactional ingestion.",
      "An ablation of hybrid search and cross-encoder reranking, shipping the top performer at 84% hit@5 and 226 ms median latency.",
      "An LLM-as-judge evaluation harness gated in GitHub Actions — 98.7% answer correctness, 99% claim-level faithfulness, and 100% abstention on 43 questions; benchmarked models to reach 0.65 s to first token.",
    ],
    highlight: "99% claim-level faithfulness",
    tags: [
      "FastAPI",
      "React",
      "TypeScript",
      "PostgreSQL",
      "pgvector",
      "Alembic",
      "PDF.js",
      "SSE",
      "GitHub Actions",
    ],
    href: "https://github.com/SidhantYadavv/rag-knowledge-chatbot",
    video: "/videos/rag-chatbot.mp4",
  },
  {
    title: "Clawd Video Platform",
    channel: 3,
    signal: {
      name: "Clawd Video",
      wave: "video",
      label: "Video scanline",
      line: "An AI video platform for a startup in the Google Accelerator.",
    },
    role: "Software engineer · Modiva Studios · Jan–Apr 2026",
    overview:
      "Full-stack AI video generation platform (clawdvideo.com) for Modiva Studios in the Google Accelerator.",
    built: [
      "A production-grade web app built from scratch with React, Vite, and Node.js/Express, generating video with Google's Veo models.",
      "An agentic Gemini workflow for Veo with intent routing, clarifying questions, web research, and self-correction.",
      "A Stripe-metered SaaS backend on Cloud Run and Cloud SQL, built collaboratively, with subscription tiers and webhook sync.",
      "Clerk authentication and a responsive, mobile-first UI with custom animations.",
    ],
    highlight: "Built for a Google Accelerator startup",
    tags: [
      "React",
      "Vite",
      "Node.js",
      "Express",
      "Gemini",
      "Google Veo",
      "Stripe",
      "Cloud Run",
      "Cloud SQL",
      "Tailwind",
      "Clerk",
    ],
    href: "https://clawdvideo.com",
  },
  {
    title: "Financial News ETL & Dashboard",
    channel: 4,
    signal: {
      name: "Financial News ETL",
      wave: "market",
      label: "Market feed",
      line: "Daily financial headlines, scored for sentiment on a dashboard.",
    },
    overview:
      "Production-grade ETL pipeline that extracts daily financial news via REST APIs and loads structured records into a relational database.",
    built: [
      "Transforms data with Pandas and runs VADER sentiment analysis on every article.",
      "Designed a schema with SQLAlchemy and containerized the backend with Docker.",
      "A Next.js/React dashboard with a glassmorphism UI for live sentiment trends and macroeconomic insights pulled directly from the database.",
    ],
    highlight: "Hands-off automation after deployment",
    tags: ["Python", "Prefect", "Pandas", "SQLAlchemy", "Docker", "Next.js"],
    href: "https://github.com/SidhantYadavv/financial-etl-pipeline",
    video: "/videos/financial-etl.mov",
  },
];

// From the Work Experience section of public/resume.pdf. Current roles first.
export type Experience = {
  role: string;
  company: string;
  href?: string;
  start: string;
  end: string;
  /** First and last month as YYYY-MM, for the signal chart. No `to` means still going */
  from: string;
  to?: string;
  /** Role is ongoing: lights the timeline marker */
  current?: boolean;
  location?: string;
  summary?: string;
  points: string[];
  tags: string[];
};

export const experience: Experience[] = [
  {
    role: "Software Engineering Intern",
    company: "Mercury Mortgages",
    start: "Sept 2026",
    end: "Jan 2027",
    from: "2026-09",
    to: "2027-01",
    current: true,
    points: [
      "Engineered a production accounts-payable platform with Next.js, TypeScript, FastAPI, and PostgreSQL, used by 30+ staff across 29 corporations to process 1,000+ invoices and $6M+ in payables, with multi-level approvals and Microsoft SSO.",
      "Built an LLM extraction pipeline on the Claude API that auto-fills invoice fields and GL codes from PDFs and scans at 95–97% accuracy, with confidence gating and a per-vendor feedback loop learning from 3,700+ reviews.",
      "Integrated the Sage 300 ERP API to sync 5,900+ GL codes and auto-post approved invoices, removing manual double entry.",
      "Built RBC payment-run automation with ACH file generation and EFT micro-deposit bank verification, plus an append-only audit log (14K+ events) and a pytest suite of 3,800+ tests.",
      "Shipped an internal email platform with FastAPI and Mailgun, including open and click tracking, and automated lease PDFs in React and Prisma.",
    ],
    tags: [
      "Next.js",
      "TypeScript",
      "FastAPI",
      "PostgreSQL",
      "Claude API",
      "Sage 300",
      "pytest",
      "Mailgun",
      "Prisma",
      "Microsoft SSO",
    ],
  },
  {
    role: "Autonomy Software Developer",
    company: "Waterloo Aerial Robotics Group",
    start: "Nov 2026",
    end: "Present",
    from: "2026-11",
    current: true,
    points: [
      "Developed Python autonomy software for an autonomous drone, flying full missions (arm, takeoff, waypoint survey, land) against an ArduPilot SITL simulator in Dockerized ROS 2 Humble and MAVROS environments.",
      "Implemented a behavior-tree perception behavior that captures and publishes images at each waypoint over ROS 2 topics, tested with a custom deterministic simulated camera for reproducible, hardware-free runs.",
      "Wrote pytest coverage for the team's waypoint navigation utilities, validated through GitHub Actions CI and code review.",
    ],
    tags: [
      "Python",
      "ROS 2",
      "MAVROS",
      "ArduPilot SITL",
      "Docker",
      "pytest",
      "GitHub Actions",
    ],
  },
  {
    role: "Software Engineer",
    company: "Modiva Studios",
    start: "Jan 2026",
    end: "Apr 2026",
    from: "2026-01",
    to: "2026-04",
    points: [
      "Built a full-stack AI video generation platform using React, Vite, Node.js, and Express, delivering a production-grade web app from scratch for a startup in the Google Accelerator.",
      "Built an agentic Gemini workflow for Veo with intent routing, clarifying questions, web research, and self-correction.",
      "Collaborated on a Stripe-metered SaaS backend on Cloud Run and Cloud SQL with subscription tiers and webhook sync.",
      "Developed responsive UI components with Tailwind CSS, custom animations, and mobile-first layouts.",
    ],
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
      "Tailwind CSS",
    ],
  },
];

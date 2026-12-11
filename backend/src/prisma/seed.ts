import crypto from "node:crypto";
import { db } from "../prisma/db";

interface SeedTurnTemplate {
  questionText: string;
  userAnswer: string;
  feedback: string;
  score: number;
}

interface SeedInterviewTemplate {
  titleRole: string;
  status: "completed" | "in_progress";
  overallScore: number | null;
  summary: string | null;
  turns: SeedTurnTemplate[];
}

interface SeedUserTemplate {
  email: string;
  name: string;
  role: string;
  subscription: string;
  profile: {
    headline: string;
    bio: string;
    targetRole: string;
    experienceYears: number;
    skills: string;
    location: string;
    avatarUrl: string | null;
  };
  interviews: SeedInterviewTemplate[];
}

function hashPassword(plain: string): string {
  return crypto.createHash("sha256").update(plain).digest("hex");
}

function buildQuestionSet(role: string, setIndex: number): SeedTurnTemplate[] {
  const basePrompts: Array<{
    q: string;
    a: string;
    f: string;
    baseScore: number;
  }> = [
    {
      q: `Walk me through a challenging ${role} problem you solved recently.`,
      a: `I profiled a bottleneck in a production ${role} service, isolated slow queries and redundant network calls, and introduced caching with clear fallback behavior.`,
      f: "Strong structure and clear ownership. Add concrete latency or throughput metrics to make the impact sharper.",
      baseScore: 8,
    },
    {
      q: `How do you design reliable APIs and handle partial failures for ${role} systems?`,
      a: "I enforce input validation, idempotency keys on mutating endpoints, bounded retries with backoff, and structured error responses.",
      f: "Good coverage of reliability primitives. Mention dead-letter handling or circuit breakers for downstream outages.",
      baseScore: 8,
    },
    {
      q: "Tell me about a time you disagreed with a teammate on a technical decision.",
      a: "We compared two approaches using a small proof-of-concept and trade-off checklist, agreed on success criteria upfront, and aligned on the simpler maintainable option.",
      f: "Collaborative and objective conflict resolution. Highlight how you followed up after shipping.",
      baseScore: 9,
    },
    {
      q: "How do you debug an issue that only happens intermittently in production?",
      a: "I correlate request IDs across logs and traces, reproduce with realistic payload fixtures, and check recent deploys, resource limits, and external dependencies.",
      f: "Methodical debugging workflow. Including feature flags or canary rollouts would strengthen the answer.",
      baseScore: 8,
    },
    {
      q: "How do you approach database schema design and indexing?",
      a: "I model entities around access patterns and invariants first, add indexes for frequent filters and joins, and verify query plans before migrating.",
      f: "Solid relational fundamentals. Note write overhead and index bloat when indexing high-write tables.",
      baseScore: 7,
    },
    {
      q: "How do you balance delivery speed with code quality under a tight deadline?",
      a: "I scope an MVP cleanly, isolate risky edges behind clear interfaces, write focused tests for critical paths, and log follow-up refactoring tasks.",
      f: "Practical trade-off judgment. Keep technical debt items visible so they do not linger.",
      baseScore: 8,
    },
    {
      q: "Describe a mistake or bug you caused and what changed afterward.",
      a: "A missing null/boundary check caused a runtime failure on edge inputs; I fixed the guard, added regression tests, and updated our validation checklist.",
      f: "Accountable and learning-oriented. Emphasize systemic prevention over individual vigilance.",
      baseScore: 9,
    },
    {
      q: "How do you keep technical explanations clear for non-technical stakeholders?",
      a: "I lead with business impact, user risk, and timelines rather than internal jargon, using concrete examples to confirm shared understanding.",
      f: "Clear communication framing. Tailor depth to whether stakeholders need status, risk, or trade-offs.",
      baseScore: 8,
    },
    {
      q: "How do you test asynchronous workflows and external API integrations?",
      a: "I test core business logic with deterministic unit tests, use contract/mocked boundaries for external APIs, and run integration tests against real stores.",
      f: "Balanced testing pyramid. Mention timeout and rate-limit simulation for third-party APIs.",
      baseScore: 7,
    },
    {
      q: `What are you looking for next in a ${role} position?`,
      a: "I want a team with strong engineering standards, meaningful ownership from design to production, and room to grow system architecture skills.",
      f: "Clear and authentic motivation. Connect your goals directly to the team's product challenges.",
      baseScore: 8,
    },
  ];

  return basePrompts.map((item, idx) => {
    const adjustedScore = Math.max(
      5,
      Math.min(10, item.baseScore + ((idx + setIndex) % 2 === 0 ? 0 : -1)),
    );
    return {
      questionText: `Round ${setIndex + 1} — ${item.q}`,
      userAnswer: item.a,
      feedback: item.f,
      score: adjustedScore,
    };
  });
}

const SEED_USERS: SeedUserTemplate[] = [
  {
    email: "tunde.okafor@example.com",
    name: "Tunde Okafor",
    role: "member",
    subscription: "pro",
    profile: {
      headline: "Full-Stack Software Engineer",
      bio: "Builds TypeScript, Node.js, and React applications with a focus on clean APIs and predictable state.",
      targetRole: "Full-Stack Engineer",
      experienceYears: 3,
      skills: "TypeScript, React, Node.js, Express, PostgreSQL, REST APIs",
      location: "Cape Town, South Africa",
      avatarUrl: null,
    },
    interviews: [
      {
        titleRole: "Full-Stack Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Strong end-to-end engineering fundamentals and clear communication; quantify performance wins further.",
        turns: buildQuestionSet("Full-Stack Engineer", 0),
      },
      {
        titleRole: "Backend TypeScript Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Good API design and error handling instincts; expand on observability and queue backpressure.",
        turns: buildQuestionSet("Backend TypeScript Engineer", 1),
      },
      {
        titleRole: "Frontend React Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Thoughtful UI state and component boundaries; add more detail on accessibility and rendering trade-offs.",
        turns: buildQuestionSet("Frontend React Engineer", 2),
      },
    ],
  },
  {
    email: "lerato.mokoena@example.com",
    name: "Lerato Mokoena",
    role: "member",
    subscription: "free",
    profile: {
      headline: "Backend & Distributed Systems Developer",
      bio: "Focused on reliable microservices, relational data modeling, and automated testing.",
      targetRole: "Backend Engineer",
      experienceYears: 4,
      skills: "Node.js, C#, PostgreSQL, SQL, Docker, Redis",
      location: "Johannesburg, South Africa",
      avatarUrl: null,
    },
    interviews: [
      {
        titleRole: "Backend Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Solid data modeling and incident response habits; highlight concrete failure-recovery metrics.",
        turns: buildQuestionSet("Backend Engineer", 0),
      },
      {
        titleRole: "Platform Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Good operational discipline and CI/CD awareness; deepen multi-region and rollout risk answers.",
        turns: buildQuestionSet("Platform Engineer", 1),
      },
      {
        titleRole: "API Systems Engineer",
        status: "completed",
        overallScore: 7,
        summary:
          "Clear grasp of validation and idempotency; structure answers with concise problem-action-result flow.",
        turns: buildQuestionSet("API Systems Engineer", 2),
      },
    ],
  },
  {
    email: "claire.dubois@example.com",
    name: "Claire Dubois",
    role: "member",
    subscription: "pro",
    profile: {
      headline: "AI & Applied ML Engineer",
      bio: "Designs LLM-backed workflows, structured evaluation pipelines, and resilient backend services.",
      targetRole: "AI Engineer",
      experienceYears: 3,
      skills: "Python, TypeScript, LLM Evaluation, RAG, PostgreSQL, FastAPI",
      location: "Montreal, Canada",
      avatarUrl: null,
    },
    interviews: [
      {
        titleRole: "AI Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Strong practical approach to reliability and structured outputs; include more eval metrics and latency trade-offs.",
        turns: buildQuestionSet("AI Engineer", 0),
      },
      {
        titleRole: "ML Platform Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Good focus on reproducibility and fallback handling; add cost/token budgeting examples.",
        turns: buildQuestionSet("ML Platform Engineer", 1),
      },
      {
        titleRole: "Full-Stack AI Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Clear product and systems balance; tighten behavioral examples with measurable outcomes.",
        turns: buildQuestionSet("Full-Stack AI Engineer", 2),
      },
    ],
  },
  {
    email: "priya.nair@example.com",
    name: "Priya Nair",
    role: "member",
    subscription: "free",
    profile: {
      headline: "Product-Minded Frontend Engineer",
      bio: "Crafts fast, accessible web and mobile interfaces with strong design-system discipline.",
      targetRole: "Frontend Engineer",
      experienceYears: 2,
      skills: "React, React Native, TypeScript, CSS, Testing Library",
      location: "Durban, South Africa",
      avatarUrl: null,
    },
    interviews: [
      {
        titleRole: "Frontend Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Empathetic user focus and clear debugging steps; connect component choices to measurable UX metrics.",
        turns: buildQuestionSet("Frontend Engineer", 0),
      },
      {
        titleRole: "Mobile React Native Engineer",
        status: "completed",
        overallScore: 7,
        summary:
          "Good grasp of client state and offline edge cases; cover native/bridge performance trade-offs in more depth.",
        turns: buildQuestionSet("Mobile React Native Engineer", 1),
      },
      {
        titleRole: "UI Systems Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Thoughtful cross-team collaboration and code quality habits; expand on regression testing strategy.",
        turns: buildQuestionSet("UI Systems Engineer", 2),
      },
    ],
  },
  {
    email: "david.mensah@example.com",
    name: "David Mensah",
    role: "member",
    subscription: "pro",
    profile: {
      headline: "Software Engineer — Cloud & Data",
      bio: "Builds data-intensive backend services, SQL pipelines, and fault-tolerant APIs.",
      targetRole: "Backend Software Engineer",
      experienceYears: 5,
      skills:
        "PostgreSQL, TypeScript, Node.js, SQL Optimization, Cloud Architecture",
      location: "Accra, Ghana",
      avatarUrl: null,
    },
    interviews: [
      {
        titleRole: "Backend Software Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Experienced troubleshooting and database awareness; keep answers concise under time pressure.",
        turns: buildQuestionSet("Backend Software Engineer", 0),
      },
      {
        titleRole: "Data-Intensive Systems Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Strong schema and query instincts; highlight migration safety and rollback plans.",
        turns: buildQuestionSet("Data-Intensive Systems Engineer", 1),
      },
      {
        titleRole: "Senior Full-Stack Engineer",
        status: "completed",
        overallScore: 8,
        summary:
          "Clear technical leadership and stakeholder alignment; add more mentoring and architecture trade-off detail.",
        turns: buildQuestionSet("Senior Full-Stack Engineer", 2),
      },
    ],
  },
];

async function seed() {
  const now = new Date();
  let userOffset = 0;

  for (const seedUser of SEED_USERS) {
    let user = await db.orm.public.User.where({
      email: seedUser.email,
    }).first();

    if (!user) {
      await db.orm.public.User.create({
        email: seedUser.email,
        password: hashPassword("Password123!"),
        name: seedUser.name,
        role: seedUser.role,
        subscription: seedUser.subscription,
        createdAt: now,
        lastLogedOutAt: null,
      });

      user = await db.orm.public.User.where({ email: seedUser.email }).first();
    }

    if (!user) {
      throw new Error(`Failed to resolve seeded user for ${seedUser.email}`);
    }

    const existingProfile = await db.orm.public.Profile.where({
      userId: user.id,
    }).first();

    if (!existingProfile) {
      await db.orm.public.Profile.create({
        userId: user.id,
        headline: seedUser.profile.headline,
        bio: seedUser.profile.bio,
        targetRole: seedUser.profile.targetRole,
        experienceYears: seedUser.profile.experienceYears,
        skills: seedUser.profile.skills,
        location: seedUser.profile.location,
        avatarUrl: seedUser.profile.avatarUrl,
        createdAt: now,
      });
    }

    const existingInterviews = await db.orm.public.Interview.where({
      userId: user.id,
    }).all();

    if (existingInterviews.length >= seedUser.interviews.length) {
      userOffset += 1;
      continue;
    }

    let interviewOffset = 0;

    for (const ivSeed of seedUser.interviews) {
      const startedAt = new Date(
        now.getTime() -
          (userOffset * 10 + interviewOffset * 2 + 1) * 3600 * 1000,
      );
      const completedAt = new Date(startedAt.getTime() + 25 * 60 * 1000);

      await db.orm.public.Interview.create({
        userId: user.id,
        targetRole: ivSeed.titleRole,
        maxQuestions: 10,
        questionCount: ivSeed.turns.length,
        status: ivSeed.status,
        overallScore: ivSeed.overallScore,
        summary: ivSeed.summary,
        startedAt,
        completedAt,
        createdAt: startedAt,
      });

      const createdInterview = await db.orm.public.Interview.where({
        userId: user.id,
        targetRole: ivSeed.titleRole,
      }).first();

      if (!createdInterview) {
        throw new Error(
          `Failed to resolve interview "${ivSeed.titleRole}" for user ${user.id}`,
        );
      }

      let turnIndex = 0;

      for (const turnSeed of ivSeed.turns) {
        const askedAt = new Date(
          startedAt.getTime() + turnIndex * 2 * 60 * 1000,
        );
        const answeredAt = new Date(askedAt.getTime() + 90 * 1000);

        await db.orm.public.InterviewTurn.create({
          interviewId: createdInterview.id,
          questionIndex: turnIndex + 1,
          questionText: turnSeed.questionText,
          userAnswer: turnSeed.userAnswer,
          feedback: turnSeed.feedback,
          score: turnSeed.score,
          askedAt,
          answeredAt,
          createdAt: askedAt,
        });

        turnIndex += 1;
      }

      interviewOffset += 1;
    }

    userOffset += 1;
  }

  console.log(
    "Seed complete: 5 users, 15 interviews, and 150 interview turns ensured.",
  );
}

seed()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });

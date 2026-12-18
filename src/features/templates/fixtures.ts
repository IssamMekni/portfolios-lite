import type { TemplateData, TemplateProject } from "./types";

const sampleArtwork =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Crect width='160' height='90' fill='%23F5E7DD'/%3E%3Cpath d='M0 72 52 22l32 32 22-20 54 56H0Z' fill='%23C2410C' opacity='.72'/%3E%3Ccircle cx='124' cy='24' r='11' fill='%23E4DED2'/%3E%3C/svg%3E";

const descriptionAtLimit =
  "A thoughtful collection of small, dependable tools that make everyday work clearer and more humane. ".repeat(
    6,
  ).slice(0, 500);

const projects: TemplateProject[] = [
  {
    id: "accessibility-audit",
    title:
      "Building an Accessible Open-Source Portfolio Platform for Independent Developers",
    description:
      "A clear, fast portfolio builder with accessible templates, durable autosave, and straightforward publishing.",
    liveUrl: "https://example.com/portfolio",
    repoUrl: "https://github.com/example/portfolio",
    imageUrl: sampleArtwork,
    tags: ["Next.js", "Accessibility", "Open source"],
  },
  {
    id: "design-system",
    title: "A small design system for thoughtful teams",
    description: descriptionAtLimit,
    liveUrl: "https://example.com/design-system",
    repoUrl: "https://github.com/example/design-system",
    imageUrl: sampleArtwork,
    tags: ["TypeScript", "Design systems", "CSS"],
  },
  {
    id: "field-notes",
    title: "Field Notes",
    description: "An offline-first notebook for research and quick sketches.",
    liveUrl: "https://example.com/field-notes",
    repoUrl: "https://github.com/example/field-notes",
    imageUrl: sampleArtwork,
    tags: ["React", "PWA", "IndexedDB"],
  },
  {
    id: "civic-map",
    title: "Civic Map",
    description: "A community-maintained map of useful public resources.",
    liveUrl: "https://example.com/civic-map",
    repoUrl: "https://github.com/example/civic-map",
    imageUrl: sampleArtwork,
    tags: ["Maps", "Community", "Open data"],
  },
  {
    id: "quiet-hours",
    title: "Quiet Hours",
    description: "A gentle way to coordinate focus time across a team.",
    liveUrl: "https://example.com/quiet-hours",
    repoUrl: "https://github.com/example/quiet-hours",
    imageUrl: sampleArtwork,
    tags: ["Productivity", "UX", "Web"],
  },
];

export const fullData: TemplateData = {
  general: {
    name: "Avery Morgan",
    headline: "Developer and thoughtful systems builder",
    about:
      "I build useful software with care for the people who depend on it.\n\nMy work brings product thinking, accessible interfaces, and reliable systems together.",
    location: "Portland, Oregon",
    contactEmail: "avery@example.com",
    links: [
      {
        kind: "github",
        label: "GitHub",
        url: "https://github.com/example",
      },
      {
        kind: "linkedin",
        label: "LinkedIn",
        url: "https://linkedin.com/in/example",
      },
      { kind: "x", label: "X", url: "https://x.com/example" },
      {
        kind: "website",
        label: "Writing",
        url: "https://example.com/notes",
      },
    ],
    avatarUrl: sampleArtwork,
    availability: { open: true, text: "Open to thoughtful opportunities" },
  },
  projects,
};

export const minimalData: TemplateData = {
  general: {
    name: "Your name",
    headline: "Your headline",
  },
  projects: [],
};

export const arabicData: TemplateData = {
  general: {
    name: "ليلى منصور",
    headline: "مهندسة برمجيات ومصممة منتجات",
    about:
      "أصمم وأبني أدوات رقمية بسيطة تساعد الناس على إنجاز أعمالهم اليومية.\n\nأهتم بإمكانية الوصول والتفاصيل الصغيرة التي تجعل التجربة أفضل.",
    location: "عمّان، الأردن",
    contactEmail: "layla@example.com",
    links: [
      { kind: "github", label: "GitHub", url: "https://github.com/example" },
    ],
  },
  projects: [
    {
      id: "community-library",
      title: "مكتبة الحي",
      description: "منصة مجتمعية لتبادل الكتب وتنظيم الفعاليات المحلية.",
      liveUrl: "https://example.com/library",
      repoUrl: "https://github.com/example/library",
      imageUrl: null,
      tags: ["مجتمع", "تصميم", "ويب"],
    },
  ],
};

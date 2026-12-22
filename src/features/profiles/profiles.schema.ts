import { z } from "zod";

export const RESERVED_USERNAMES = [
  "about",
  "account",
  "admin",
  "api",
  "app",
  "assets",
  "auth",
  "billing",
  "blog",
  "callback",
  "contact",
  "dashboard",
  "docs",
  "editor",
  "explore",
  "favicon.ico",
  "help",
  "home",
  "index",
  "legal",
  "login",
  "logout",
  "new",
  "next",
  "null",
  "onboarding",
  "portfolio",
  "portfolios",
  "preview",
  "pricing",
  "privacy",
  "profile",
  "project",
  "projects",
  "public",
  "robots.txt",
  "root",
  "settings",
  "signin",
  "signout",
  "signup",
  "sitemap.xml",
  "static",
  "status",
  "support",
  "template",
  "templates",
  "terms",
  "undefined",
  "user",
  "users",
  "www",
  "_next",
] as const;

const reservedUsernameSet = new Set<string>(RESERVED_USERNAMES);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Usernames must be at least 3 characters.")
  .max(100, "Usernames must be 100 characters or fewer.")
  .regex(
    /^[a-z0-9]([a-z0-9-]{1,98})[a-z0-9]$/,
    "Use 3–100 lowercase letters, numbers, or hyphens; start and end with a letter or number.",
  )
  .refine((username) => !reservedUsernameSet.has(username), {
    message: "This username is reserved.",
  });

const httpUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) {
        return true;
      }

      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Use a valid HTTP or HTTPS URL." },
  );

export const profileLinkKindSchema = z.enum([
  "github",
  "linkedin",
  "x",
  "website",
  "other",
]);

const profileLinkSchema = z.object({
  kind: profileLinkKindSchema.default("other"),
  label: z.string().trim().max(40).optional(),
  url: httpUrlSchema.default(""),
});

const availabilitySchema = z
  .object({
    open: z.boolean().default(false),
    text: z
      .string()
      .trim()
      .max(60, "Availability text must be 60 characters or fewer.")
      .default(""),
  })
  .default({ open: false, text: "" });

export const generalInfoDraftSchema = z.object({
  name: z
    .string()
    .trim()
    .max(60, "Name must be 60 characters or fewer.")
    .default(""),
  headline: z
    .string()
    .trim()
    .max(100, "Headline must be 100 characters or fewer.")
    .default(""),
  about: z
    .string()
    .trim()
    .max(1200, "About must be 1200 characters or fewer.")
    .default(""),
  location: z
    .string()
    .trim()
    .max(60, "Location must be 60 characters or fewer.")
    .default(""),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .refine(
      (email) => !email || z.email().safeParse(email).success,
      "Enter a valid contact email address.",
    )
    .default(""),
  links: z
    .array(profileLinkSchema)
    .max(6, "Add no more than 6 links.")
    .default([]),
  avatarPath: z.string().nullable().default(null),
  availability: availabilitySchema,
});

export const onboardingProfileSchema = z.object({
  username: usernameSchema,
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(60, "Name must be 60 characters or fewer."),
  headline: z
    .string()
    .trim()
    .min(1, "Enter a headline.")
    .max(100, "Headline must be 100 characters or fewer."),
});

export const saveGeneralInfoSchema = generalInfoDraftSchema;

export type Username = z.infer<typeof usernameSchema>;
export type GeneralInfo = z.infer<typeof generalInfoDraftSchema>;
export type OnboardingProfileInput = z.infer<typeof onboardingProfileSchema>;
export type ProfileLink = z.infer<typeof profileLinkSchema>;
export type MainProfile = {
  id: string;
  username: Username | null;
  general: GeneralInfo;
};

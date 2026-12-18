import Image from "next/image";
import {
  AtSign,
  CodeXml,
  ExternalLink,
  Globe,
  Link,
  Mail,
  MapPin,
  UserRound,
} from "lucide-react";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import { getInitials, getProjectPattern, mixHexColors } from "../helpers";
import { consoleAccentChoices } from "./console-options";
import styles from "./console-template.module.css";
import type {
  TemplateLink,
  TemplateLinkKind,
  TemplateOptionChoice,
  TemplateProps,
} from "../types";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-console-body",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-console-mono",
});

const copyrightYear = new Date().getFullYear();

const linkIcons: Record<TemplateLinkKind, LucideIcon> = {
  github: CodeXml,
  linkedin: UserRound,
  x: AtSign,
  website: Globe,
  other: Link,
};

function getLinkLabel(link: TemplateLink) {
  return (
    link.label?.trim() ||
    {
      github: "GitHub",
      linkedin: "LinkedIn",
      x: "X",
      website: "Website",
      other: "Website",
    }[link.kind]
  );
}

function getAccent(optionId: string | undefined): TemplateOptionChoice {
  const selected = consoleAccentChoices.find(
    (choice) => choice.id === optionId,
  );
  if (selected) {
    return selected;
  }

  const fallback = consoleAccentChoices.find(
    (choice) => choice.id === "mint",
  );
  if (!fallback) {
    throw new Error("Console template is missing its default accent.");
  }
  return fallback;
}

function ExternalLinkHint() {
  return <span className={styles.visuallyHidden}> (opens in a new tab)</span>;
}

function ProfileLink({ link }: { link: TemplateLink }) {
  const Icon = linkIcons[link.kind];

  return (
    <a
      className={styles.profileLink}
      href={link.url}
      rel="noopener noreferrer"
      target="_blank"
    >
      <Icon aria-hidden="true" className={styles.profileLinkIcon} />
      <span dir="auto">{getLinkLabel(link)}</span>
      <ExternalLinkHint />
    </a>
  );
}

function ProjectLink({
  href,
  Icon,
  label,
}: {
  href: string;
  Icon: LucideIcon;
  label: string;
}) {
  return (
    <a
      className={styles.projectLink}
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      <Icon aria-hidden="true" className={styles.projectLinkIcon} />
      {label}
      <ExternalLinkHint />
    </a>
  );
}

export function ConsoleTemplate({ data, options }: TemplateProps) {
  const { general, projects } = data;
  const links = general.links ?? [];
  const about = general.about?.trim() ?? "";
  const paragraphs = about ? about.split(/\r?\n\s*\r?\n/) : [];
  const contactEmail = general.contactEmail?.trim() ?? "";
  const accent = getAccent(options.accent);
  const rootStyle = {
    "--console-accent": accent.value,
    "--console-accent-soft": mixHexColors(
      accent.value,
      "#11151A",
      0.12,
    ),
  } as CSSProperties;

  return (
    <div
      className={`${styles.root} ${inter.variable} ${jetBrainsMono.variable}`}
      data-template="console"
      dir="auto"
      style={rootStyle}
    >
      <div className={styles.layout}>
        <header className={styles.identity}>
          <div className={styles.avatarFrame}>
            {general.avatarUrl ? (
              <Image
                alt=""
                className={styles.avatar}
                height={96}
                sizes="96px"
                src={general.avatarUrl}
                width={96}
              />
            ) : (
              <span aria-hidden="true" className={styles.avatarFallback}>
                {getInitials(general.name)}
              </span>
            )}
          </div>
          <h1 className={styles.name} dir="auto">
            {general.name || "Your name"}
          </h1>
          <p className={styles.headline} dir="auto">
            {general.headline || "Your headline"}
          </p>

          {(general.location || general.availability?.open) && (
            <div className={styles.meta}>
              {general.location ? (
                <p className={styles.location} dir="auto">
                  <MapPin aria-hidden="true" className={styles.metaIcon} />
                  {general.location}
                </p>
              ) : null}
              {general.availability?.open ? (
                <p className={styles.availability} dir="auto">
                  <span aria-hidden="true" className={styles.availabilityDot} />
                  {general.availability.text || "Open to work"}
                </p>
              ) : null}
            </div>
          )}

          {links.length > 0 ? (
            <nav aria-label="Profile links" className={styles.profileLinks}>
              <ul>
                {links.map((link) => (
                  <li key={`${link.kind}-${link.url}`}>
                    <ProfileLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          {contactEmail ? (
            <a className={styles.emailButton} href={`mailto:${contactEmail}`}>
              <Mail aria-hidden="true" className={styles.emailIcon} />
              Email me
            </a>
          ) : null}
        </header>

        <main className={styles.content}>
          {paragraphs.length > 0 ? (
            <section
              aria-labelledby="console-about-heading"
              className={styles.section}
            >
              <h2 className={styles.visuallyHidden} id="console-about-heading">
                About
              </h2>
              <p aria-hidden="true" className={styles.sectionMarker}>
                {"// about"}
              </p>
              <div className={styles.aboutText}>
                {paragraphs.map((paragraph, index) => (
                  <p dir="auto" key={`${index}-${paragraph.slice(0, 24)}`}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ) : null}

          {projects.length > 0 ? (
            <section
              aria-labelledby="console-projects-heading"
              className={`${styles.section} ${styles.projectsSection}`}
            >
              <h2
                className={styles.visuallyHidden}
                id="console-projects-heading"
              >
                Projects
              </h2>
              <p aria-hidden="true" className={styles.sectionMarker}>
                {"// projects"}
              </p>
              <div className={styles.projectGrid}>
                {projects.map((project) => (
                  <article className={styles.projectCard} key={project.id}>
                    {project.imageUrl ? (
                      <div className={styles.projectImageFrame}>
                        <Image
                          alt={`${project.title} project image`}
                          className={styles.projectImage}
                          fill
                          sizes="(max-width: 699px) calc(100vw - 40px), (max-width: 1023px) calc(50vw - 32px), 360px"
                          src={project.imageUrl}
                        />
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className={styles.projectImageFallback}
                        style={{
                          backgroundImage: getProjectPattern(
                            project.title,
                            accent.value,
                          ),
                        }}
                      />
                    )}
                    <div className={styles.projectBody}>
                      <h3 className={styles.projectTitle} dir="auto">
                        {project.liveUrl ? (
                          <a
                            className={styles.projectTitleLink}
                            href={project.liveUrl}
                            rel="noopener noreferrer"
                            target="_blank"
                          >
                            {project.title}
                            <ExternalLink
                              aria-hidden="true"
                              className={styles.titleLinkIcon}
                            />
                            <ExternalLinkHint />
                          </a>
                        ) : (
                          project.title
                        )}
                      </h3>
                      {project.description ? (
                        <p
                          className={styles.projectDescription}
                          dir="auto"
                        >
                          {project.description}
                        </p>
                      ) : null}
                      {project.tags.length > 0 ? (
                        <ul aria-label="Technologies" className={styles.tags}>
                          {project.tags.map((tag) => (
                            <li dir="auto" key={tag}>
                              {tag}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {project.liveUrl || project.repoUrl ? (
                        <footer className={styles.projectFooter}>
                          {project.liveUrl ? (
                            <ProjectLink
                              href={project.liveUrl}
                              Icon={ExternalLink}
                              label="Live site"
                            />
                          ) : null}
                          {project.repoUrl ? (
                            <ProjectLink
                              href={project.repoUrl}
                              Icon={CodeXml}
                              label="Source code"
                            />
                          ) : null}
                        </footer>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <footer className={styles.footer}>
            <p dir="auto">
              © {copyrightYear} {general.name || "Your name"}
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}

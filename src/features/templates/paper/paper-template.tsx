import Image from "next/image";
import { Inter, Newsreader } from "next/font/google";
import type { CSSProperties } from "react";
import {
  getInitials,
  getProjectPattern,
  mixHexColors,
} from "../helpers";
import { paperAccentChoices } from "./paper-options";
import styles from "./paper-template.module.css";
import type {
  TemplateLink,
  TemplateLinkKind,
  TemplateOptionChoice,
  TemplateProps,
} from "../types";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-paper-display",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-paper-body",
});

const copyrightYear = new Date().getFullYear();

const linkKindLabels: Record<TemplateLinkKind, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  x: "X",
  website: "Website",
  other: "Website",
};

function getLinkLabel(link: TemplateLink) {
  return link.label?.trim() || linkKindLabels[link.kind];
}

function ExternalLinkHint() {
  return <span className={styles.visuallyHidden}> (opens in a new tab)</span>;
}

function getAccent(optionId: string | undefined): TemplateOptionChoice {
  const selected = paperAccentChoices.find(
    (choice) => choice.id === optionId,
  );
  if (selected) {
    return selected;
  }

  const fallback = paperAccentChoices.find(
    (choice) => choice.id === "vermilion",
  );
  if (!fallback) {
    throw new Error("Paper template is missing its default accent.");
  }

  return fallback;
}

export function PaperTemplate({ data, options }: TemplateProps) {
  const { general, projects } = data;
  const links = general.links ?? [];
  const about = general.about?.trim() ?? "";
  const paragraphs = about ? about.split(/\r?\n\s*\r?\n/) : [];
  const contactEmail = general.contactEmail?.trim() ?? "";
  const accent = getAccent(options.accent);
  const rootStyle = {
    "--paper-accent": accent.value,
    "--paper-accent-soft": mixHexColors(
      accent.value,
      "#FFFFFF",
      0.03,
    ),
  } as CSSProperties;

  return (
    <div
      className={`${styles.root} ${newsreader.variable} ${inter.variable}`}
      data-template="paper"
      dir="auto"
      style={rootStyle}
    >
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.identity}>
            {general.avatarUrl ? (
              <Image
                alt=""
                className={styles.avatar}
                height={72}
                sizes="72px"
                src={general.avatarUrl}
                width={72}
              />
            ) : (
              <span aria-hidden="true" className={styles.avatarFallback}>
                {getInitials(general.name)}
              </span>
            )}
            <div className={styles.identityText}>
              <h1 className={styles.name} dir="auto">
                {general.name || "Your name"}
              </h1>
              <p className={styles.headline} dir="auto">
                {general.headline || "Your headline"}
              </p>
            </div>
          </div>

          {(general.location || general.availability?.open) && (
            <div className={styles.meta}>
              {general.location ? (
                <p className={styles.location} dir="auto">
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
            <nav aria-label="Profile links" className={styles.linkNav}>
              <ul className={styles.inlineLinks}>
                {links.map((link) => (
                  <li key={`${link.kind}-${link.url}`}>
                    <a
                      className={styles.link}
                      href={link.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <span dir="auto">{getLinkLabel(link)}</span>
                      <ExternalLinkHint />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </header>

        <main className={styles.main}>
          {paragraphs.length > 0 ? (
            <section
              aria-labelledby="paper-about-heading"
              className={styles.about}
            >
              <h2 className={styles.sectionTitle} id="paper-about-heading">
                About
              </h2>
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
              aria-labelledby="paper-projects-heading"
              className={styles.projects}
            >
              <h2 className={styles.sectionTitle} id="paper-projects-heading">
                Projects
              </h2>
              <ol className={styles.projectList}>
                {projects.map((project, index) => (
                  <li className={styles.projectItem} key={project.id}>
                    <article className={styles.project}>
                      <p className={styles.projectIndex}>
                        {String(index + 1).padStart(2, "0")}
                      </p>
                      <div className={styles.projectContent}>
                        <h3 className={styles.projectTitle} dir="auto">
                          {project.liveUrl ? (
                            <a
                              className={styles.link}
                              href={project.liveUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              {project.title}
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
                          <p className={styles.projectTags} dir="auto">
                            {project.tags.join(", ")}
                          </p>
                        ) : null}
                        {project.liveUrl || project.repoUrl ? (
                          <div className={styles.projectLinks}>
                            {project.liveUrl ? (
                              <a
                                className={styles.link}
                                href={project.liveUrl}
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                Live ↗
                                <ExternalLinkHint />
                              </a>
                            ) : null}
                            {project.liveUrl && project.repoUrl ? (
                              <span aria-hidden="true"> · </span>
                            ) : null}
                            {project.repoUrl ? (
                              <a
                                className={styles.link}
                                href={project.repoUrl}
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                Source ↗
                                <ExternalLinkHint />
                              </a>
                            ) : null}
                          </div>
                        ) : null}
                        {project.imageUrl ? (
                          <Image
                            alt={`${project.title} project image`}
                            className={styles.projectImage}
                            height={720}
                            sizes="(max-width: 640px) calc(100vw - 48px), 584px"
                            src={project.imageUrl}
                            width={1280}
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className={styles.projectPattern}
                            style={{
                              backgroundImage: getProjectPattern(
                                project.title,
                                accent.value,
                              ),
                            }}
                          />
                        )}
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </main>

        <footer className={styles.footer}>
          {contactEmail || links.length > 0 ? (
            <section
              aria-labelledby="paper-contact-heading"
              className={styles.contact}
            >
              <h2 className={styles.sectionTitle} id="paper-contact-heading">
                Get in touch
              </h2>
              {contactEmail ? (
                <a
                  className={`${styles.link} ${styles.email}`}
                  dir="auto"
                  href={`mailto:${contactEmail}`}
                >
                  {contactEmail}
                </a>
              ) : null}
              {links.length > 0 ? (
                <nav aria-label="Social links" className={styles.footerLinks}>
                  <ul className={styles.inlineLinks}>
                    {links.map((link) => (
                      <li key={`footer-${link.kind}-${link.url}`}>
                        <a
                          className={styles.link}
                          href={link.url}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          <span dir="auto">{getLinkLabel(link)}</span>
                          <ExternalLinkHint />
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
            </section>
          ) : null}
          <p className={styles.copyright} dir="auto">
            © {copyrightYear} {general.name || "Your name"}
          </p>
        </footer>
      </div>
    </div>
  );
}

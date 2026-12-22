import type { Metadata } from "next";
import Link from "next/link";
import { TemplateCard } from "@/features/templates/components/template-card";
import { templates } from "@/features/templates/registry";

export const metadata: Metadata = {
  title: "Portfolios — Your portfolio, live in five minutes",
  description:
    "Fill in your details once, choose a ready-made portfolio template, and publish a link you can share.",
};

const steps = [
  {
    number: "01",
    title: "Add your details",
    description: "Write your introduction and keep your projects in one place.",
  },
  {
    number: "02",
    title: "Choose a template",
    description: "See your real content in Paper and Console as you edit.",
  },
  {
    number: "03",
    title: "Publish your link",
    description: "Share a polished page at your own portfolios address.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex min-h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
        >
          <Link
            className="text-base font-semibold tracking-tight text-ink"
            href="/"
          >
            Portfolios
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              className="inline-flex min-h-10 items-center px-3 text-sm font-medium text-ink-muted hover:text-ink"
              href="/login"
            >
              Log in
            </Link>
            <Link
              className="inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent/90"
              href="/signup"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:py-28">
          <p className="text-sm font-medium text-accent">
            A clear path from your work to your next opportunity
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Your portfolio, live in five minutes.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-ink-muted sm:text-lg sm:leading-8">
            Fill in your details once. Pick a template. Publish a link you can
            share.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-accent/90"
              href="/signup"
            >
              Create your portfolio
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-canvas"
              href="#templates"
            >
              See an example
            </Link>
          </div>
        </section>

        <section
          aria-labelledby="templates-heading"
          className="border-y border-line bg-surface py-14 sm:py-20"
          id="templates"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto mb-9 max-w-2xl text-center sm:mb-12">
              <p className="text-sm font-medium text-accent">
                Two ready-made templates
              </p>
              <h2
                className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
                id="templates-heading"
              >
                A good first impression, already designed.
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink-muted sm:text-base">
                Choose the look that fits your work. Both previews use real
                portfolio content.
              </p>
            </div>
            <div className="grid gap-5 md:grid-cols-2 md:gap-6">
              {templates.map((template) => (
                <TemplateCard key={template.id} template={template} />
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="steps-heading"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
        >
          <div className="max-w-xl">
            <p className="text-sm font-medium text-accent">
              Simple from start to share
            </p>
            <h2
              className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
              id="steps-heading"
            >
              Your work, without the setup work.
            </h2>
          </div>
          <ol className="mt-8 grid gap-4 md:grid-cols-3 md:gap-5">
            {steps.map((step) => (
              <li
                className="rounded-xl border border-line bg-surface p-5 sm:p-6"
                key={step.number}
              >
                <p className="font-mono text-sm text-accent">{step.number}</p>
                <h3 className="mt-4 text-lg font-semibold tracking-tight text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-line bg-surface px-4 py-14 text-center sm:px-6 sm:py-20">
          <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Give your work a place to land.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">
            Start with your details. Your first portfolio is only a few steps
            away.
          </p>
          <Link
            className="mt-7 inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-accent/90"
            href="/signup"
          >
            Create your portfolio
          </Link>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>© Portfolios</span>
        <a
          className="min-h-10 inline-flex items-center underline-offset-4 hover:text-ink hover:underline"
          href="https://github.com/IssamMekni/portfolios-lite"
          rel="noopener noreferrer"
          target="_blank"
        >
          GitHub <span className="sr-only">(opens in a new tab)</span>
        </a>
      </footer>
    </div>
  );
}

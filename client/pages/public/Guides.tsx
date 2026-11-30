/**
 * /guides and /guides/:slug: evergreen how-to content (client/content/guides/*.{en,es}.md) for search.
 * Same public chrome as the legal pages. Prerendered to static HTML at build (scripts/prerender.ts).
 */
import { Link, Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Markdown from "react-markdown";
import { ArrowRight, BookOpen } from "lucide-react";
import { Brand } from "@/components/kit";
import LanguageToggle from "@/components/LanguageToggle";
import PublicFooter from "@/components/PublicFooter";
import { GUIDES, type GuideSlug } from "@/seo/pages";

const raw = import.meta.glob("../../content/guides/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const guideMarkdown = (slug: GuideSlug, lang: "en" | "es") => raw[`../../content/guides/${slug}.${lang}.md`] ?? "";
/** First "# Heading" and first paragraph of a guide (cards on the index). */
export function guideSummary(md: string) {
  const title = md.match(/^#\s+(.+)$/m)?.[1] ?? "";
  const lead = md.split(/\n\s*\n/).find((b) => b.trim() && !b.trim().startsWith("#"))?.trim() ?? "";
  return { title, lead };
}

function Chrome({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="qs-landing">
      <header className="qs-landing-nav">
        <Link to="/" aria-label="QuickSanta">
          <Brand />
        </Link>
        <nav>
          <Link to="/guides" className="qs-nav-anchor">
            {t("guides.nav")}
          </Link>
          <LanguageToggle />
          <Link to="/start" className="qs-btn qs-btn-primary">
            {t("landing.cta")}
          </Link>
        </nav>
      </header>
      {children}
      <PublicFooter />
    </div>
  );
}

const mdLinks = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) =>
    href?.startsWith("/") ? (
      <Link to={href} className={href.startsWith("/start") ? "qs-btn qs-btn-primary qs-guide-cta" : undefined}>
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
};

export function GuidesIndex() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("es") ? "es" : "en";
  return (
    <Chrome>
      <section className="qs-guides">
        <p className="qs-kicker">
          <BookOpen size={13} /> {t("guides.kicker")}
        </p>
        <h1>{t("guides.title")}</h1>
        <p className="qs-page-sub">{t("guides.sub")}</p>
        <ul className="qs-guide-list">
          {GUIDES.map((slug) => {
            const { title, lead } = guideSummary(guideMarkdown(slug, lang));
            return (
              <li key={slug}>
                <Link to={`/guides/${slug}`}>
                  <h2>{title}</h2>
                  <p>{lead}</p>
                  <span className="qs-guide-more">
                    {t("guides.read")} <ArrowRight size={14} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </Chrome>
  );
}

export function GuidePage({ slug: fixed }: { slug?: GuideSlug }) {
  const params = useParams();
  const { t, i18n } = useTranslation();
  const slug = (fixed ?? params.slug) as GuideSlug;
  if (!GUIDES.includes(slug)) return <Navigate to="/guides" replace />;
  const lang = i18n.language?.startsWith("es") ? "es" : "en";
  const others = GUIDES.filter((g) => g !== slug);
  return (
    <Chrome>
      <article className="qs-legal qs-guide">
        <nav className="qs-breadcrumb" aria-label={t("guides.breadcrumb")}>
          <Link to="/">QuickSanta</Link> / <Link to="/guides">{t("guides.nav")}</Link>
        </nav>
        <Markdown components={mdLinks}>{guideMarkdown(slug, lang)}</Markdown>
        <aside className="qs-guide-more-list">
          <h2>{t("guides.more")}</h2>
          <ul>
            {others.map((g) => (
              <li key={g}>
                <Link to={`/guides/${g}`}>{guideSummary(guideMarkdown(g, lang)).title}</Link>
              </li>
            ))}
          </ul>
        </aside>
      </article>
    </Chrome>
  );
}

export default GuidePage;

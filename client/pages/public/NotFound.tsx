/** Unknown URL: a real "not found" page (prerendered as dist/404.html, served with HTTP 404 by Vercel). */
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Compass } from "lucide-react";
import { Brand } from "@/components/kit";
import PublicFooter from "@/components/PublicFooter";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="qs-landing">
      <header className="qs-landing-nav">
        <Link to="/" aria-label="QuickSanta">
          <Brand />
        </Link>
      </header>
      <section className="qs-notfound">
        <span aria-hidden>
          <Compass size={34} />
        </span>
        <h1>{t("notFound.title")}</h1>
        <p>{t("notFound.body")}</p>
        <div className="qs-row center">
          <Link to="/" className="qs-btn qs-btn-primary">
            {t("notFound.home")}
          </Link>
          <Link to="/guides" className="qs-btn qs-btn-ghost">
            {t("guides.nav")}
          </Link>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}

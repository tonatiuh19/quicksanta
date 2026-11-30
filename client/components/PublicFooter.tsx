/** Footer for public pages (home, guides, legal, 404). Kept tiny: the home page bundles it eagerly. */
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Brand } from "@/components/kit";

export default function PublicFooter() {
  const { t } = useTranslation();
  return (
    <footer className="qs-landing-foot">
      <Brand compact /> <span>© {new Date().getFullYear()} QuickSanta · Disrupting Labs</span>
      <Link to="/guides">{t("guides.nav")}</Link>
      <Link to="/privacy">{t("legal.privacy")}</Link>
      <Link to="/terms">{t("legal.terms")}</Link>
    </footer>
  );
}

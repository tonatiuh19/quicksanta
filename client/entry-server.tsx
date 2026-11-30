/**
 * Build-time renderer for PUBLIC pages (scripts/prerender.ts). Renders English HTML for search engines and
 * link previews; the browser bundle then takes over (createRoot replaces it with the live app).
 * Only public, data-free pages are rendered here — never the app/admin portals.
 */
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { Route, Routes } from "react-router-dom";
import { Provider } from "react-redux";
import { I18nextProvider, initReactI18next } from "react-i18next";
import i18next from "i18next";
import en from "./locales/en/translation.json";
import es from "./locales/es/translation.json";
import { makeStore } from "./store";
import Landing from "./pages/public/Landing";
import Legal from "./pages/public/Legal";
import NotFound from "./pages/public/NotFound";
import { GuidePage, GuidesIndex } from "./pages/public/Guides";
export { SEO_PAGES, headTags, seoFor, SITE_URL } from "./seo/pages";

const i18n = i18next.createInstance();
void i18n.use(initReactI18next).init({ resources: { en: { translation: en }, es: { translation: es } }, lng: "en", fallbackLng: "en", interpolation: { escapeValue: false }, initAsync: false });

export function render(url: string): string {
  const store = makeStore();
  return renderToString(
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <StaticRouter location={url}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/privacy" element={<Legal doc="privacy" />} />
            <Route path="/terms" element={<Legal doc="terms" />} />
            <Route path="/guides" element={<GuidesIndex />} />
            <Route path="/guides/:slug" element={<GuidePage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </StaticRouter>
      </I18nextProvider>
    </Provider>,
  );
}

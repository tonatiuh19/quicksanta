/**
 * Desktop-only right panel for /login (pattern from optimum-credit's AuthBrandPanel).
 * Background: a looping muted video from our CDN (VITE_AUTH_VIDEO_URL), loaded only on desktop and never under
 * prefers-reduced-motion. Until the file exists — or if it fails — an animated festive scene (CSS only) shows instead,
 * so the panel is never blank. Content is true product facts only (no invented stats or testimonials).
 */
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Gift, Languages, Link2, Shuffle, Sparkles } from "lucide-react";

export const AUTH_VIDEO_URL = String(import.meta.env.VITE_AUTH_VIDEO_URL || "https://disruptinglabs.com/data/quicksanta/assets/videos/login.mp4");

function useDesktopMotion() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setOk(wide.matches && !calm.matches);
    update();
    wide.addEventListener?.("change", update);
    calm.addEventListener?.("change", update);
    return () => {
      wide.removeEventListener?.("change", update);
      calm.removeEventListener?.("change", update);
    };
  }, []);
  return ok;
}

function Stagger({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <div className={`qs-ab-in ${className}`} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

export default function AuthBrandPanel() {
  const { t } = useTranslation();
  const motion = useDesktopMotion();
  const [videoState, setVideoState] = useState<"loading" | "playing" | "failed">("loading");
  const showVideo = motion && videoState !== "failed";
  const features = [
    { icon: Shuffle, k: "fair" },
    { icon: Link2, k: "invite" },
    { icon: Languages, k: "languages" },
  ];

  return (
    <aside className="qs-ab" aria-label={t("authPanel.aria")}>
      {/* Fallback scene (always rendered underneath; the video covers it once it plays). */}
      <div className="qs-ab-scene" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className="qs-ab-flake" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.9) % 8}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />
        ))}
        {[0, 1, 2].map((i) => (
          <span key={`g${i}`} className={`qs-ab-gift g${i}`}>
            <Gift size={i === 1 ? 54 : 38} strokeWidth={1.3} />
          </span>
        ))}
      </div>
      {showVideo ? (
        <video
          className={`qs-ab-video${videoState === "playing" ? " is-on" : ""}`}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
          onPlaying={() => setVideoState("playing")}
          onError={() => setVideoState("failed")}
        >
          <source src={AUTH_VIDEO_URL} type="video/mp4" onError={() => setVideoState("failed")} />
        </video>
      ) : null}
      <div className="qs-ab-shade" aria-hidden />
      <div className="qs-ab-glow a" aria-hidden />
      <div className="qs-ab-glow b" aria-hidden />

      <div className="qs-ab-content">
        <Stagger delay={0.05} className="qs-ab-badge-row">
          <span className="qs-ab-badge">
            <Sparkles size={12} /> {t("authPanel.badge")}
          </span>
        </Stagger>

        <div className="qs-ab-middle">
          <Stagger delay={0.12}>
            <h2>
              {t("landing.title1")}
              <br />
              <span>{t("landing.title2")}</span>
            </h2>
            <p>{t("authPanel.lead")}</p>
          </Stagger>
          <ul className="qs-ab-features">
            {features.map(({ icon: Icon, k }, i) => (
              <Stagger key={k} delay={0.22 + i * 0.08}>
                <li>
                  <span className="qs-ab-ficon">
                    <Icon size={15} />
                  </span>
                  {t(`authPanel.features.${k}`)}
                  <CheckCircle2 size={15} className="qs-ab-check" />
                </li>
              </Stagger>
            ))}
          </ul>
        </div>

        <Stagger delay={0.5}>
          <div className="qs-ab-facts">
            {(["free", "setup", "langs"] as const).map((k) => (
              <div key={k}>
                <strong>{t(`authPanel.facts.${k}.value`)}</strong>
                <span>{t(`authPanel.facts.${k}.label`)}</span>
              </div>
            ))}
          </div>
        </Stagger>
      </div>
    </aside>
  );
}

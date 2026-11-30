/**
 * Last line of defense: never a blank page. A chunk that's missing after a deploy (and the one-time reload
 * didn't help) shows "QuickSanta was updated — reload"; anything else shows a generic error with Reload / Home.
 */
import { Component, type ReactNode } from "react";
import i18n from "@/i18n";
import { isChunkLoadError } from "@/lib/chunkReload";

type State = { error: unknown };

export default class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown) {
    console.error("[app] crashed", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const t = i18n.t.bind(i18n);
    const updated = isChunkLoadError(this.state.error);
    return (
      <div className="qs-crash" role="alert">
        <div className="qs-crash-card">
          <span className="qs-crash-icon" aria-hidden>
            {updated ? "✨" : "🎁"}
          </span>
          <h1>{t(updated ? "crash.updatedTitle" : "crash.title")}</h1>
          <p>{t(updated ? "crash.updatedBody" : "crash.body")}</p>
          <div className="qs-crash-actions">
            <button type="button" className="qs-btn qs-btn-primary" onClick={() => window.location.reload()}>
              {t("crash.reload")}
            </button>
            <a className="qs-btn qs-btn-ghost" href="/">
              {t("crash.home")}
            </a>
          </div>
        </div>
      </div>
    );
  }
}

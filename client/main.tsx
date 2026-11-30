import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import "./i18n";
import "./global.css";
import App from "./App";
import AppErrorBoundary from "./components/AppErrorBoundary";
import { installChunkReloadHandler } from "./lib/chunkReload";
import { store } from "./store";

installChunkReloadHandler();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <Provider store={store}>
        <App />
      </Provider>
    </AppErrorBoundary>
  </StrictMode>,
);

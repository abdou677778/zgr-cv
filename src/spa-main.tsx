import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { startObservability } from "./lib/observability";
import { registerPwa } from "./lib/pwa-client";
import "./styles.css";
import { AppStartupBoundary } from "./components/app-startup-boundary";

const queryClient = new QueryClient();
// Select the entry before importing the CV editor. Tech APK must never download
// or evaluate CV/PDF/editor modules just to open its sales register.
const Application = lazy(() =>
  new URLSearchParams(window.location.search).get("workspace") === "tech-orders"
    ? import("./tech-main")
    : import("./routes/index"),
);

// `release` is only a cache-busting diagnostic parameter. Removing it keeps the
// address bar on the permanent team URL after an old shared link is opened.
const shareUrl = new URL(window.location.href);
if (shareUrl.searchParams.has("release")) {
  shareUrl.searchParams.delete("release");
  window.history.replaceState(window.history.state, "", shareUrl);
}

void registerPwa();
startObservability();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AppStartupBoundary>
        <Suspense
          fallback={
            <main className="p-6" role="status">
              Ouverture de votre espace…
            </main>
          }
        >
          <Application />
        </Suspense>
      </AppStartupBoundary>
    </QueryClientProvider>
  </React.StrictMode>,
);

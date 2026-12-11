import { trpc } from "@/lib/trpc";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient();

// After a new deployment, a tab that was already open still points at files that no longer exist.
// Reload once to pick up the new version instead of showing an error.
window.addEventListener("vite:preloadError", event => {
  event.preventDefault();
  if (sessionStorage.getItem("chunk-reload") !== String(Math.floor(Date.now() / 60000))) {
    sessionStorage.setItem("chunk-reload", String(Math.floor(Date.now() / 60000)));
    window.location.reload();
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch: (input, init) => globalThis.fetch(input, { ...(init ?? {}), credentials: "include" }),
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);

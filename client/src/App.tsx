import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Annuler from "./pages/Annuler";
import { Confidentialite, MentionsLegales } from "./pages/Legal";
import Approche from "./pages/Approche";
import Condition from "./pages/Condition";
import Cabinet from "./pages/Cabinet";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Pro from "./pages/Pro";

// NOTE: About pages
// - When the app has many pages, lazy-load them instead of importing each one above:
//   `const Foo = lazy(() => import("./pages/Foo"))`, and wrap `<Switch>` in `<Suspense>`
// - A page imported above is fetched on every load, and Preview requests each source file
//   separately, so the number of requests grows with the number of pages

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/approche"} component={Approche} />
      <Route path={"/cabinet"} component={Cabinet} />
      <Route path={"/troubles/:slug"}>{params => <Condition slug={params.slug} />}</Route>
      <Route path={"/contact"} component={Contact} />
      <Route path={"/mentions-legales"} component={MentionsLegales} />
      <Route path={"/confidentialite"} component={Confidentialite} />
      <Route path={"/annuler"} component={Annuler} />
      <Route path={"/auth"} component={Pro} />
      <Route path={"/dashboard"} component={Pro} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

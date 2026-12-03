import { lazy, Suspense, useLayoutEffect, useRef } from "react";
import Brand from "@/components/Brand";
import SiteNav from "@/components/SiteNav";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { Link, useLocation } from "@/lib/navigation";
import HomePage from "@/pages/HomePage";

const ExplorePage = lazy(() => import("@/pages/ExplorePage"));
const PlacePage = lazy(() => import("@/pages/PlacePage"));
const AccountPage = lazy(() => import("@/pages/AccountPage"));
const AuthPage = lazy(() => import("@/pages/AuthPage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));

export default function App() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, "") || "/";
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(path);
  const placeMatch = path.match(/^\/places\/([^/]+)$/);
  let title = "Page not found | GetLost";
  let page = (
    <section className="shell content-page">
      <h1>Page not found</h1>
      <Link className="button button-primary" href="/explore">Explore places</Link>
    </section>
  );

  switch (path) {
    case "/":
      title = "GetLost | Find your wild";
      page = <HomePage />;
      break;
    case "/explore":
      title = "Explore | GetLost";
      page = <ExplorePage />;
      break;
    case "/account":
      title = "Saved places | GetLost";
      page = <AccountPage />;
      break;
    case "/login":
    case "/register":
      title = path === "/login" ? "Log in | GetLost" : "Create account | GetLost";
      page = <AuthPage key={path} registering={path === "/register"} />;
      break;
    case "/about":
      title = "About | GetLost";
      page = <AboutPage />;
      break;
    default:
      if (placeMatch) {
        title = "Place details | GetLost";
        page = <PlacePage key={path} slug={placeMatch[1]} />;
      }
  }

  useLayoutEffect(() => {
    document.title = title;
    if (previousPath.current !== path) {
      previousPath.current = path;
      main.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [path, title]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteNav path={path} />
      <main id="main-content" tabIndex={-1} ref={main}>
        <Suspense fallback={<p className="shell content-page" role="status">Loading…</p>}>{page}</Suspense>
      </main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <Brand />
          <a href="https://www.openstreetmap.org/copyright">Trail data © OpenStreetMap contributors</a>
        </div>
      </footer>
      <ServiceWorkerRegister />
    </>
  );
}

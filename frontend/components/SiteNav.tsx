import { Link } from "@/lib/navigation";
import Brand from "./Brand";
import Icon from "./Icon";

export default function SiteNav({ path }: { path: string }) {
  return (
    <header className="site-header">
      <nav className="shell site-nav" aria-label="Main navigation">
        <Brand />
        <div className="site-nav-links">
          <Link href="/explore" aria-current={path === "/explore" ? "page" : undefined}>Explore</Link>
          <Link href="/about" aria-current={path === "/about" ? "page" : undefined}>About</Link>
        </div>
        <Link href="/account" className="button button-outline site-saved" aria-current={path === "/account" ? "page" : undefined}>
          <Icon name="bookmark" /> <span>Saved<span className="site-saved-extra"> places</span></span>
        </Link>
      </nav>
    </header>
  );
}

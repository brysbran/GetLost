import { Link } from "@/lib/navigation";
import Icon from "./Icon";

export default function Brand() {
  return (
    <Link href="/" className="brand" aria-label="GetLost home">
      <span className="brand-mark"><Icon name="compass" /></span>
      <span>getlost<span className="brand-period">.</span></span>
    </Link>
  );
}

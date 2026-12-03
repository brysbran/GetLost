import Icon from "@/components/Icon";
import { Link } from "@/lib/navigation";

export default function AboutPage() {
  return (
    <section className="shell content-page about-page">
      <h1>About GetLost</h1>
      <p>Find a new hiking trail, a climbing crag or gym, or a mountain bike route. Explore the map and save places for your next outing.</p>
      <div className="panel about-data">
        <h2>Where the data comes from</h2>
        <p>Place data comes from <a href="https://www.openstreetmap.org/" className="text-link">OpenStreetMap</a> via the Overpass API. OpenStreetMap contributors make this data available under the <a href="https://www.openstreetmap.org/copyright" className="text-link">Open Database License</a>.</p>
      </div>
      <Link className="button button-primary" href="/explore">Explore places <Icon name="arrow" /></Link>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16">
      <h1 className="mb-6 text-3xl font-bold">About GetLost</h1>
      <div className="space-y-4 leading-relaxed text-zinc-700 dark:text-zinc-300">
        <p>
          GetLost helps you discover hiking trails, climbing crags and
          gyms, and mountain biking routes near you — or anywhere you plan to
          go.
        </p>
        <p>
          During our MVP phase, place data is sourced from{" "}
          <a
            href="https://www.openstreetmap.org"
            className="text-emerald-700 underline dark:text-emerald-400"
          >
            OpenStreetMap
          </a>{" "}
          via the Overpass API, and from the{" "}
          <a
            href="https://openbeta.io"
            className="text-emerald-700 underline dark:text-emerald-400"
          >
            OpenBeta
          </a>{" "}
          climbing database where available.
        </p>
        <p className="text-sm text-zinc-500">
          Map data © OpenStreetMap contributors, licensed under the Open
          Database License (ODbL). Climbing data © OpenBeta contributors under
          CC BY.
        </p>
        <p className="text-sm text-zinc-500">
          Want to improve a place? Community submissions and corrections are
          planned — stay tuned.
        </p>
      </div>
    </div>
  );
}
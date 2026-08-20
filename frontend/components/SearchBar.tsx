"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SearchBar({
  initial,
  onSearch,
}: {
  initial?: string;
  onSearch?: (q: string) => void;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initial ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (onSearch) {
      onSearch(q);
    } else {
      router.push(`/explore?q=${encodeURIComponent(q)}`);
    }
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-xl gap-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search trails, crags, bike routes…"
        className="flex-1 rounded-full border border-zinc-300 bg-white px-5 py-3 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
      <button
        type="submit"
        className="rounded-full bg-zinc-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        Search
      </button>
    </form>
  );
}
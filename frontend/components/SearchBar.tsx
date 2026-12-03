import { useState, type FormEvent } from "react";
import { navigate } from "@/lib/navigation";
import Icon from "./Icon";

export default function SearchBar({ initial = "", onSearch }: {
  initial?: string;
  onSearch?: (q: string) => void;
}) {
  const [q, setQ] = useState(initial);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const search = q.trim();
    if (onSearch) onSearch(search);
    else navigate(search ? `/explore?${new URLSearchParams({ q: search })}` : "/explore");
  }

  return (
    <form onSubmit={submit} role="search" className="search-bar">
      <Icon name="search" className="search-icon" />
      <input
        type="search"
        aria-label="Search trails and outdoor places"
        value={q}
        maxLength={120}
        onChange={(event) => setQ(event.target.value)}
        placeholder="Search trails, crags, and rides"
      />
      <button type="submit" className="button button-lime">
        Search <Icon name="arrow" />
      </button>
    </form>
  );
}

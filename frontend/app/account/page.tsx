"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listFavorites, logout, me, removeFavorite } from "@/lib/api";

export default function AccountPage() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery({ queryKey: ["me"], queryFn: me });
  const { data: favorites } = useQuery({
    queryKey: ["favorites"],
    queryFn: listFavorites,
    enabled: !!user,
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => removeFavorite(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  if (isLoading) {
    return <div className="px-4 py-20 text-center">Loading…</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-24 text-center">
        <h1 className="mb-3 text-2xl font-bold">Your account</h1>
        <p className="mb-6 text-zinc-500">
          Log in to save trails and manage your favorites.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium hover:border-zinc-500 dark:border-zinc-700"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  const saved = favorites?.filter((f) => f.list_name === "favorites") ?? [];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{user.display_name}</h1>
          <p className="text-zinc-500">
            {user.email ?? "OAuth account"} · {user.tier} tier
          </p>
        </div>
        <button
          type="button"
          onClick={() => logoutMutation.mutate()}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm hover:border-zinc-500 dark:border-zinc-700"
        >
          Log out
        </button>
      </div>

      <h2 className="mb-3 mt-10 text-xl font-semibold">
        Saved places ({saved.length})
      </h2>
      {saved.length === 0 ? (
        <p className="text-zinc-500">
          Nothing saved yet.{" "}
          <Link href="/explore" className="text-emerald-700 underline dark:text-emerald-400">
            Explore places
          </Link>{" "}
          and tap Save.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {saved.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <Link
                href={`/places/${f.slug}`}
                className="text-sm font-medium hover:underline"
              >
                Place #{f.place_id}
              </Link>
              <button
                type="button"
                onClick={() => removeMutation.mutate(f.id)}
                className="text-sm text-zinc-500 hover:text-red-600"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
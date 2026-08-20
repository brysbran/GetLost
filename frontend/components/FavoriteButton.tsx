"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addFavorite, listFavorites, me, removeFavorite } from "@/lib/api";

export default function FavoriteButton({ placeId }: { placeId: number }) {
  const queryClient = useQueryClient();
  const { data: user } = useQuery({ queryKey: ["me"], queryFn: me });
  const { data: favorites } = useQuery({
    queryKey: ["favorites"],
    queryFn: listFavorites,
    enabled: !!user,
  });
  const existing = favorites?.find(
    (f) => f.place_id === placeId && f.list_name === "favorites",
  );

  const add = useMutation({
    mutationFn: () => addFavorite(placeId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });
  const remove = useMutation({
    mutationFn: () => removeFavorite(existing!.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  if (!user) {
    return null;
  }

  return (
    <button
      type="button"
      disabled={add.isPending || remove.isPending}
      onClick={() => (existing ? remove.mutate() : add.mutate())}
      className={`rounded-full px-4 py-2 text-sm font-medium transition ${
        existing
          ? "bg-emerald-600 text-white hover:bg-emerald-500"
          : "border border-zinc-300 hover:border-emerald-600 hover:text-emerald-700 dark:border-zinc-700 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
      }`}
    >
      {existing ? "Saved" : "Save"}
    </button>
  );
}
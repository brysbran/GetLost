import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addFavorite, listFavorites, me, removeFavorite } from "@/lib/api";
import { Link, useLocation } from "@/lib/navigation";
import Icon from "./Icon";

export default function FavoriteButton({ placeId }: { placeId: number }) {
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const session = useQuery({ queryKey: ["me"], queryFn: me });
  const user = session.data;
  const favoritesKey = ["favorites", user?.id];
  const favorites = useQuery({ queryKey: favoritesKey, queryFn: listFavorites, enabled: !!user });
  const existing = favorites.data?.find((entry) => entry.place_id === placeId && entry.list_name === "favorites");
  const mutation = useMutation({
    mutationFn: async (id: number | undefined) => {
      if (id === undefined) await addFavorite(placeId);
      else await removeFavorite(id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: favoritesKey }),
  });

  if (session.isError || (user && favorites.isError)) return <p className="form-error">Saving is unavailable.</p>;
  if (session.isPending || (user && favorites.isPending)) return null;
  if (!user) {
    return (
      <Link href={`/login?${new URLSearchParams({ next: pathname })}`} className="button button-outline">
        <Icon name="bookmark" /> Log in to save
      </Link>
    );
  }

  return (
    <div className="favorite-action">
      <button
        type="button"
        className="button button-outline"
        aria-pressed={!!existing}
        disabled={mutation.isPending}
        onClick={() => mutation.mutate(existing?.id)}
      >
        <Icon name="bookmark" /> {existing ? "Saved" : "Save place"}
      </button>
      {mutation.isError && <p className="form-error" role="alert">Couldn't update saved places.</p>}
    </div>
  );
}

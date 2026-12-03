import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Icon from "@/components/Icon";
import { listFavorites, logout, me, removeFavorite } from "@/lib/api";
import { Link } from "@/lib/navigation";

export default function AccountPage() {
  const queryClient = useQueryClient();
  const session = useQuery({ queryKey: ["me"], queryFn: me });
  const user = session.data;
  const favoritesKey = ["favorites", user?.id];
  const favorites = useQuery({ queryKey: favoritesKey, queryFn: listFavorites, enabled: !!user });
  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: ["me"] });
      queryClient.setQueryData(["me"], null);
      queryClient.removeQueries({ queryKey: ["favorites"] });
    },
  });
  const removeMutation = useMutation({
    mutationFn: removeFavorite,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: favoritesKey }),
  });

  const saved = favorites.data?.filter((entry) => entry.list_name === "favorites") ?? [];

  return (
    <section className="shell content-page account-page">
      <div className="account-heading">
        <div>
          <h1>Saved places</h1>
          {user && <p>{user.display_name}{user.email ? ` · ${user.email}` : ""}</p>}
        </div>
        {user && (
          <button type="button" className="button button-outline" disabled={logoutMutation.isPending} onClick={() => logoutMutation.mutate()}>
            {logoutMutation.isPending ? "Logging out…" : "Log out"}
          </button>
        )}
      </div>
      {session.isPending && <p role="status">Loading your account…</p>}
      {session.isError && (
        <div className="panel empty-state" role="alert">
          <p>Couldn't load your account.</p>
          <button type="button" className="button button-outline" onClick={() => void session.refetch()}>Try again</button>
        </div>
      )}
      {session.isSuccess && !user && (
        <div className="panel empty-state">
          <Icon name="bookmark" className="empty-icon" />
          <h2>Keep track of places you want to visit</h2>
          <p>Log in to save trails, crags, and rides to your list.</p>
          <div className="button-row">
            <Link href="/login" className="button button-primary">Log in</Link>
            <Link href="/register" className="button button-outline">Create account</Link>
          </div>
        </div>
      )}
      {user && favorites.isPending && <p role="status">Loading saved places…</p>}
      {user && favorites.isError && (
        <div className="panel empty-state" role="alert">
          <p>Couldn't load saved places.</p>
          <button type="button" className="button button-outline" onClick={() => void favorites.refetch()}>Try again</button>
        </div>
      )}
      {user && favorites.isSuccess && (
        saved.length ? (
          <ul className="panel item-list">
            {saved.map((entry) => (
              <li key={entry.id}>
                <Link className="text-link saved-name" href={`/places/${encodeURIComponent(entry.slug)}`}>
                  {entry.place_name ?? <span className="saved-slug">{entry.slug.replaceAll("-", " ")}</span>}
                </Link>
                <button className="button button-outline" type="button" disabled={removeMutation.isPending} onClick={() => removeMutation.mutate(entry.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="panel empty-state">
            <Icon name="bookmark" className="empty-icon" />
            <h2>No saved places yet</h2>
            <Link href="/explore" className="button button-primary">Explore places</Link>
          </div>
        )
      )}
      {(logoutMutation.isError || removeMutation.isError) && <p className="form-error" role="alert">Couldn't complete the request. Please try again.</p>}
    </section>
  );
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent } from "react";
import Brand from "@/components/Brand";
import { API_URL, login, register } from "@/lib/api";
import { Link, navigate, useLocation } from "@/lib/navigation";

export default function AuthPage({ registering }: { registering: boolean }) {
  const queryClient = useQueryClient();
  const { searchParams } = useLocation();
  const requestedPath = searchParams.get("next") ?? "";
  const destination = /^\/places\/[^/\\?#]+$/.test(requestedPath) ? requestedPath : "/account";
  const alternateLink = (registering ? "/login" : "/register") +
    (destination === "/account" ? "" : "?" + new URLSearchParams({ next: destination }));
  const action = registering ? "Create account" : "Log in";

  const mutation = useMutation({
    mutationFn: (form: FormData) => {
      const email = String(form.get("email")).trim();
      const password = String(form.get("password"));
      return registering
        ? register(email, password, String(form.get("name")).trim())
        : login(email, password);
    },
    onSuccess: async (user) => {
      await queryClient.cancelQueries({ queryKey: ["me"] });
      queryClient.setQueryData(["me"], user);
      navigate(destination, { replace: true });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate(new FormData(event.currentTarget));
  }

  return (
    <section className="shell auth-page">
      <div className="auth-photo">
        <img src="/outdoors/alpine-lake.webp" alt="" />
        <Brand />
      </div>
      <div className="auth-content">
        <h1>{action}</h1>
        <p>{registering ? "Save places for your next hike, climb, or ride." : "Open your saved places and plan your next outing."}</p>
        <form className="auth-form" onSubmit={submit}>
          {registering && (
            <label>Display name<input name="name" autoComplete="nickname" required maxLength={80} /></label>
          )}
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>
            Password
            <input name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} required minLength={8} maxLength={128} />
            {registering && <small>At least 8 characters</small>}
          </label>
          {mutation.isError && <p className="form-error" role="alert">{mutation.error.message}</p>}
          <button type="submit" className="button button-primary" disabled={mutation.isPending}>
            {mutation.isPending ? (registering ? "Creating account…" : "Logging in…") : action}
          </button>
        </form>

        {!registering && (
          <div className="oauth-links">
            <a href={API_URL + "/auth/oauth/google"} className="button button-outline">Continue with Google</a>
            <a href={API_URL + "/auth/oauth/github"} className="button button-outline">Continue with GitHub</a>
          </div>
        )}
        <p className="auth-switch">
          {registering ? "Already have an account?" : "New to GetLost?"}{" "}
          <Link className="text-link" href={alternateLink}>{registering ? "Log in" : "Create an account"}</Link>
        </p>
      </div>
    </section>
  );
}

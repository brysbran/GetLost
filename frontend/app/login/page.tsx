"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { API_URL, login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const mutation = useMutation({
    mutationFn: () => login(email, password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      router.push("/account");
    },
  });

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-20">
      <h1 className="mb-6 text-2xl font-bold">Log in</h1>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
        {mutation.isError && (
          <p className="text-sm text-red-600 dark:text-red-400">
            {(mutation.error as Error).message}
          </p>
        )}
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {mutation.isPending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <div className="mt-6 flex flex-col gap-2 text-sm">
        <a
          href={`${API_URL}/auth/oauth/google`}
          className="rounded-lg border border-zinc-300 py-2.5 text-center hover:border-zinc-500 dark:border-zinc-700"
        >
          Continue with Google
        </a>
        <a
          href={`${API_URL}/auth/oauth/github`}
          className="rounded-lg border border-zinc-300 py-2.5 text-center hover:border-zinc-500 dark:border-zinc-700"
        >
          Continue with GitHub
        </a>
      </div>
    </div>
  );
}
"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, "");
  return (
    <form action={action} className="mx-auto max-w-sm pt-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Admin</h1>
      <label htmlFor="password" className="mt-6 mb-1.5 block font-semibold">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="field"
        aria-invalid={error ? true : undefined}
        aria-describedby="login-error"
      />
      <p id="login-error" role="alert" className="text-bad mt-1.5 min-h-5 text-sm">
        {error}
      </p>
      <button disabled={pending} className="btn btn-primary mt-2 w-full">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

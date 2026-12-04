"use client";

import { useState, type SyntheticEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

const inputClass =
  "w-full rounded-lg border border-white/8 bg-surface px-4 py-2.5 text-base text-white outline-none transition-colors placeholder:text-[#6B7A75] focus:border-[#4CD964] md:text-sm";

const labelClass = "mb-1.5 block text-xs font-semibold text-[#A3B1AC]";

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    if (isSignUp && !name) {
      setError("Please enter your name.");
      return;
    }

    setError("");
    setPending(true);

    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(result.error.message ?? "Something went wrong. Try again.");
        return;
      }

      form.reset(); // don't leave the password in the form
      router.push("/");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-sm py-10">
      <h1 className="text-2xl font-bold text-white">
        {isSignUp ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-1 text-sm text-[#A3B1AC]">
        {isSignUp ? "Sign up to start using Vibra." : "Sign in to Vibra."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {isSignUp && (
          <div>
            <label htmlFor="name" className={labelClass}>
              Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              className={inputClass}
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? 8 : undefined}
            required
            className={inputClass}
          />
          {isSignUp && (
            <p className="mt-1.5 text-[11px] text-[#6B7A75]">
              At least 8 characters.
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-error">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="brand-gradient w-full rounded-full px-4 py-3 text-sm font-bold text-[#0B0F0E] transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? "Please wait…" : isSignUp ? "Sign up" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#A3B1AC]">
        {isSignUp ? "Already have an account?" : "New to Vibra?"}{" "}
        <Link
          href={isSignUp ? "/sign-in" : "/sign-up"}
          className="font-semibold text-[#4CD964] hover:underline"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClass, Card, ErrorMessage, Field, inputClass } from "@/components/ui";
import { logIn, signUp, type AuthState } from "./actions";

export default function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const isSignup = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    isSignup ? signUp : logIn,
    {},
  );
  const otherHref = `${isSignup ? "/login" : "/signup"}${
    next !== "/groups" ? `?next=${encodeURIComponent(next)}` : ""
  }`;

  return (
    <div className="mx-auto w-full max-w-sm pt-4 sm:pt-10">
      <h1 className="mb-1 text-2xl font-bold">
        {isSignup ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mb-6 text-muted">
        {isSignup
          ? "Start comparing places with your roommates."
          : "Log in to see your groups and listings."}
      </p>

      <Card>
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          {isSignup && (
            <Field label="Your name" hint="Your roommates will see this.">
              <input
                name="name"
                autoComplete="name"
                required
                defaultValue={state.name}
                className={inputClass}
              />
            </Field>
          )}
          <Field label="Email">
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue={state.email}
              className={inputClass}
            />
          </Field>
          <Field label="Password" hint={isSignup ? "At least 6 characters." : undefined}>
            <input
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={6}
              className={inputClass}
            />
          </Field>
          <ErrorMessage message={state.error} />
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "One moment…" : isSignup ? "Sign up" : "Log in"}
          </button>
        </form>
      </Card>

      <p className="mt-4 text-center text-sm text-muted">
        {isSignup ? "Already have an account? " : "New to NestSplit? "}
        <Link href={otherHref} className="font-medium text-brand hover:underline">
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

"use client";

import { Suspense, useEffect } from "react";
import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Cpu, Lock, User, LogIn, AlertTriangle } from "lucide-react";
import { adminLoginAction, type LoginActionState } from "./actions";

export default function AdminLoginPage() {
  return (
    <Suspense>
      <AdminLoginForm />
    </Suspense>
  );
}

const INITIAL_STATE: LoginActionState = { error: null, success: false };

function AdminLoginForm() {
  const searchParams = useSearchParams();
  // Same-site validation, mirrored from the server action: only ever navigate
  // back inside /admin, never to an arbitrary external URL.
  const redirectParam = searchParams.get("redirect") || "";
  const redirectTo =
    redirectParam && /^\/admin(?:\/|$)/.test(redirectParam)
      ? redirectParam
      : "/admin/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, formAction, isPending] = useActionState(
    adminLoginAction,
    INITIAL_STATE
  );

  // Set by the middleware when an authenticated account is rejected by the
  // ADMIN_EMAILS allowlist. Without this the bounce looks like a failed login.
  const deniedByAuth = searchParams.get("denied") === "1";
  const displayError =
    state.error ??
    (deniedByAuth
      ? "Ce compte est bien connecté, mais ne figure pas dans la liste des administrateurs autorisés (ADMIN_EMAILS). Contactez l'administrateur."
      : null);

  useEffect(() => {
    // The action has already committed the session cookies to the browser.
    // A full hard navigation issues a fresh document request that runs through
    // the middleware with that cookie present — avoiding the fetch-level 307
    // handling that could drop the session.
    if (state.success) {
      window.location.href = redirectTo;
    }
  }, [state.success, redirectTo]);

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-slate-950 p-4">
      {/* Subtle grid + glow background */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(59, 130, 246, 0.12), transparent 45%), radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.08), transparent 45%), linear-gradient(rgba(51, 65, 85, 0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(51, 65, 85, 0.18) 1px, transparent 1px)",
          backgroundSize: "auto, auto, 48px 48px, 48px 48px",
        }}
      />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-600/15 text-blue-400 ring-1 ring-blue-500/30">
            <Cpu className="h-8 w-8" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
            IKEWTECH Admin
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tableau de bord de gestion
          </p>
        </div>

        <form
          action={formAction}
          className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-md"
        >
          <input type="hidden" name="redirect" value={redirectTo} />

          {displayError && (
            <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-500/15 px-3 py-2.5 text-sm text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {displayError}
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-300">
              <User className="h-4 w-4 text-blue-400" />
              Email
            </span>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ikewtech.ma"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50"
            />
          </label>

          <label className="mt-4 block">
            <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-300">
              <Lock className="h-4 w-4 text-blue-400" />
              Mot de passe
            </span>
            <input
              type="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50"
            />
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition-all hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-600/25 disabled:opacity-60"
          >
            {isPending ? "Connexion..." : "Se connecter"}
            {!isPending && <LogIn className="h-4 w-4" />}
          </button>

          <p className="mt-4 text-center text-xs text-slate-500">
            Accès réservé à l&apos;équipe IKEWTECH
          </p>
        </form>
      </div>
    </div>
  );
}
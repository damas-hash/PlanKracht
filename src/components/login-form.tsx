"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/login/actions";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/constants";
import { Button, Field, controlClass } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, { error: "" });

  return (
    <form action={action} className="mt-10 space-y-5">
      <Field label="E-mail">
        <input className={controlClass} name="email" type="email" autoComplete="username" required />
      </Field>
      <Field label="Wachtwoord">
        <input className={controlClass} name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state.error ? <p className="text-sm text-busy">{state.error}</p> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Bezig met inloggen" : "Inloggen"}
      </Button>
      <p className="text-center text-xs text-faint">
        Pilot {DEMO_EMAIL} · {DEMO_PASSWORD}
      </p>
    </form>
  );
}

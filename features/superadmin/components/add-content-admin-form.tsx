"use client";

import { useActionState, useEffect, useState } from "react";

import {
  createContentAdmin,
  type CreateContentAdminResult,
} from "@/actions/create-content-admin.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Copy } from "lucide-react";

/** How long the one-time credentials banner stays visible before auto-hiding. */
const CREDENTIALS_VISIBLE_MS = 60_000;

function ContentAdminCredentialsBanner({
  loginId,
  password,
  userName,
}: {
  loginId: string;
  password: string;
  userName: string;
}): React.ReactElement | null {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, CREDENTIALS_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <Alert>
      <AlertTitle>Content admin created</AlertTitle>
      <AlertDescription className="space-y-3">
        <p className="font-medium text-destructive">
          Copy these credentials now. This message hides in about{" "}
          {Math.round(CREDENTIALS_VISIBLE_MS / 1000)} seconds.
        </p>
        <div className="space-y-1 text-sm">
          <p>
            <span className="font-medium">Login ID:</span>{" "}
            <span className="font-mono">{loginId}</span>
          </p>
          <p>
            <span className="font-medium">Name:</span> {userName}
          </p>
          <p>
            <span className="font-medium">Password:</span>{" "}
            <span className="font-mono rounded bg-muted px-1 py-0.5">{password}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void navigator.clipboard.writeText(`Login ID: ${loginId}\nPassword: ${password}`);
            }}
          >
            <Copy className="mr-2 size-4" />
            Copy login details
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setVisible(false)}>
            Dismiss
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

const initialState: CreateContentAdminResult = {
  success: false,
  error: "",
  userName: "",
  password: "",
  loginId: "",
  id: 0,
};

export function AddContentAdminForm(): React.ReactElement {
  const [state, formAction, isPending] = useActionState(createContentAdmin, initialState);
  const showCredentials = state.success && state.id > 0 && state.password.length > 0;

  return (
    <div className="space-y-4">
      <form action={formAction} className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="grid w-full max-w-sm gap-2">
          <Label htmlFor="content-admin-name">Name</Label>
          <Input
            id="content-admin-name"
            name="name"
            autoComplete="name"
            required
            disabled={isPending}
            placeholder="Full name"
          />
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating…" : "Add content admin"}
        </Button>
      </form>

      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      {showCredentials ? (
        <ContentAdminCredentialsBanner
          key={state.id}
          loginId={state.loginId}
          password={state.password}
          userName={state.userName}
        />
      ) : null}
    </div>
  );
}

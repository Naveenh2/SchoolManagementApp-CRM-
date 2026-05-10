"use client";

import { useState, useTransition, useSyncExternalStore } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { logger } from "@/lib/logger";
import ErrorMessage from "@/components/form/error-message";
import PasswordInput from "@/components/form/password-input";
import { Loader2 } from "lucide-react";
import Link from "next/link";

// Simple store for hydration detection - returns true when mounted on client
const getServerSnapshot = () => false;
const getClientSnapshot = () => true;
const subscribe = () => () => {};

export default function LoginForm({
  showPasswordChangedMessage = false,
  customDomainKeyword = null,
}: {
  showPasswordChangedMessage?: boolean;
  customDomainKeyword?: string | null;
}) {
  const isClient = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = (formData: FormData) => {
    const schoolKeyword = customDomainKeyword || formData.get("schoolKeyword")?.toString() || "";
    const loginId = formData.get("loginId")?.toString() ?? "";
    const password = formData.get("password")?.toString() ?? "";

    if (!schoolKeyword || !loginId || !password) {
      setError("All fields are required");
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        const result = await signIn("credentials", {
          schoolKeyword,
          loginId,
          password,
          redirect: false,
        });

        if (result?.error) {
          logger.error(`Login failed: ${result.error}`);
          setError("Invalid school, user ID, or password");
        } else if (result?.ok) {
          logger.info("Login successful");
          router.push("/auth/redirect");
        }
      } catch (error) {
        logger.error(`Unexpected login error: ${error}`);
        setError("Login failed. Please try again.");
      }
    });
  };

  return (
    <div className="w-full">
      <h2 className="text-xl font-medium text-foreground mb-6">Welcome Back! 👋</h2>

      {showPasswordChangedMessage && (
        <p className="mb-4 text-sm text-success text-center rounded-lg bg-success/10 py-2">
          Password updated. Please sign in again.
        </p>
      )}

      <form action={handleSubmit} className="space-y-4">
          {/* School Keyword - Only shown if not on a custom domain */}
          {!customDomainKeyword && (
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                School Keyword
              </label>
              <input
                type="text"
                name="schoolKeyword"
                required
                suppressHydrationWarning
                className="
                  w-full px-3 py-2.5 rounded-lg
                  border border-input
                  bg-muted
                  focus:outline-none
                  focus:ring-2 focus:ring-ring
                  focus:bg-background
                  transition
                  text-sm
                "
                placeholder="Enter school keyword"
              />
            </div>
          )}
          {/* User ID */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Login ID</label>
            <input
              type="text"
              name="loginId"
              required
              suppressHydrationWarning
              className="
                w-full px-3 py-2.5 rounded-lg
                border border-input
                bg-muted
                focus:outline-none
                focus:ring-2 focus:ring-ring
                focus:bg-background
                transition
                text-sm
              "
              placeholder="Enter your ID"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Password</label>
            <PasswordInput name="password" placeholder="Enter password" />
          </div>

          <ErrorMessage message={error} />

          <button
            type="submit"
            disabled={isPending}
            suppressHydrationWarning
            className="
              w-full h-10
              flex items-center justify-center gap-2
              bg-primary text-primary-foreground
              rounded-lg
              font-medium
              text-sm
              hover:bg-primary/90
              transition
              disabled:opacity-70
              disabled:cursor-not-allowed
              cursor-pointer
            "
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Logging in..." : "Login"}
          </button>
      </form>
      <div className="mt-4 text-center">
        <Link
          href="/forgot-password"
          className="text-xs text-muted-foreground hover:text-foreground transition"
        >
          Forgot Password?
        </Link>
      </div>

      <div className="mt-4 text-center text-[11px] text-muted-foreground">
        © {isClient ? new Date().getFullYear() : 2026} Prepdha Technologies
      </div>
    </div>
  );
}
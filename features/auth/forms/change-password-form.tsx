"use client";

import { useActionState, useEffect, useState } from "react";
import ErrorMessage from "@/components/form/error-message";
import { PasswordInputWithBlockCopyPaste } from "@/components/form/password-input";
import { changePasswordAction } from "@/features/auth/actions/change-password.action";
import { logger } from "@/lib/logger";
import { Loader2 } from "lucide-react";

const inputClass =
  "w-full px-3 py-2.5 rounded-lg border border-input bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition text-sm";

export default function ChangePasswordForm({
  defaultEmail,
  defaultMobile,
}: {
  defaultEmail: string;
  defaultMobile: string;
}) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true);
  }, []);

  const [state, formAction, isPending] = useActionState(changePasswordAction, { error: "" });

  if (state.error) {
    logger.error(`Change password submission failed: ${state.error}`);
  }

  return (
    <div className="w-full">
      <h2 className="text-xl font-medium text-gray-800 mb-6">Change Password 🔐</h2>

      <form action={formAction} className="space-y-4">
        {/* New Password */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            New Password <span className="text-gray-400 font-normal">(min 8 characters)</span>
          </label>
          <input
            type="password"
            name="password"
            required
            minLength={8}
            maxLength={50}
            suppressHydrationWarning
            className={inputClass}
            placeholder="At least 8 characters"
          />
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Confirm Password</label>
          <PasswordInputWithBlockCopyPaste
            name="confirmPassword"
            placeholder="Confirm password"
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
          <input
            type="email"
            name="email"
            defaultValue={defaultEmail}
            required
            suppressHydrationWarning
            className={inputClass}
            placeholder="Enter your email"
          />
        </div>

        {/* Mobile */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Mobile Number</label>
          <input
            type="tel"
            name="mobile"
            defaultValue={defaultMobile}
            required
            suppressHydrationWarning
            className={inputClass}
            placeholder="Enter mobile number"
          />
        </div>

        <ErrorMessage message={state.error} />

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isPending}
          suppressHydrationWarning
          className="w-full h-10 flex items-center justify-center gap-2 bg-primary text-white rounded-lg font-medium text-sm hover:bg-primary/90 transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Updating..." : "Update Password"}
        </button>
      </form>

      <div className="mt-6 text-center text-[11px] text-gray-400">
        © {isClient ? new Date().getFullYear() : 2026} Prepdha Technologies
      </div>
    </div>
  );
}

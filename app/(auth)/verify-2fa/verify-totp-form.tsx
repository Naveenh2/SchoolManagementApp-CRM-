"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { verifyTotpAction } from "./actions";
import { ShieldCheck, Loader2, KeyRound } from "lucide-react";

export default function VerifyTotpForm() {
  const router = useRouter();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const handleDigitChange = (idx: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[idx] = digit;
    setDigits(next);
    if (digit && idx < 5) refs[idx + 1]?.current?.focus();
    if (next.every((d) => d !== "")) {
      submitCode(next.join(""));
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      refs[idx - 1]?.current?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(""));
      refs[5]?.current?.focus();
      submitCode(pasted);
    }
  };

  const submitCode = (code: string) => {
    setError("");
    startTransition(async () => {
      const result = await verifyTotpAction(code);
      if (result.success) {
        router.replace("/superadmin");
        router.refresh();
      } else {
        setError(result.error);
        setDigits(["", "", "", "", "", ""]);
        refs[0]?.current?.focus();
      }
    });
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length === 6) submitCode(code);
  };

  return (
    <div className="w-full">
      {/* Icon */}
      <div className="flex justify-center mb-6">
        <div className="h-12 w-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
          <ShieldCheck className="h-6 w-6 text-primary" />
        </div>
      </div>

      {/* Title */}
      <h1 className="text-xl font-semibold text-gray-800 text-center mb-1">
        Two-Factor Verification
      </h1>
      <p className="text-sm text-gray-500 text-center mb-8">
        Open your authenticator app and enter the 6-digit code.
      </p>

      <form onSubmit={handleManualSubmit} className="space-y-6">
        {/* OTP Digit Boxes */}
        <div className="flex justify-center gap-2" onPaste={handlePaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={refs[i]}
              id={`otp-digit-${i}`}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={d}
              onChange={(e) => handleDigitChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              disabled={isPending}
              className={`
                h-12 w-10 text-center text-lg font-bold rounded-xl border-2 transition
                focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
                disabled:opacity-50 disabled:cursor-not-allowed
                ${d ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted text-foreground"}
              `}
            />
          ))}
        </div>

        {/* Error */}
        {error && (
          <p className="text-red-500 text-xs text-center">{error}</p>
        )}

        {/* Loader or submit button */}
        {isPending ? (
          <div className="flex justify-center">
            <Loader2 className="h-5 w-5 text-primary animate-spin" />
          </div>
        ) : (
          <button
            type="submit"
            disabled={digits.some((d) => !d) || isPending}
            className="
              w-full h-10 flex items-center justify-center gap-2
              bg-primary hover:bg-primary/90 text-white
              rounded-lg font-medium text-sm transition
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            <KeyRound className="h-4 w-4" />
            Verify
          </button>
        )}
      </form>

      <p className="text-center text-xs text-gray-400 mt-8">
        Codes refresh every 30 seconds. Make sure your device clock is accurate.
      </p>
    </div>
  );
}

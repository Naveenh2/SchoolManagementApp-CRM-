"use client";

import { useActionState, useEffect, useState, useRef } from "react";
import { requestOtpAction } from "@/features/auth/actions/request-otp.action";
import { verifyOtpAction } from "@/features/auth/actions/verify-otp.action";
import { resetPasswordAction } from "@/features/auth/actions/reset-password.action";
import ErrorMessage from "@/components/form/error-message";
import PasswordInput from "@/components/form/password-input";
import OTPInput from "@/components/form/otp-input";
import { Loader2, KeyRound, CheckCircle2, ArrowLeft } from "lucide-react";
import Link from "next/link";

// ─── Shared styles (match login-form.tsx) ────────────────────────────────────
const inputClass =
  "w-full px-3 py-2.5 rounded-lg border border-input bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition text-sm";

const labelClass = "block text-xs font-medium text-muted-foreground mb-1";

const submitBtnClass =
  "w-full h-10 flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-lg font-medium text-sm hover:bg-primary/90 transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer";

// ─── Step 1: Identify User & Send OTP ───────────────────────────────────────
function StepIdentify({
  onSuccess,
  customDomainKeyword,
}: {
  onSuccess: (masked: string, keyword: string, loginId: string) => void;
  customDomainKeyword?: string | null;
}) {
  const [state, formAction, isPending] = useActionState(requestOtpAction, {});

  const [schoolKeyword, setSchoolKeyword] = useState(customDomainKeyword ?? "");
  const [loginId, setLoginId] = useState("");

  useEffect(() => {
    if (state.success && state.maskedMobile) {
      onSuccess(state.maskedMobile, schoolKeyword, loginId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success, state.maskedMobile]);

  return (
    <form action={formAction} className="space-y-4">
      {!customDomainKeyword && (
        <div>
          <label className={labelClass}>School Keyword</label>
          <input
            type="text"
            name="schoolKeyword"
            required
            className={inputClass}
            placeholder="Enter school keyword"
            value={schoolKeyword}
            onChange={(e) => setSchoolKeyword(e.target.value)}
          />
        </div>
      )}
      {customDomainKeyword && (
        <input type="hidden" name="schoolKeyword" value={customDomainKeyword} />
      )}

      <div>
        <label className={labelClass}>Login ID</label>
        <input
          type="text"
          name="loginId"
          required
          className={inputClass}
          placeholder="Enter your login ID"
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
        />
      </div>

      <ErrorMessage message={state.error ?? ""} />

      <button type="submit" disabled={isPending} className={submitBtnClass}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPending ? "Sending OTP..." : "Send OTP"}
      </button>
    </form>
  );
}

// ─── Step 2: Verify OTP ──────────────────────────────────────────────────────
function StepVerify({
  maskedMobile,
  schoolKeyword,
  loginId,
  onSuccess,
}: {
  maskedMobile: string;
  schoolKeyword: string;
  loginId: string;
  onSuccess: () => void;
}) {
  const [state, formAction, isPending] = useActionState(verifyOtpAction, {});
  const [otp, setOtp] = useState("");

  useEffect(() => {
    if (state.success) {
      onSuccess();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success]);

  return (
    <form action={formAction} className="space-y-4">
      {/* Hidden fields to carry context */}
      <input type="hidden" name="schoolKeyword" value={schoolKeyword} />
      <input type="hidden" name="loginId" value={loginId} />
      <input type="hidden" name="otp" value={otp} />

      <div>
        <label className={labelClass}>Enter OTP</label>
        <div className="mt-2">
          <OTPInput
            onChange={setOtp}
            disabled={isPending}
            autoFocus
          />
        </div>
      </div>

      <ErrorMessage message={state.error ?? ""} />

      <button type="submit" disabled={isPending || otp.length < 6} className={submitBtnClass}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPending ? "Verifying..." : "Verify OTP"}
      </button>
    </form>
  );
}

// ─── Step 3: Set New Password ────────────────────────────────────────────────
function StepNewPassword({ onSuccess }: { onSuccess: () => void }) {
  const [state, formAction, isPending] = useActionState(resetPasswordAction, {});

  useEffect(() => {
    if (state.success) {
      onSuccess();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success]);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className={labelClass}>
          New Password
        </label>
        <input
          type="password"
          name="newPassword"
          required
          minLength={8}
          className={inputClass}
          placeholder="Enter new password"
        />
      </div>

      <div>
        <label className={labelClass}>Confirm Password</label>
        <PasswordInput name="confirmPassword" placeholder="Confirm new password" />
      </div>

      <ErrorMessage message={state.error ?? ""} />

      <button type="submit" disabled={isPending} className={submitBtnClass}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPending ? "Updating..." : "Update Password"}
      </button>
    </form>
  );
}

// ─── Step 4: Success ─────────────────────────────────────────────────────────
function StepSuccess() {
  return (
    <div className="text-center space-y-4">
      <div className="flex justify-center">
        <CheckCircle2 className="text-green-500 h-12 w-12" />
      </div>
      <p className="text-sm text-gray-700">
        Your password has been successfully updated. You can now log in with your new password.
      </p>
      <Link
        href="/login"
        className="mt-4 w-full h-10 flex items-center justify-center bg-primary text-white rounded-lg font-medium text-sm hover:bg-primary/90 transition"
      >
        Go to Login
      </Link>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
type Step = "identify" | "verify" | "newPassword" | "success";

export default function ForgotPasswordForm({
  customDomainKeyword = null,
}: {
  customDomainKeyword?: string | null;
}) {
  const [step, setStep] = useState<Step>("identify");
  const [maskedMobile, setMaskedMobile] = useState("");
  const [schoolKeyword, setSchoolKeyword] = useState(customDomainKeyword ?? "");
  const [loginId, setLoginId] = useState("");

  const stepTitles: Record<Step, string> = {
    identify: "Forgot Password 🔑",
    verify: "Verify OTP",
    newPassword: "Set New Password",
    success: "Password Updated!",
  };

  const stepSubtitles: Record<Step, string> = {
    identify: "Enter your details to receive an OTP on your registered mobile number",
    verify: "Enter the verification code we sent to your phone",
    newPassword: "Create a new strong password (min 8 characters)",
    success: "You're all set",
  };

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-medium text-gray-800">{stepTitles[step]}</h2>
        <p className="text-xs text-gray-500 mt-1">{stepSubtitles[step]} {step === "verify" ? <span className="font-medium">{maskedMobile}</span> : ""}</p>
      </div>

      {/* Steps */}
      {step === "identify" && (
        <StepIdentify
          customDomainKeyword={customDomainKeyword}
          onSuccess={(masked, keyword, id) => {
            setMaskedMobile(masked);
            setSchoolKeyword(keyword);
            setLoginId(id);
            setStep("verify");
          }}
        />
      )}

      {step === "verify" && (
        <StepVerify
          maskedMobile={maskedMobile}
          schoolKeyword={schoolKeyword}
          loginId={loginId}
          onSuccess={() => setStep("newPassword")}
        />
      )}

      {step === "newPassword" && (
        <StepNewPassword onSuccess={() => setStep("success")} />
      )}

      {step === "success" && <StepSuccess />}

      {/* Back to Login */}
      {step !== "success" && (
        <div className="mt-4 text-center">
          <Link
            href="/login"
            className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-1 transition"
          >
            <ArrowLeft size={12} /> Back to Login
          </Link>
        </div>
      )}

      <div className="mt-4 text-center text-[11px] text-gray-400">
        © {new Date().getFullYear()} Prepdha Technologies
      </div>
    </div>
  );
}

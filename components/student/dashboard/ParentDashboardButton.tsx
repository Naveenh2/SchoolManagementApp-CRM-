"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import OTPInput from "@/components/form/otp-input";
import { 
  sendParentOtpAction, 
  verifyParentOtpAction 
} from "@/features/auth/actions/parent-otp.action";

export function ParentDashboardButton({ 
  open, 
  setOpen 
}: { 
  open: boolean; 
  setOpen: (open: boolean) => void 
}) {
  const [step, setStep] = useState<"idle" | "sending" | "otp" | "verifying">("idle");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleStartFlow = useCallback(async () => {
    try {
      setOpen(true);
      setStep("sending");
      setError("");
      setOtp("");

      const res = await sendParentOtpAction();
      if (res.success) {
        setStep("otp");
      } else {
        setStep("idle");
        setError(res.error || "Failed to send OTP.");
      }
    } catch (err) {
      setStep("idle");
      setError("An error occurred. Please try again.");
      console.error(err);
    }
  }, [router, setOpen]);

  // Trigger flow when dialog is opened
  useEffect(() => {
    if (open && step === "idle") {
      handleStartFlow();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length < 6) return;
    
    setStep("verifying");
    setError("");

    const res = await verifyParentOtpAction(otp);
    if (res.success) {
      setOpen(false);
      setStep("idle");
      router.push("/parent/dashboard");
    } else {
      setStep("otp");
      setError(res.error || "Invalid OTP.");
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setStep("idle");
      setOtp("");
      setError("");
    }
  };

  return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Parent Dashboard Verification</DialogTitle>
            <DialogDescription>
              To securely access the Parent Dashboard, please verify your mobile number.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col space-y-4 py-4">
            {step === "sending" && (
              <div className="flex flex-col items-center justify-center space-y-3 py-4">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <p className="text-sm text-gray-500">Sending OTP to your registered mobile...</p>
              </div>
            )}

            {(step === "otp" || step === "verifying") && (
              <form onSubmit={handleVerify} className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="otp" className="text-sm font-medium text-gray-700 block text-center mb-2">
                    Enter OTP
                  </label>
                  <div className="mt-2">
                    <OTPInput
                      onChange={setOtp}
                      disabled={step === "verifying"}
                      autoFocus
                      className="gap-2"
                    />
                  </div>
                  {error && <p className="text-sm text-red-600 font-medium break-all overflow-hidden text-center mt-2">{error}</p>}
                </div>
                
                <Button 
                  type="submit" 
                   disabled={step === "verifying" || otp.length < 6}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white mt-4"
                >
                  {step === "verifying" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying...
                    </>
                  ) : (
                    <>
                      Verify & Proceed <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            )}

            {step === "idle" && error && (
              <div className="pt-2 text-center text-sm font-medium text-red-600 break-all overflow-hidden">
                {error}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
  );
}

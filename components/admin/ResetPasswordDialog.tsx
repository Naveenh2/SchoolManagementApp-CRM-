"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, KeyRound } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { resetUserPasswordAction } from "@/features/admin/actions/admin.action";
import { toast } from "sonner";

interface ResetPasswordDialogProps {
  userId: number;
  schoolId: number;
  userName: string;
  onClose?: () => void;
}

export default function ResetPasswordDialog({
  userId,
  userName,
  onClose,
}: ResetPasswordDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetState, setResetState] = useState<{
    success: boolean;
    password?: string;
    error?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
 
  const handleReset = async () => {
    setLoading(true);
    try {
      const result = await resetUserPasswordAction(userId);
      if (result.success) {
        setResetState({
          success: true,
          password: result.password,
        });
        toast.success("Password reset successfully");
        setOpen(true);
      } else {
        setResetState({
          success: false,
          error: result.error,
        });
        toast.error(result.error);
      }
    } catch {
      setResetState({
        success: false,
        error: "An unexpected error occurred",
      });
      toast.error("Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!resetState?.password) return;
    
    const text = `User ID: ${userId}\nName: ${userName}\nNew Password: ${resetState.password}`;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        toast.error("Failed to copy details");
      });
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      // Reset state when dialog is closed
      setResetState(null);
      setCopied(false);
      onClose?.();
    }
  };

  return (
    <>
      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <Button 
          variant="outline" 
          className="w-full gap-2" 
          onClick={() => setShowConfirm(true)}
          disabled={loading}
        >
          <KeyRound className="h-4 w-4" />
          Reset Password
        </Button>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Reset</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reset the password for <span className="font-semibold text-foreground">{userName}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleReset}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Confirm Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              {resetState?.success && "Password has been reset. Please copy the new credentials below."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-4">
            {resetState?.success && (
              <div className="space-y-4">
                <div className="grid grid-cols-[100px_1fr] gap-2 text-sm bg-muted p-4 rounded-lg">
                  <span className="font-semibold text-muted-foreground">User ID:</span>
                  <span className="font-medium">{userId}</span>
                  <span className="font-semibold text-muted-foreground">Name:</span>
                  <span className="font-medium">{userName}</span>
                  <span className="font-semibold text-muted-foreground">Password:</span>
                  <span className="font-mono bg-background p-1 rounded font-bold">{resetState.password}</span>
                </div>
                
                <Alert className="bg-amber-50 border-amber-200">
                  <AlertDescription className="text-amber-800 text-xs">
                    Important: This password will not be shown again. Ensure the user changes it after logging in.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Button onClick={handleCopy} className="w-full gap-2">
                    <Copy className="h-4 w-4" /> 
                    {copied ? "Copied!" : "Copy Credentials"}
                  </Button>
                  <Button variant="outline" onClick={() => handleOpenChange(false)} className="w-full">
                    Close
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

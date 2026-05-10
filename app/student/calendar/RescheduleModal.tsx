"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import { AlertCircle, Calendar, ShieldAlert } from "lucide-react";

type RescheduleModalProps = {
  open: boolean;
  onClose: () => void;
  revisionId: number | null;
  postponedCount?: number;
  originalDate: Date | null | undefined;
  onSuccess: () => void | Promise<void>;
};

export default function RescheduleModal({
  open,
  onClose,
  revisionId,
  postponedCount = 0,
  originalDate,
  onSuccess,
}: RescheduleModalProps) {

  const [date, setDate] = useState("")
  const [loading, setLoading] = useState(false)

  // Get local YYYY-MM-DD
  const todayLocal = new Date().toLocaleDateString('en-CA')

  const constraints = useMemo(() => {
    if (!originalDate) return null;
    const baseDate = new Date(originalDate);

    if (postponedCount === 1) {
      const deadline = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      return {
        days: 30,
        deadline,
        label: "30-Day Window",
        message: `Attempt 2: Date must be before ${deadline.toLocaleDateString()}`,
      };
    }
    if (postponedCount === 2) {
      const deadline = new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      return {
        days: 7,
        deadline,
        label: "7-Day Limit",
        message: `Final Attempt: Date must be before ${deadline.toLocaleDateString()}`,
      };
    }
    return null;
  }, [originalDate, postponedCount]);

  const validationError: string | null = (() => {
    if (!date) return null;
    if (date < todayLocal) return "Cannot reschedule to past dates.";
    if (constraints && new Date(date) > constraints.deadline) {
      return `Date exceeds the ${constraints.days}-day limit.`;
    }
    return null;
  })();

  if (!open) return null;

  const handleSubmit = async () => {
    if (!date || validationError) return;

    setLoading(true)
    try {
      const res = await fetch("/api/reschedule", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          revisionId,
          newDate: date,
          todayDate: todayLocal
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        toast.error(data.message || "Reschedule failed")
        return
      }

      toast.success(data.type === "prepone" ? "Revision moved earlier!" : "Revision rescheduled successfully.")
      onSuccess()
      onClose()
    } catch {
      toast.error("Failed to connect to server.");
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] backdrop-blur-sm">
      <div className="bg-white rounded-xl p-6 w-[360px] shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold text-gray-900">Reschedule Task</h2>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full uppercase tracking-tighter">
                Attempt {postponedCount + 1} / 3
            </span>
        </div>

        {/* CONSTRAINT DESCRIPTION */}
        {constraints && (
          <div className={`mb-4 p-3 rounded-lg border flex items-start gap-2 ${
            postponedCount === 1 ? "bg-blue-50 border-blue-100 text-blue-800" : "bg-amber-50 border-amber-100 text-amber-800"
          }`}>
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-tight">
              <p className="font-extrabold mb-0.5 uppercase tracking-wide">{constraints.label}</p>
              <p className="font-medium">{constraints.message}</p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Select New Date</label>
            <input
              type="date"
              min={todayLocal}
              max={constraints ? constraints.deadline.toISOString().split('T')[0] : undefined}
              className={`w-full border rounded-lg px-3 py-2.5 outline-none transition-all ${
                validationError 
                ? "border-red-500 bg-red-50 ring-2 ring-red-100" 
                : "border-gray-200 focus:ring-2 focus:ring-blue-500"
              }`}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            {validationError && (
                <p className="text-[10px] text-red-600 font-bold flex items-center gap-1 mt-1">
                    <ShieldAlert className="w-3 h-3" />
                    {validationError}
                </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-50">
          <button
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            disabled={loading || !date || !!validationError}
            className={`px-6 py-2 text-sm font-bold text-white rounded-xl shadow-lg transition-all ${
              loading || !date || validationError
              ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none" 
              : "bg-blue-600 hover:bg-blue-700 active:scale-95"
            }`}
            onClick={handleSubmit}
          >
            {loading ? "Processing..." : "Update Schedule"}
          </button>
        </div>
      </div>
    </div>
  )
}
"use client";

import { useRef, useState, useEffect } from "react";

interface OTPInputProps {
  onChange: (otp: string) => void;
  disabled?: boolean;
  className?: string;
  autoFocus?: boolean;
}

export default function OTPInput({
  onChange,
  disabled = false,
  className = "",
  autoFocus = true,
}: OTPInputProps) {
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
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

    if (digit && idx < 5) {
      refs[idx + 1]?.current?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      refs[idx - 1]?.current?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      const newDigits = pasted.split("");
      setDigits(newDigits);
      refs[5]?.current?.focus();
    }
  };

  useEffect(() => {
    onChange(digits.join(""));
  }, [digits, onChange]);

  // Autofocus the first field when component mounts
  useEffect(() => {
    if (autoFocus && refs[0].current) {
      refs[0].current.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`flex justify-center gap-2 ${className}`} onPaste={handlePaste}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={refs[i]}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          onChange={(e) => handleDigitChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          disabled={disabled}
          className={`
            h-12 w-10 text-center text-lg font-bold rounded-xl border-2 transition
            focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
            disabled:opacity-50 disabled:cursor-not-allowed
            ${digit ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted text-foreground"}
          `}
        />
      ))}
    </div>
  );
}

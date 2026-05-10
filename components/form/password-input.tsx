"use client";



import { useState } from "react";

type Props = {
  name: string;
  placeholder?: string;
  id?: string;
};

export default function PasswordInput({ name, placeholder = "Password", id }: Props) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        name={name}
        placeholder={placeholder}
        suppressHydrationWarning
        className="w-full px-3 py-2.5 rounded-lg
                border border-input
                bg-muted
                focus:outline-none
                focus:ring-2 focus:ring-ring
                focus:bg-background
                transition
                text-sm"
        required
      />

      <button
        type="button"
        onClick={() => setShow((prev) => !prev)}
        suppressHydrationWarning
        className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? "😇" : "🫣"}
      </button>
    </div>
  );
}

export function PasswordInputWithBlockCopyPaste({ name, placeholder, id }: Props) {
  const [show, setShow] = useState(false);

  const blockCopyPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
  };

  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        name={name}
        placeholder={placeholder}
        required
        suppressHydrationWarning
        className="w-full px-3 py-2.5 rounded-lg
                border border-input
                bg-muted
                focus:outline-none
                focus:ring-2 focus:ring-ring
                focus:bg-background
                transition
                text-sm"
        onCopy={blockCopyPaste}
        onPaste={blockCopyPaste}
        onCut={blockCopyPaste}
        onContextMenu={(e) => e.preventDefault()} // disables right-click
      />

      <button
        type="button"
        onClick={() => setShow((prev) => !prev)}
        suppressHydrationWarning
        className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? "😇" : "🫣"}
      </button>
    </div>
  );
}

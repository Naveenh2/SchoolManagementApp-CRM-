"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { useTypography } from "@/lib/contexts/typography/useTypography";

interface TypographySettingsModalProps {
  open: boolean;
  setOpen: (value: boolean) => void;
}

export default function TypographySettingsModal({
  open,
  setOpen,
}: TypographySettingsModalProps) {
  const { settings, updateFont, updateSpacing, save, reset } = useTypography();

  const MIN_FONT = 12;
  const MAX_FONT = 28;

  const MIN_SPACING = 1.2;
  const MAX_SPACING = 2.4;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md p-6">
        {/* Header */}
        <DialogHeader className="pb-4 border-b border-gray-200">
          <DialogTitle className="text-xl font-semibold text-gray-800 tracking-tight">
            Accessibility Settings
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Font Size */}
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-700">
              Font Size
            </span>

            <div className="flex gap-3 items-center">
              <Button
                variant="outline"
                onClick={() => updateFont(-1)}
                disabled={settings.fontSize <= MIN_FONT}
                className="w-8 h-8 p-0"
              >
                -
              </Button>

              <span className="w-10 text-center text-sm font-medium">
                {settings.fontSize}px
              </span>

              <Button
                variant="outline"
                onClick={() => updateFont(1)}
                disabled={settings.fontSize >= MAX_FONT}
                className="w-8 h-8 p-0"
              >
                +
              </Button>
            </div>
          </div>

          {/* Line Spacing */}
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-700">
              Line Spacing
            </span>

            <div className="flex gap-3 items-center">
              <Button
                variant="outline"
                onClick={() => updateSpacing(-0.1)}
                disabled={settings.lineHeight <= MIN_SPACING}
                className="w-8 h-8 p-0"
              >
                -
              </Button>

              <span className="w-10 text-center text-sm font-medium">
                {settings.lineHeight.toFixed(1)}
              </span>

              <Button
                variant="outline"
                onClick={() => updateSpacing(0.1)}
                disabled={settings.lineHeight >= MAX_SPACING}
                className="w-8 h-8 p-0"
              >
                +
              </Button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button
              variant="outline"
              onClick={reset}
              className="w-full"
            >
              Reset
            </Button>

            <Button
              onClick={async () => {
                await save();
                setOpen(false);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save preferences
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


"use client";

import * as React from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DrawerClose } from "@/components/ui/drawer";

type LearningToolsPanelLayoutValue = {
  isMobileToolsDrawer: boolean;
};

const LearningToolsPanelLayoutContext = React.createContext<LearningToolsPanelLayoutValue>({
  isMobileToolsDrawer: false,
});

export function LearningToolsPanelLayoutProvider({
  children,
  isMobileToolsDrawer,
}: {
  children: React.ReactNode;
  isMobileToolsDrawer: boolean;
}): React.ReactElement {
  return (
    <LearningToolsPanelLayoutContext.Provider value={{ isMobileToolsDrawer }}>
      {children}
    </LearningToolsPanelLayoutContext.Provider>
  );
}

export function useLearningToolsPanelLayout(): LearningToolsPanelLayoutValue {
  return React.useContext(LearningToolsPanelLayoutContext);
}

/** Renders a drawer close control when `LearningToolsPanelLayoutProvider` marks mobile tools drawer. */
export function LearningToolsDrawerCloseButton(): React.ReactElement | null {
  const { isMobileToolsDrawer } = useLearningToolsPanelLayout();
  if (!isMobileToolsDrawer) return null;
  return (
    <DrawerClose asChild>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
        aria-label="Close panel"
      >
        <X className="size-4" />
      </Button>
    </DrawerClose>
  );
}

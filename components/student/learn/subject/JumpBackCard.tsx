"use client";

import type { ReactNode } from "react";
import { Zap, ArrowRightCircle } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/core-progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Must match `.jump-back-*--{n}` rules in `app/globals.css`. */
const JUMP_BACK_VARIANT_COUNT = 3;

type JumpBackCardProps = {
  subject: string;
  chapter: string;
  title: string;
  progress: number;
  xp: number;
  icon?: ReactNode;
  topicId: number;
  imageUrl?: string;
  /** Cycles theme chart / primary accents (defaults to 0). */
  variantIndex?: number;
};

export function JumpBackCard({
  subject,
  chapter,
  title,
  progress,
  xp,
  icon,
  topicId,
  imageUrl,
  variantIndex = 0,
}: JumpBackCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const variantIdx = variantIndex % JUMP_BACK_VARIANT_COUNT;

  const handleTopicClick = () => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    router.push(`/student/learn/learning/${topicId}?${params.toString()}`);
  };

  return (
    <Card
      className="bg-card rounded-2xl border-2 border-b-4 border-border shadow-sm h-full flex flex-col overflow-hidden group transition-all duration-200 hover:shadow-md cursor-pointer"
      onClick={handleTopicClick}
    >
      <CardContent className="p-6 pb-4 flex-1">
        <div className="flex items-start gap-4 mb-4">
          <div
            className={cn(
              "relative w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden",
              `jump-back-icon-bg--${variantIdx}`,
            )}
          >
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={subject}
                width={64}
                height={64}
                className="h-full w-full object-cover"
              />
            ) : (
              <span
                className={cn("flex size-full items-center justify-center", `jump-back-icon-fg--${variantIdx}`)}
              >
                {icon}
              </span>
            )}
          </div>
          <div className="w-full">
            <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">
              {subject} • {chapter}
            </div>
            <h3 className="text-sm font-bold text-foreground line-clamp-2 leading-tight">{title}</h3>
            <div className="flex items-center gap-3 mt-4">
              <Progress
                value={progress}
                className="h-4 flex-1 bg-muted"
                indicatorClassName={`jump-back-progress-bar--${variantIdx}`}
              />
              <div className="flex items-center gap-1 text-primary font-bold text-base whitespace-nowrap">
                <Zap className="w-4 h-4 fill-current" />
                {xp} XP
              </div>
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button
          variant="default"
          className="flex items-center justify-between w-full h-12 rounded-xl text-base font-bold border-primary-border border-b-6 shadow-md active:border-b-4 active:translate-y-0.5 transition-all duration-150 ease-in-out"
          onClick={handleTopicClick}
        >
          <span className="font-semibold">Continue</span>
          <ArrowRightCircle className="w-5 h-5" />
        </Button>
      </CardFooter>
    </Card>
  );
}

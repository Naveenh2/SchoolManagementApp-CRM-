"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import Link from "next/link";
import { TourStep } from "@/components/tour/TourStep";
import { cn } from "@/lib/utils";

export function WeakTopicsCard({
  weakTopics,
}: {
  weakTopics: { topic_id: number; topic: { title: string }; accuracy: number }[];
}) {
  const plugin = React.useRef(Autoplay({ delay: 3000, stopOnInteraction: false }));
  const [api, setApi] = React.useState<CarouselApi>();
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    if (!api) return;

    setIndex(api.selectedScrollSnap());

    api.on("select", () => {
      setIndex(api.selectedScrollSnap());
    });
  }, [api]);

  if (!weakTopics || weakTopics.length === 0) {
    return (
      <TourStep target="WeakTopics" placement="top" className="relative w-full h-48 sm:h-56 md:h-64 lg:h-72">
        <Card className="rounded-2xl sm:rounded-3xl border-2 border-b-8 bg-success/10 border-success shadow-sm h-full w-full">
          <CardContent className="flex flex-col items-center justify-center h-full pb-6 sm:pb-10 px-4 sm:px-6">
            <h3 className="text-base sm:text-lg md:text-2xl font-bold text-foreground mb-2 text-center">
              No Weak Topics!
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground font-medium text-center">
              You are doing great! Keep it up.
            </p>
          </CardContent>
        </Card>
      </TourStep>
    );
  }

  return (
    <TourStep target="WeakTopics" placement="top" className="relative w-full h-48 sm:h-56 md:h-64 lg:h-72">
      <Carousel
        opts={{ loop: true }}
        setApi={setApi}
        plugins={weakTopics.length > 1 ? [plugin.current] : []}
        className="cursor-pointer"
        onMouseEnter={() => {
          if (weakTopics.length > 1) plugin.current.stop();
        }}
        onMouseLeave={() => {
          if (weakTopics.length > 1) plugin.current.play();
        }}
      >
        <CarouselContent className="h-48 sm:h-56 md:h-64 lg:h-72">
          {weakTopics.map((topic) => (
            <CarouselItem key={topic.topic_id} className="h-full">
              <Link href={`/student/learn/learning/${topic.topic_id}`}>
              <Card className="rounded-2xl sm:rounded-3xl border-2 border-b-8 bg-warning/10 border-warning shadow-sm h-full w-full">
                <CardContent className="flex flex-col items-center justify-center h-full pb-6 sm:pb-10 px-4 sm:px-6">
                  <h3 className="text-base sm:text-lg md:text-2xl font-bold text-foreground mb-2 text-center line-clamp-2">
                    {topic.topic.title}
                  </h3>
                  <p className="text-2xl sm:text-lg text-muted-foreground font-medium">
                    Accuracy: {topic.accuracy}%
                  </p>
                </CardContent>
              </Card>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {/* Progress Indicator */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 px-3 py-1.5 bg-card/70 backdrop-blur rounded-xl border border-border z-10">
        {weakTopics.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => api?.scrollTo(i)}
            className={cn(
              "h-2 rounded-full transition-all duration-300 cursor-pointer",
              i === index ? "w-6 bg-foreground" : "w-2 bg-muted-foreground",
            )}
          />
        ))}
      </div>
    </TourStep>
  );
}

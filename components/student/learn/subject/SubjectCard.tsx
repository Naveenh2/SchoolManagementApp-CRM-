"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { BookFallbackImage } from "@/components/book/BookFallbackImage";

interface SubjectCardProps {
    title: string;
    status: "AT RISK" | "ON TRACK";
    progress: number;
    image: string;
    lastSeen: string;
    href: string;
}

export function SubjectCard({ title, status, progress, image, lastSeen, href }: SubjectCardProps) {
    const [imgError, setImgError] = useState(false);
    // Treat simple static fallback strings starting with /assets as potential errors to allow dynamic fallback to title if that static file is missing.
    // Assuming book cover might be loaded from DB.
    const isExternalOrStorage = image.startsWith('/book_thumbnails') || image.startsWith('http');
    const showImage = !imgError && (isExternalOrStorage || image.startsWith('/assets'));

    return (
    <Link href={href} className="block group">
        <Card className="bg-card border-2 border-b-4 border-border rounded-3xl overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col py-0 w-subject-card h-subject-card-tall">
            {/* Image area — fixed aspect, centered */}
            <div className="relative overflow-hidden bg-muted flex items-center justify-center shrink-0 mx-auto rounded-t-[var(--subject-card-img-radius)] w-subject-card-img-w h-subject-card-img-h">
                {showImage ? (
                    <Image
                        src={image}
                        alt={title}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-[var(--subject-card-image-hover-scale)]"
                        sizes="(max-width: 768px) 100vw, 20.0625rem"
                        onError={() => setImgError(true)}
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center w-full h-full">
                        <BookFallbackImage title={title} student={true} />
                    </div>
                )}

                {/* "2d ago" badge */}
                <div className="absolute top-3 right-3 z-10">
                    <Badge className="bg-card/90 backdrop-blur-sm shadow-sm border border-border text-muted-foreground text-xs font-bold py-1 px-2 rounded-lg">
                        {lastSeen}
                    </Badge>
                </div>
            </div>

            {/* Content area — remaining ~107px */}
            <CardContent className="px-4 py-3 flex flex-col flex-1 justify-between">
                {/* Subject • Status row */}
                <div className="flex items-center gap-1">
                    <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        {title.split("-")[0].trim()}
                    </span>
                    <span className="text-muted-foreground/70 text-xs">•</span>
                    <span
                        className={cn(
                            "text-xs font-bold uppercase tracking-widest",
                            status === "AT RISK" ? "text-error" : "text-success"
                        )}
                    >
                        {status}
                    </span>
                </div>

                {/* Title + progress circle */}
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-2xl font-bold text-card-foreground truncate leading-tight">
                        {title}
                    </h2>

                    {/* Circular progress */}
                    <div className="relative size-12 shrink-0">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48">
                            <circle
                                cx="24"
                                cy="24"
                                r="20"
                                stroke="currentColor"
                                strokeWidth="7"
                                fill="transparent"
                                className="text-muted"
                            />
                            <circle
                                cx="24"
                                cy="24"
                                r="20"
                                stroke="currentColor"
                                strokeWidth="5"
                                fill="transparent"
                                strokeDasharray={2 * Math.PI * 20}
                                strokeDashoffset={
                                    2 * Math.PI * 20 * (1 - progress / 100)
                                }
                                className={cn(
                                    "transition-all duration-500",
                                    status === "AT RISK"
                                        ? "text-error"
                                        : "text-success"
                                )}
                                strokeLinecap="round"
                            />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-card-foreground">
                            {progress}
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    </Link>
);
}

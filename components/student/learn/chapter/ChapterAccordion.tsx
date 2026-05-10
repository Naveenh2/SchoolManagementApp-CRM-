"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faChevronDown,
    faChevronUp,
    faCheckCircle,
    faPen,
    faProjectDiagram,
} from '@fortawesome/free-solid-svg-icons';
import { ChapterMindMapModal } from './ChapterMindMapModal';

export function ChapterAccordion({ chapter }: { chapter: { id: number; order_no?: number; title: string; topics: any[] } }) {
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(
        chapter.topics.some((t: { progressStatus: string }) => t.progressStatus === 'in_progress')
    );
    // State to control the visibility of the Chapter Mind Map Modal
    const [mindMapOpen, setMindMapOpen] = useState(false);

    const totalTopics = chapter.topics.length;
    const completedTopics = chapter.topics.filter((t: { progressStatus: string }) => t.progressStatus === 'completed').length;
    const isFullyCompleted = totalTopics > 0 && completedTopics === totalTopics;

    return (
        <>
            <div className={cn(
                "bg-card rounded-2xl border border-border border-b-4 transition-all duration-300 overflow-hidden",
                isOpen ? "shadow-md" : "shadow-sm hover:border-muted-foreground/35"
            )}>
                {/* Accordion Header */}
                <div
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:p-5 cursor-pointer select-none"
                >
                    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                        {!isOpen && (
                            <div className="flex items-center justify-center shrink-0 w-6 h-6">
                                {isFullyCompleted
                                    ? <FontAwesomeIcon icon={faCheckCircle} className="text-success w-5 h-5" />
                                    : <div className="bg-primary/10 p-1.5 rounded-md"><FontAwesomeIcon icon={faPen} className="text-primary w-3 h-3" /></div>
                                }
                            </div>
                        )}

                        {isOpen && (
                            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-2xl border border-primary/20 shrink-0">
                                📚
                            </div>
                        )}

                        <div className="min-w-0 flex flex-col">
                            <span className="text-xs font-bold uppercase tracking-wider mb-0.5 text-muted-foreground">
                                Chapter {String(chapter.order_no || chapter.id).padStart(2, '0')}
                            </span>
                            <span className={cn(
                                "font-bold wrap-break-word",
                                isOpen ? "text-base sm:text-lg text-foreground" : "text-sm text-foreground/90"
                            )}>
                                {chapter.title}
                            </span>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:gap-2">
                        {/* Mind Map Button */}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setMindMapOpen(true);
                            }}
                            className="flex touch-manipulation items-center gap-1.5 px-3 py-1.5 sm:px-4 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-all shadow-sm"
                            title="View Mind Map for this chapter"
                            type="button"
                        >
                            <FontAwesomeIcon icon={faProjectDiagram} className="w-3 h-3" />
                            Mind Map
                        </button>

                        {isOpen && !isFullyCompleted && (
                            <button type="button" className="bg-primary hover:bg-primary/90 text-primary-foreground px-3 py-1.5 sm:px-4 rounded-lg text-xs sm:text-sm font-bold shadow-sm transition-colors touch-manipulation">
                                Continue
                            </button>
                        )}
                        <div className="flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md border border-border border-b-4 bg-muted text-muted-foreground">
                            <FontAwesomeIcon icon={isOpen ? faChevronUp : faChevronDown} className="w-3 h-3" />
                        </div>
                    </div>
                </div>

                {/* Accordion Body */}
                {isOpen && (
                    <div className="px-5 pb-5 pt-2">
                        <div className="flex flex-col gap-2">
                            {chapter.topics.map((topic: { id: number; title: string; progressStatus: string; progressPercent?: number }) => (
                                <div
                                    key={topic.id}
                                    onClick={() => router.push(`/student/learn/learning/${topic.id}`)}
                                    className={cn(
                                        "flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-0 rounded-xl border transition-colors cursor-pointer hover:border-primary/30 touch-manipulation",
                                        topic.progressStatus === 'completed' ? "bg-success/10 border-success/30" :
                                            topic.progressStatus === 'in_progress' ? "bg-card border-border shadow-sm" :
                                                "bg-card border-border"
                                    )}
                                >
                                    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                                        {/* Topic Status Icon */}
                                        <div className="flex items-center justify-center shrink-0 w-6 h-6">
                                            {topic.progressStatus === 'completed' && (
                                                <FontAwesomeIcon icon={faCheckCircle} className="text-success w-5 h-5" />
                                            )}
                                            {topic.progressStatus === 'in_progress' && (
                                                <div className="relative w-7 h-7 flex items-center justify-center bg-card rounded-full shadow-sm">
                                                    <svg className="w-full h-full transform -rotate-90 absolute top-0 left-0" viewBox="0 0 36 36">
                                                        <path className="text-muted" strokeWidth="4" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                                        <path className="text-success" strokeDasharray={`${topic.progressPercent}, 100`} strokeWidth="4" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                                    </svg>
                                                    <FontAwesomeIcon icon={faPen} className="w-2.5 h-2.5 text-foreground relative z-10" />
                                                </div>
                                            )}
                                            {topic.progressStatus === 'not_started' && (
                                                <div className="w-5 h-5 rounded-full border-2 border-border bg-card" />
                                            )}
                                        </div>

                                        <span className="min-w-0 text-sm font-bold text-foreground wrap-break-word">
                                            {topic.title}
                                        </span>
                                    </div>

                                    {/* Action Button */}
                                    <div className="shrink-0 self-end sm:self-auto">
                                        {topic.progressStatus === 'completed' && (
                                            <div className="px-4 py-1.5 rounded-lg border border-success/40 text-success font-bold text-xs bg-card hover:bg-success/10 transition-colors inline-block">
                                                Revise
                                            </div>
                                        )}
                                        {topic.progressStatus === 'in_progress' && (
                                            <div className="px-4 py-1.5 rounded-lg border border-primary/30 text-primary font-bold text-xs bg-card hover:bg-primary/10 transition-colors inline-block shadow-sm">
                                                Continue
                                            </div>
                                        )}
                                        {topic.progressStatus === 'not_started' && (
                                            <div className="px-4 py-1.5 rounded-lg border border-border text-muted-foreground font-bold text-xs bg-card hover:bg-muted transition-colors inline-block">
                                                Start
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
            {/* Global Mind Map Modal triggered for this specific chapter */}
            <ChapterMindMapModal
                chapterId={chapter.id}
                chapterTitle={chapter.title}
                isOpen={mindMapOpen}
                onClose={() => setMindMapOpen(false)}
            />
        </>
    );
}

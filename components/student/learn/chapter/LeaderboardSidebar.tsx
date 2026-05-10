"use client";

import { useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/core-Avatar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt } from "@fortawesome/free-solid-svg-icons";
import { cn } from "@/lib/utils";

interface LeaderboardUser {
    user: {
        id: number;
        name: string;
    };
    total_xp: number;
    rank: number;
}

interface LeaderboardSidebarProps {
    classSubjectId: number;
}

export function LeaderboardSidebar({ classSubjectId }: LeaderboardSidebarProps) {
    const [users, setUsers] = useState<LeaderboardUser[]>([]);
    const [myUserId, setMyUserId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                setLoading(true);
                const res = await fetch(`/api/leaderboard?classSubjectId=${classSubjectId}&scope=subject`);
                if (!res.ok) return;
                const data = await res.json();
                
                // Set Leaderboard
                setUsers((data.leaderboard || []).slice(0, 5));

                // Set Current User ID for comparison
                const currentUserData = data.currentUserData;
                if (currentUserData?.user?.id) {
                    setMyUserId(currentUserData.user.id);
                }

            } catch (err) {
                console.error("Failed to fetch sidebar data:", err);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [classSubjectId]);

    if (loading) {
        return (
            <div className="w-full lg:w-80 shrink-0 flex flex-col gap-8 animate-pulse">
                <div className="h-6 w-32 bg-muted rounded mb-3" />
                <div className="flex flex-col gap-2">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="h-14 w-full bg-muted/80 rounded-2xl border border-border"
                        />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="w-full lg:w-80 shrink-0 flex flex-col gap-8">
            <div>
                <h2 className="text-base font-bold text-foreground mb-3 mt-5 md:mt-0">Leaderboards</h2>
                <div className="flex flex-col gap-2">
                    {users.map((u, i) => {
                        const isMe = u.user?.id === myUserId;
                        const firstChar = u.user?.name?.[0] || "?";

                        return (
                            <div
                                key={u.user?.id || i}
                                className={cn(
                                    "flex items-center justify-between p-3 rounded-2xl border border-b-4 bg-card shadow-sm ",
                                    isMe
                                        ? "border-primary ring-2 ring-primary/20"
                                        : "border-border",
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-bold text-muted-foreground w-4 text-center">
                                        {u.rank || i + 1}.
                                    </span>
                                    <Avatar className="w-9 h-9 border border-border">
                                        <AvatarFallback className="bg-muted text-muted-foreground text-sm font-bold">
                                            {firstChar}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span
                                        className={cn(
                                            "text-sm font-bold truncate max-w-25",
                                            isMe ? "text-primary" : "text-foreground",
                                        )}
                                    >
                                        {u.user?.name}
                                    </span>
                                </div>
                                <div
                                    className={cn(
                                        "text-sm font-bold flex items-center gap-1.5",
                                        isMe ? "text-primary" : "text-chart-5",
                                    )}
                                >
                                    <FontAwesomeIcon icon={faBolt} className="w-3.5 h-3.5" />
                                    {u.total_xp}
                                </div>
                            </div>
                        );
                    })}
                    {users.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-4 italic">
                            No rankings yet for this cohort.
                        </p>
                    )}
                </div>
            </div>

        </div>
    );
}

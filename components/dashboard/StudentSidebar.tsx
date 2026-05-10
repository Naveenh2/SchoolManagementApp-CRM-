"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faChalkboardUser,
    faBookOpenReader,
    faCircleQuestion,
    faComments,
    faTrophy,
    faChartSimple
} from '@fortawesome/free-solid-svg-icons';

const NAV_ITEMS = [
    { name: 'Dashboard', href: '/student', icon: faChalkboardUser },
    { name: 'Learn', href: '/student/learn/subject', icon: faBookOpenReader, activePrefix: '/student/learn' },
    { name: 'Quizmaster', href: '/student/quizmaster', icon: faCircleQuestion },
    { name: 'Chat Hub', href: '/student/chat', icon: faComments },
    { name: 'Leaderboard', href: '/student/leaderboard', icon: faTrophy },
    { name: 'Analytics', href: '/student/analytics', icon: faChartSimple },
];

export function StudentSidebar() {
    const pathname = usePathname();

    return (
        <aside className="fixed left-0 top-16 bottom-0 w-64 bg-slate-50 border-r border-slate-200 p-4 flex flex-col gap-2 z-40">
            {NAV_ITEMS.map((item) => {
                const isActive = item.activePrefix
                    ? pathname?.startsWith(item.activePrefix)
                    : pathname === item.href;

                return (
                    <Link
                        key={item.name}
                        href={item.href}
                        className={cn(
                            "flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200",
                            isActive
                                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                    >
                        <FontAwesomeIcon
                            icon={item.icon}
                            className={cn("w-4 h-4", isActive ? "text-primary-foreground" : "text-muted-foreground")}
                        />
                        {item.name}
                    </Link>
                );
            })}
        </aside>
    );
}

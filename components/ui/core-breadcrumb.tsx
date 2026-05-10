import Link from 'next/link';
import { cn } from '@/lib/utils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';

export interface BreadcrumbProps {
    crumbs: { label: string; href: string }[];
    className?: string;
}

export function Breadcrumb({ crumbs, className }: BreadcrumbProps) {
    return (
        <nav className={cn("flex items-center gap-1.5 text-xs font-medium text-muted-foreground", className)}>
            {crumbs.map((crumb, i) => (
                <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <FontAwesomeIcon icon={faChevronRight} className="size-2 opacity-50" />}
                    {i < crumbs.length - 1 ? (
                        <Link href={crumb.href} className="transition-colors hover:text-foreground uppercase tracking-wider">
                            {crumb.label}
                        </Link>
                    ) : (
                        <span className="text-foreground uppercase tracking-wider">{crumb.label}</span>
                    )}
                </span>
            ))}
        </nav>
    );
}

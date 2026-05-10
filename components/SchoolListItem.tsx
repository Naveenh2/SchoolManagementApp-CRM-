"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";

type SchoolListItemProps = {
  school: {
    id: number;
    name: string;
    deleted_at?: Date | null;
    is_active: boolean;
  };
  deleteAction: (formData: FormData) => Promise<void> | void;
};

export default function SchoolListItem({ school, deleteAction }: SchoolListItemProps) {
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const params = useParams();
  const router = useRouter();

  const isActive = params.id === String(school.id);
  const isMatch = confirmText.trim().toLowerCase() === school.name.trim().toLowerCase();

  const daysLeft = school.deleted_at
    ? Math.max(
        0,
        100 -
          Math.floor(
            (new Date().getTime() - new Date(school.deleted_at).getTime()) / (1000 * 60 * 60 * 24),
          ),
      )
    : null;

  return (
    <>
      <div
        className={cn(
          "group relative flex items-center rounded-xl border transition-all",
          isActive
            ? "border-primary/20 bg-primary/10 shadow-sm"
            : "border-transparent hover:bg-muted",
        )}
      >
        <Link
          href={`/superadmin/schoolManagement/${school.id}`}
          className={cn(
            "flex flex-1 flex-col justify-center overflow-hidden p-3 text-sm font-medium no-underline transition-colors",
            isActive ? "font-semibold text-primary" : "text-foreground",
          )}
        >
          <span className="truncate">{school.name}</span>
          {daysLeft !== null && (
            <span className="mt-0.5 truncate text-xs font-normal text-destructive">
              Soft Deleted ({daysLeft} days left)
            </span>
          )}
        </Link>

        {/* Shadcn Dropdown Menu */}
        <div className="pr-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  isActive
                    ? "text-primary/70 hover:text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/superadmin/schoolManagement/${school.id}?edit=true`}>Edit</Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => setDeleteModalOpen(true)}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Shadcn Alert Dialog for Deletion */}
      <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete School</AlertDialogTitle>
            <AlertDialogDescription>
              This action is permanent and cannot be undone. All associated data for{" "}
              <strong>{school.name}</strong> will be lost.
              <br />
              <br />
              Please type <strong>{school.name}</strong> to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="py-2">
            <Input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={`Type "${school.name}"`}
              autoFocus
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmText("")}>Cancel</AlertDialogCancel>
            <form
              action={async (formData) => {
                await deleteAction(formData);
                if (isActive) {
                  router.push("/superadmin/schoolManagement");
                }
                setDeleteModalOpen(false);
                setConfirmText("");
              }}
            >
              <input type="hidden" name="id" value={school.id} />
              <Button
                type="submit"
                variant="destructive"
                disabled={!isMatch}
                className="w-full sm:w-auto"
              >
                Delete School
              </Button>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ChevronUp, MoreVertical } from "lucide-react";
import NewUserAlert from "@/components/admin/NewUserAlert";
import { createUser, type CreateUserState } from "@/features/admin/actions/admin.action";
import { useActionState, useState, useMemo, useCallback } from "react";
import DeleteUserAlert from "./DeleteUserAlert";
import { SearchBar } from "./SearchBar";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import UserEditDialog from "@/components/admin/UserEditDialog";
import ResetPasswordDialog from "@/components/admin/ResetPasswordDialog";

type User = {
  id: number;
  name: string | null;
  schoolId: number;
  role: string;
  loginId: string;
};

type SideNavProps = {
  users: User[];
  schoolId: number;
  adminName: string;
  adminRole: string;
};

const initialState: CreateUserState = {
  success: false,
  message: "",
  error: "",
  newId: undefined,
  name: "",
  role: "",
  password: "",
};

export function SideNav({ users, schoolId, adminName, adminRole }: SideNavProps) {
  const pathname = usePathname();
  const createUserWithSchool = createUser.bind(null, schoolId);
  const [state, formAction, isLoading] = useActionState(createUserWithSchool, initialState);
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [deleteUserState, setDeleteUserState] = useState<User | null>(null);
  const [menuUser, setMenuUser] = useState<User | null>(null);
  const [editUserState, setEditUserState] = useState<User | null>(null);
  const searchParams = useSearchParams();
  const searchQuery = searchParams ? searchParams.get("q") : "";
  const handleNewUserAlertUpdate = useCallback(() => {
    setOpen(false);
  }, []);

  const filteredUsers = useMemo(() => {
    if (searchQuery) {
      return users.filter(
        (user) =>
          user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.loginId.toString().includes(searchQuery),
      );
    }
    return users;
  }, [searchQuery, users]);

  return (
    <div className="flex bg-sidebar flex-col w-64 border-r border-sidebar-border h-full min-h-0 shrink-0 text-sidebar-foreground">
      <div className="p-4 border-b border-sidebar-border shrink-0">
        <p className="font-medium truncate text-sm" title={adminName}>
          {adminName}
        </p>
        <p className="text-xs text-muted-foreground capitalize">{adminRole}</p>
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        <SearchBar key={pathname} />
        <nav className="grid gap-1 px-2">
          {filteredUsers.length != 0 ? (
            filteredUsers.map((user) => {
              const userPath = `/admin/users/${user.id}`;
              const href = searchQuery
                ? `${userPath}?q=${encodeURIComponent(searchQuery)}`
                : userPath;
              const isActive = pathname === userPath;
              return (
                <div
                  key={user.id}
                  className={cn(
                    "flex items-center gap-2 group",
                    isActive &&
                      "border border-sidebar-ring rounded-md font-medium shadow-sm",
                  )}
                >
                  <Link href={href} className="flex-1">
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "w-full justify-start font-normal hover:bg-transparent",
                        isActive && "bg-transparent",
                      )}
                    >
                      {user.name || `User ${user.id}`}
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 cursor-pointer"
                    onClick={() => {
                      setMenuUser(user);
                    }}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              );
            })
          ) : (
            <p className="p-4 text-sm text-muted-foreground">No users found</p>
          )}
        </nav>
      </div>

      <NewUserAlert state={state} onUpdate={handleNewUserAlertUpdate} />

      {deleteUserState && (
        <DeleteUserAlert
          open={!!deleteUserState}
          setOpen={(open) => {
            if (!open) setDeleteUserState(null);
          }}
          user={deleteUserState}
        />
      )}

      {editUserState && (
        <UserEditDialog
          open={!!editUserState}
          setOpen={(open: boolean) => {
            if (!open) setEditUserState(null);
          }}
          user={editUserState}
          schoolId={schoolId}
        />
      )}

      {menuUser && (
        <AlertDialog
          open={!!menuUser}
          onOpenChange={(open) => {
            if (!open) setMenuUser(null);
          }}
        >
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Manage user</AlertDialogTitle>
              <AlertDialogDescription>
                Choose an action for
                <span className="font-semibold text-foreground">
                  {menuUser.name || `User ${menuUser.id}`}
                </span>
                .
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex flex-col gap-2 mt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setEditUserState(menuUser);
                  setMenuUser(null);
                }}
              >
                Edit
              </Button>
              <ResetPasswordDialog
                userId={menuUser.id}
                schoolId={schoolId}
                userName={menuUser.name || `User ${menuUser.id}`}
                onClose={() => setMenuUser(null)}
              />
              <Button
                variant="destructive"
                onClick={() => {
                  setDeleteUserState(menuUser);
                  setMenuUser(null);
                }}
              >
                Delete
              </Button>
              <Button variant="ghost" onClick={() => setMenuUser(null)}>
                Cancel
              </Button>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="mx-2 mb-4 w-[calc(100%-1rem)] justify-between">
            Actions
            <ChevronUp className="size-4 shrink-0 opacity-70" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-56">
          <DropdownMenuItem asChild>
            <Link href="/admin/content-tree">Content tree</Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpen(true)}>Create user</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setBulkOpen(true)}>Bulk user upload</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <form action={formAction}>
            <DialogHeader>
              <DialogTitle>Create User</DialogTitle>
              <DialogDescription>Add a new user to the system.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  Name
                </Label>
                <Input id="name" name="name" className="col-span-3" required />
                <Label htmlFor="loginId" className="text-right">
                  Login Id (optional)
                </Label>
                <Input
                  id="loginId"
                  name="loginId"
                  className="col-span-3"
                  pattern="^[A-Za-z0-9_-]*$"
                  title="Login ID must contain only letters and numbers"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="role" className="text-right">
                  Role
                </Label>
                <select
                  id="role"
                  name="role"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 col-span-3"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select role
                  </option>
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="principal">Principal</option>
                </select>
              </div>
            </div>
            {state.error && <p className="text-destructive text-sm mb-4">{state.error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Creating..." : "Create User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Bulk User Upload</DialogTitle>
            <DialogDescription>
              Download the Excel template, fill in user details (id, name, role), then upload it
              back. Only roles <strong>teacher</strong>, <strong>student</strong>, and
              <strong>principal</strong> are allowed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="mb-1 block text-sm font-medium">Step 1: Download template</Label>
              <Link
                href="/api/admin/bulk-user-upload"
                className="inline-flex items-center text-sm font-medium text-primary underline"
              >
                Download Excel template
              </Link>
            </div>
            <div>
              <Label htmlFor="bulk-file" className="mb-1 block text-sm font-medium">
                Step 2: Upload filled file
              </Label>
              <form
                method="POST"
                action="/api/admin/bulk-user-upload"
                encType="multipart/form-data"
                className="space-y-3"
              >
                <Input id="bulk-file" type="file" name="file" accept=".xlsx" required />
                <p className="text-xs text-muted-foreground">
                  The result file will be downloaded with generated
                  <span className="font-semibold">loginid</span>,
                  <span className="font-semibold">password</span>, and
                  <span className="font-semibold">comment</span> columns.
                </p>
                <DialogFooter>
                  <Button type="submit">Upload &amp; Generate</Button>
                </DialogFooter>
              </form>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

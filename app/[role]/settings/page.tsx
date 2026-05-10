import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Settings, User as UserIcon, CheckCircle2, Shield } from "lucide-react";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.userId || !session.user.schoolId) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.userId },
    include: {
      school: true,
    },
  });

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <p className="text-muted-foreground">Unable to load profile data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Account Settings
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Manage your profile details and account preferences.
          </p>
        </div>
    
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
        {/* Profile Card */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-4 pb-5 border-b border-border">
            <div className="w-16 h-16 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-2xl font-bold shadow-md">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">{user.name}</h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold font-mono bg-primary/10 text-primary ring-1 ring-primary/20 ring-inset mt-1 capitalize">
                {user.role}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 text-muted-foreground">
              <Shield className="w-4 h-4 shrink-0" />
              <span>Login ID:</span>
              <span className="font-semibold text-foreground bg-muted px-2 py-0.5 rounded font-mono text-xs">
                {user.login_id}
              </span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
              <span>Status:</span>
              <span className="font-semibold text-success">Active</span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <UserIcon className="w-4 h-4 shrink-0" />
              <span>School Name:</span>
              <span className="font-semibold text-foreground">{user.school.name}</span>
            </div>
          </div>
        </div>

        {/* Profile Form — read-only (server component; editing would need client form action) */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="border-b border-border p-5 flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-muted-foreground" />
              <h3 className="text-base font-bold text-foreground">Profile Information</h3>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                    Full Name
                  </label>
                  <input
                    type="text"
                    disabled
                    defaultValue={user.name}
                    className="bg-muted border border-border text-foreground text-sm rounded-lg w-full px-3 py-2.5 opacity-80 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    defaultValue={user.email ?? ""}
                    placeholder="Not set"
                    className="bg-muted border border-border text-foreground text-sm rounded-lg w-full px-3 py-2.5 opacity-80 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    disabled
                    defaultValue={user.mobile ?? ""}
                    placeholder="Not set"
                    className="bg-muted border border-border text-foreground text-sm rounded-lg w-full px-3 py-2.5 opacity-80 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                    Role
                  </label>
                  <input
                    type="text"
                    disabled
                    defaultValue={user.role}
                    className="bg-muted border border-border text-foreground text-sm rounded-lg w-full px-3 py-2.5 opacity-80 cursor-not-allowed capitalize"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Profile edits are managed by your school administrator. Contact them to update your details.
              </p>
            </div>
          </div>

          {/* Password Panel */}
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="border-b border-border p-5 flex items-center gap-2">
              <Settings className="w-5 h-5 text-muted-foreground" />
              <h3 className="text-base font-bold text-foreground">Password & Security</h3>
            </div>
            <div className="p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">Password</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Last changed — managed by your school.
                </p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-success/10 text-success border border-success/20">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Secure
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

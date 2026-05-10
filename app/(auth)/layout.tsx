import { getTenantFromDomain } from "@/lib/tenant-context";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const tenant = await getTenantFromDomain();
  const schoolName = tenant?.name || "Prepdha";
  const logoUrl = tenant?.logo_data_url ?? null;

  return (
    <div className="min-h-screen flex">
      {/* Left: Branding panel */}
      <div className="hidden lg:flex lg:w-[40%] min-h-screen relative overflow-hidden bg-primary">
        {/* Gradient overlay */}
        <div
          className="absolute inset-0 bg-linear-to-b from-primary via-primary to-[color-mix(in_srgb,var(--primary),black_22%)]"
          aria-hidden
        />
        {/* Decorative circles */}
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-primary-foreground/10" aria-hidden />
        <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-primary-foreground/10" aria-hidden />
        <div className="absolute top-20 left-20 w-24 h-24 rounded-full bg-primary-foreground/10" aria-hidden />
        <div className="absolute top-32 left-32 w-16 h-16 rounded-full bg-primary-foreground/10" aria-hidden />

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full px-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            {logoUrl ? (
              /* White-label school: show their logo + school name */
              <>
                <img
                  src={logoUrl}
                  alt={schoolName}
                  className="h-10 w-10 object-contain rounded-lg"
                />
                <span className="text-2xl font-bold text-primary-foreground">{schoolName}</span>
              </>
            ) : schoolName === "Prepdha" ? (
              <img
                src="/prepdha-logo.png"
                alt="Prepdha"
                className="h-10 w-auto object-contain brightness-0 invert"
              />
            ) : (
              <span className="text-2xl font-bold text-primary-foreground">{schoolName}</span>
            )}
          </div>
          <p className="text-sm font-semibold tracking-[0.2em] text-primary-foreground/90 uppercase mb-3">
            Empower your classroom
          </p>
          <p className="text-sm text-primary-foreground/80 max-w-xs leading-relaxed">
            Structured study materials, proven tools, real-time insights, AI-powered analysis, all
            in one place.
          </p>
        </div>
      </div>

      {/* Right: Form panel */}
      <div className="flex-1 min-h-screen flex items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-sm">
          {children}
        </div>
      </div>
    </div>
  );
}

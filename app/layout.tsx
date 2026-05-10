import "./globals.css";

import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { EventEmitter } from "events";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Toaster } from "react-hot-toast";
// import { Toaster } from "sonner";
// import { ContentHeader } from "@/components/ContentHeader";

// Increase EventEmitter listener limit to prevent memory leak warnings
EventEmitter.defaultMaxListeners = 20;

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
});

import { getTenantFromDomain } from "@/lib/tenant-context";
import { TypographyProvider } from "@/lib/contexts/typography/TypographyProvider";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenantFromDomain();

  const schoolName = tenant?.name || "Prepdha";
  const customFavicon = tenant?.favicon_url ?? null;

  let iconUrl: string | null = null;

  if (customFavicon) {
    iconUrl = customFavicon;
  } else if (schoolName !== "Prepdha") {
    // Generate an SVG data URL with the first letter for white-labeled schools without a specific favicon
    const initial = schoolName.charAt(0).toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#4f46e5" rx="20"/><text x="50" y="68" font-family="system-ui, -apple-system, sans-serif" font-size="60" font-weight="bold" fill="#ffffff" text-anchor="middle">${initial}</text></svg>`;
    iconUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  }

  // If iconUrl is null, Next.js automatically falls back to app/icon.png or app/favicon.ico for Prepdha.
  return {
    title: schoolName,
    description: "School login & dashboard",
    ...(iconUrl && {
      icons: {
        icon: iconUrl,
        shortcut: iconUrl,
        apple: iconUrl,
      },
    }),
  };
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${nunito.variable} custom-scrollbar ${nunito.className} antialiased`}>
        <QueryProvider>
          <AuthProvider>
            <ThemeProvider attribute="class" defaultTheme="light">
              <TypographyProvider>
                <main className="flex-1 bg-background">{children}</main>
                <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
                {/* <Toaster richColors position="bottom-right" /> */}
              </TypographyProvider>
            </ThemeProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

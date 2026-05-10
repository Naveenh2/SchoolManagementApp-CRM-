import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Browser } from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { logger } from "@/lib/logger";

const globalForPuppeteer = globalThis as unknown as {
  puppeteerBrowser: Browser | undefined;
};

let launchPromise: Promise<Browser> | null = null;

/** Paths to system Chrome/Chromium when PUPPETEER_SKIP_DOWNLOAD is used. */
const SYSTEM_CHROME_PATHS: Record<string, string[]> = {
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ],
  linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"],
  win32: [
    join(process.env["ProgramFiles"] ?? "C:\\Program Files", "Google\\Chrome\\Application\\chrome.exe"),
    join(process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)", "Google\\Chrome\\Application\\chrome.exe"),
    join(process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)", "Microsoft\\Edge\\Application\\msedge.exe"),
  ],
};

function getSystemChromePath(): string | undefined {
  const paths = SYSTEM_CHROME_PATHS[process.platform];
  if (!paths) return undefined;
  return paths.find((p) => existsSync(p));
}

/**
 * Returns a globally cached Puppeteer browser instance to drastically improve
 * performance for subsequent PDF generation requests by preventing constant
 * cold-starts of Chromium.
 */
async function getBrowser(): Promise<Browser> {
  if (globalForPuppeteer.puppeteerBrowser) {
    return globalForPuppeteer.puppeteerBrowser;
  }
  if (!launchPromise) {
    launchPromise = (async () => {
      // Sparticuz Chromium is an AWS Linux binary. On MacOS or Windows, we MUST use a local browser.
      // Additionally, Vercel standardizes NODE_ENV, but local builds might trigger "production"
      const isLocal = process.platform === "win32" || process.platform === "darwin" || process.env.NODE_ENV === "development";
      
      const executablePath = isLocal 
        ? getSystemChromePath() 
        : await chromium.executablePath();

      const browser = await puppeteer.launch({
        args: isLocal 
          ? ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] 
          : chromium.args,
        defaultViewport: chromium.defaultViewport,
        executablePath: executablePath || undefined,
        headless: chromium.headless,
      });

      globalForPuppeteer.puppeteerBrowser = browser;
      return browser;
    })();
  }
  return launchPromise;
}

/**
 * Renders the provided HTML string into a PDF and returns a Uint8Array.
 * Uses a recycled headless browser for efficiency.
 */
export async function generatePdfFromHtml(html: string): Promise<Uint8Array> {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    logger.info("[pdf-generator] Creating new page...");
    // Set viewport to A4 dimensions (approximately)
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });

    logger.info("[pdf-generator] Setting content...");
    // 'networkidle2' is more resilient than 'networkidle0'
    await page.setContent(html, { waitUntil: "networkidle2", timeout: 45000 });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "10mm",
        bottom: "14mm",
        left: "0",
        right: "0",
      },
      displayHeaderFooter: true,
      headerTemplate: `<div style="height: 0; visibility: hidden;"></div>`,
      footerTemplate: `
        <div style="
          width: 100%;
          padding: 0 40px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 8pt;
          font-family: 'Nunito', sans-serif;
          color: #94a3b8;
          border-top: 1px solid #e5e7eb;
          padding-top: 6px;
          box-sizing: border-box;
        ">
          <span style="font-weight: 500;">Revision Notes</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>`,
    });

    return new Uint8Array(pdfBuffer);
  } finally {
    // We explicitly only close the page; we keep the browser open for the next request.
    await page.close().catch((err) => logger.error({ err }, "Error closing page"));
  }
}

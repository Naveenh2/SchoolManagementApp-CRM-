/**
 * Verify which OpenAI vector store the app resolves to and whether it has files.
 * Also compares DB: published pages with vs without vector_file_id (indexing).
 *
 * Run from repo root (Node 20+):
 *   npx tsx --env-file=.env scripts/inspect-vector-store.ts
 * With class-subject filter (same as Dharani for a student enrolled in those IDs):
 *   npx tsx --env-file=.env scripts/inspect-vector-store.ts --class-subjects=1,2
 *
 * PowerShell if --env-file fails:
 *   Get-Content .env | ForEach-Object { if ($_ -match '^([^#=]+)=(.*)$') { [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim()) } }; npx tsx scripts/inspect-vector-store.ts
 */

import OpenAI from "openai";
import {
  resolveOpenAIVectorStoreName,
  VECTOR_STORE_NAME_DEV,
  VECTOR_STORE_NAME_PROD,
} from "@/lib/ai/vector-store-config";

async function printDbIndexingStats(): Promise<void> {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log("\nDatabase: skipped (DATABASE_URL not set).");
    return;
  }
  try {
    const { prisma } = await import("@/lib/prisma");
    const published = await prisma.page.count({ where: { is_published: true } });
    const indexed = await prisma.page.count({
      where: { is_published: true, vector_file_id: { not: null } },
    });
    console.log(
      `\nDatabase: ${indexed} published pages have vector_file_id / ${published} published total`,
    );
    if (published > 0 && indexed === 0) {
      console.log(
        "→ Nothing is indexed: publish (or republish) pages with OPENAI_API_KEY set so sync runs.",
      );
    } else if (indexed < published) {
      console.log(
        `→ ${published - indexed} published page(s) missing vector_file_id — republish those pages to fill the vector store.`,
      );
    }
    await prisma.$disconnect().catch(() => {});
  } catch (e) {
    console.log("\nDatabase: could not connect (check DATABASE_URL).", e instanceof Error ? e.message : e);
  }
}

async function main(): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    console.error("OPENAI_API_KEY is missing — cannot inspect OpenAI.");
    await printDbIndexingStats();
    process.exit(1);
  }

  const name = resolveOpenAIVectorStoreName();
  console.log("Resolved vector store name:", name);
  console.log("  (dev default:", VECTOR_STORE_NAME_DEV + ", prod default:", VECTOR_STORE_NAME_PROD + ")");
  console.log("Env: NODE_ENV =", process.env.NODE_ENV ?? "(unset)");
  console.log("Env: PREPDHA_VECTOR_STORE_MODE =", process.env.PREPDHA_VECTOR_STORE_MODE ?? "(unset)");
  console.log("Env: OPENAI_VECTOR_STORE_NAME =", process.env.OPENAI_VECTOR_STORE_NAME ?? "(unset)");

  const openai = new OpenAI({ apiKey });

  const stores = await openai.vectorStores.list({ limit: 100 });
  const store = stores.data.find((s) => s.name === name);

  if (!store) {
    console.log(
      `\nNo OpenAI vector store named "${name}" in the first 100 stores. Named stores:`,
    );
    stores.data.forEach((s) => console.log("  -", s.name, `(${s.id})`));
    console.log(
      "\n→ First sync/search will CREATE an empty store with that name until you publish content into it.",
    );
    await printDbIndexingStats();
    return;
  }

  console.log("\nOpenAI store id:", store.id);

  let filePage = await openai.vectorStores.files.list(store.id, { limit: 100 });
  let fileCount = filePage.data.length;
  while (filePage.hasNextPage()) {
    filePage = await filePage.getNextPage();
    fileCount += filePage.data.length;
  }
  console.log("Files attached to this store:", fileCount);

  if (fileCount === 0) {
    console.log(
      "→ Store exists but has no files — Dharani will always say “no matching material” until pages are synced here.",
    );
  } else {
    try {
      const probe = await (openai as any).vectorStores.search(store.id, {
        query: "equation formula",
        max_num_results: 5,
      });
      const raw = probe.data?.length ?? 0;
      console.log(`Probe search (no class_subject filter): ${raw} chunk(s) returned`);
      if (raw === 0) {
        console.log(
          "→ Files exist but search returned nothing (processing not done, or query/ranking).",
        );
      } else {
        console.log(
          "→ If Dharani still fails, likely class_subject_id on files does not match the student’s enrolled subjects.",
        );
      }

      const csArg = process.argv.find((a) => a.startsWith("--class-subjects="))?.split("=")[1];
      if (csArg) {
        const ids = csArg
          .split(",")
          .map((s) => parseInt(s.trim(), 10))
          .filter((n) => Number.isInteger(n));
        if (ids.length > 0) {
          const filters =
            ids.length === 1
              ? { type: "eq" as const, key: "class_subject_id", value: ids[0] }
              : {
                  type: "or" as const,
                  filters: ids.map((id) => ({
                    type: "eq" as const,
                    key: "class_subject_id",
                    value: id,
                  })),
                };
          const filtered = await (openai as any).vectorStores.search(store.id, {
            query: "equation formula",
            max_num_results: 5,
            filters,
          });
          const fh = filtered.data?.length ?? 0;
          console.log(
            `\nProbe with Dharani-like class_subject filter [${ids.join(", ")}]: ${fh} chunk(s)`,
          );
          if (fh === 0 && raw > 0) {
            console.log(
              "→ This student’s enrolled class_subject_id(s) do not match indexed books. Enroll them in the subject that owns the content, or fix book.class_subject_id in CMS.",
            );
          }
        }
      }
    } catch (e) {
      console.log("Probe search failed:", e instanceof Error ? e.message : e);
    }
  }

  await printDbIndexingStats();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

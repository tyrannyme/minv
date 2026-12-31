import { join } from "node:path";
import { run } from "../esbuild-extension-common.mts";

const srcDir = join(import.meta.dirname, "src");
await run(
  {
    platform: "node",
    entryPoints: { extension: join(srcDir, "extension.ts") },
    srcDir,
    outdir: join(import.meta.dirname, "dist"),
  },
  process.argv,
);

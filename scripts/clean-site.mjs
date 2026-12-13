// Removes the previous production build before every `npm run build`.
// (The local-preview drafts copy in source/articles/_drafts/ is left alone so a running
// preview keeps working; production builds ignore that folder completely.)
import { rmSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

const projectRoot = resolve(".");
const outputDirectory = resolve(projectRoot, "site");
if (dirname(outputDirectory) !== projectRoot || basename(outputDirectory) !== "site") {
  throw new Error("Refusing to clean an unexpected output directory.");
}
rmSync(outputDirectory, { recursive: true, force: true });

import { mkdir, copyFile, cp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
// Start clean so renamed or deleted files never linger in a deployment.
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['index.html', 'styles.css', 'robots.txt', 'sitemap.xml']) {
  await copyFile(new URL(name, root), new URL(name, output));
}
await cp(new URL('assets/', root), new URL('assets/', output), { recursive: true });
console.log(`Static site built: ${fileURLToPath(output)}`);

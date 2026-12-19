#!/usr/bin/env node
// A removed entrypoint import can still run through a retained feature's transitive imports.
// Trace the desktop module graph with the pinned checkout's own bundler, without writing a bundle.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { posix } from 'node:path';

const source = new URL('../.upstream/build/', import.meta.url);
const { build } = createRequire(new URL('build/package.json', source))('esbuild');
const { metafile: { inputs } } = await build({
  absWorkingDir: fileURLToPath(source),
  entryPoints: ['src/vs/workbench/workbench.desktop.main.ts'],
  bundle: true, format: 'esm', write: false, metafile: true, packages: 'external',
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  external: ['*.css', '*.svg', '*.png', '*.woff', '*.woff2', '*.ttf', '*.html'],
});

const strip = JSON.parse(readFileSync(new URL('../fork/strip.json', import.meta.url), 'utf8'));
const removed = Object.entries(strip).filter(([file]) => !file.startsWith('$')).flatMap(([file, imports]) =>
  imports.map(name => posix.join(posix.dirname(file), 'contrib', name.replace(/\.js$/, '.ts'))));
// Patches replace these contributions with just the services Minv needs.
removed.push(
  'src/vs/workbench/contrib/extensions/browser/extensions.contribution.ts',
  'src/vs/workbench/contrib/extensions/browser/extensionsViewlet.ts',
  'src/vs/workbench/contrib/chat/browser/agentSessions/agentSessions.contribution.ts',
  'src/vs/workbench/contrib/chat/electron-browser/chat.contribution.ts',
  'src/vs/workbench/contrib/testing/common/testingChatAgentTool.ts',
);
for (const file of removed.filter(file => inputs[file])) {
  const parents = Object.keys(inputs).filter(name => inputs[name].imports.some(edge => edge.path === file));
  console.error(`Removed contribution ${file} is still imported by ${parents.join(', ')}`);
  process.exitCode = 1;
}
console.log(`Checked ${removed.length} removed contributions across ${Object.keys(inputs).length} desktop modules.`);

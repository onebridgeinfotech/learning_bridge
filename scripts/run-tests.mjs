import { build } from 'esbuild';

const result = await build({
  entryPoints: ['src/test/run-all.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  logLevel: 'silent'
});

const code = result.outputFiles[0].text;
const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
await import(dataUrl);

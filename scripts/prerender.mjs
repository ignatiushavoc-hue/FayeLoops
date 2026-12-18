import { readFile, writeFile } from 'node:fs/promises';
import { createElement, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

// Render the same initial tree used by the client so the catalogue is available
// before JavaScript runs and search engines can read the page content.
const server = await createServer({
  server: { middlewareMode: true, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: 'custom',
});
try {
  const { App } = await server.ssrLoadModule('/src/App.tsx');
  const { AppErrorBoundary } = await server.ssrLoadModule('/src/AppErrorBoundary.tsx');
  const markup = renderToString(createElement(StrictMode, null,
    createElement(AppErrorBoundary, null, createElement(App))));
  const file = new URL('../dist/index.html', import.meta.url);
  const html = await readFile(file, 'utf8');
  const root = '<div id="root"></div>';
  if (!html.includes(root)) throw new Error('Storefront root was not found in the built HTML.');
  await writeFile(file, html.replace(root, '<div id="root">' + markup + '</div>'));
} finally {
  await server.close();
}

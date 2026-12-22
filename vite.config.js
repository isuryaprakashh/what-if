import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vite';

// Runs the api/ functions during local development, the way Vercel runs them online.
const localApi = {
  name: 'local-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (/^\/(feedback|admin)(\?|$)/.test(req.url)) req.url = req.url.replace(/^\/(feedback|admin)/, '/$1.html'); // like cleanUrls on Vercel
      const name = /^\/api\/([a-z]+)(?:\?|$)/.exec(req.url)?.[1];
      if (!name) return next();
      try {
        const mod = await server.ssrLoadModule(`/api/${name}.js`);
        let raw = '';
        for await (const chunk of req) { raw += chunk; if (raw.length > 200_000) throw new Error('Too large'); }
        req.body = raw ? JSON.parse(raw) : {};
        res.status = (code) => { res.statusCode = code; return res; };
        res.json = (data) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(data)); };
        await mod.default(req, res);
      } catch (e) { console.error('[api]', e.message); res.statusCode = 500; res.end('{"error":"Server error"}'); }
    });
  },
};

export default defineConfig(({ command }) => {
  if (command === 'serve') {
    let env = {}; try { env = parseEnv(readFileSync('.env.local', 'utf8')); } catch { /* no keys: the game uses its written lines */ }
    for (const k of Object.keys(env)) if (/^(GROQ|GEMINI|LLM|CLOUDFLARE|CF|SUPABASE|NEXT_PUBLIC_SUPABASE|ADMIN)_/.test(k)) process.env[k] = env[k];
  }
  return { plugins: [localApi], build: { chunkSizeWarningLimit: 1500, rollupOptions: { input: ['index.html', 'feedback.html', 'admin.html'] } } };
});

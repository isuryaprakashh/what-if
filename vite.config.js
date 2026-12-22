import { defineConfig, loadEnv } from 'vite';

// Runs the api/ functions during local development, the way Vercel runs them online.
const localApi = {
  name: 'local-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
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

export default defineConfig(({ mode, command }) => {
  if (command === 'serve') {
    const env = loadEnv(mode, process.cwd(), '');
    for (const k of Object.keys(env)) if (/^(GROQ|GEMINI|LLM)_/.test(k)) process.env[k] ??= env[k];
  }
  return { plugins: [localApi], build: { chunkSizeWarningLimit: 1500 } };
});

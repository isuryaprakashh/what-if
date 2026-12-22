// Talks to Supabase with the secret key, so only server code may use this file.
export async function db(path, options = {}) {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, ''); const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase is not set up');
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...options, signal: AbortSignal.timeout(8000),
    headers: { apikey: key, ...(key.startsWith('eyJ') && { authorization: `Bearer ${key}` }), 'content-type': 'application/json', ...options.headers },
  });
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  return res.status === 201 || res.status === 204 ? null : res.json();
}

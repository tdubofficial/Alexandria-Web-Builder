interface Env { DB: D1Database; CACHE_KV: KVNamespace }

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";

  // Rate limit: 5 submissions / 10 min / IP (KV TTL window)
  const key = `rl:contact:${ip}`;
  const count = parseInt((await env.CACHE_KV.get(key)) ?? "0", 10);
  if (count >= 5) return json({ error: "Too many submissions. Try again later." }, 429);
  await env.CACHE_KV.put(key, String(count + 1), { expirationTtl: 600 });

  let body: Record<string, string>;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }

  // Honeypot: silently accept, store nothing
  if (body.company_website) return json({ ok: true }, 200);

  const email = (body.email ?? "").trim();
  const message = (body.message ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "A valid email is required." }, 422);
  if (!message || message.length > 4000) return json({ error: "Message is required (max 4000 chars)." }, 422);

  await env.DB.prepare(
    "INSERT INTO form_submissions (id, form_id, user_email, payload_json) VALUES (?1, ?2, ?3, ?4)"
  ).bind(crypto.randomUUID(), body.form_id ?? "contact", email, JSON.stringify({ message })).run();

  return json({ ok: true }, 200);
};

const json = (data: unknown, status: number) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

// 모아둠 '나중에 볼 것': 저장한 링크의 페이지 제목을 찾아 줍니다.
// 브라우저는 다른 사이트의 내용을 직접 읽을 수 없어서 서버에서 대신 읽어요.
// 모아둠 관리자(app_admins)로 로그인한 사람만 쓸 수 있습니다.
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGIN = /^(https:\/\/moadum[a-z0-9-]*\.vercel\.app|http:\/\/localhost(:\d+)?)$/;
const MAX_BYTES = 400_000;

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ALLOWED_ORIGIN.test(origin) ? origin : "https://moadum-lime.vercel.app",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8" },
  });
}

// 사내망·로컬 주소는 읽지 않습니다.
function isPublicHttpUrl(raw: string): URL | null {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (!["http:", "https:"].includes(u.protocol)) return null;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return null;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) return null;
  if (h.includes(":") || h === "[::1]") return null;
  return u;
}

function decodeEntities(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}

function clean(t: string | null | undefined) {
  if (!t) return "";
  return decodeEntities(t).replace(/\s+/g, " ").trim().slice(0, 300);
}

function metaContent(html: string, key: string) {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, "i");
  return html.match(re1)?.[1] ?? html.match(re2)?.[1] ?? null;
}

async function readLimited(res: Response) {
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    size += value.length;
  }
  try { await reader.cancel(); } catch { /* 이미 닫힘 */ }
  const out = new Uint8Array(Math.min(size, MAX_BYTES));
  let at = 0;
  for (const c of chunks) {
    const part = c.subarray(0, Math.min(c.length, out.length - at));
    out.set(part, at);
    at += part.length;
    if (at >= out.length) break;
  }
  return out;
}

async function youtubeTitle(u: URL) {
  if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(u.hostname)) return "";
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u.href)}`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return "";
    const j = await r.json();
    return clean(j?.title);
  } catch { return ""; }
}

async function pageTitle(u: URL) {
  const res = await fetch(u.href, {
    redirect: "follow",
    signal: AbortSignal.timeout(7000),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; MoadumTitleBot/1.0; +https://moadum-lime.vercel.app)",
      "Accept": "text/html,application/xhtml+xml",
      "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.6",
    },
  });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !/html|xml/i.test(type)) return "";
  const bytes = await readLimited(res);
  let charset = type.match(/charset=([\w-]+)/i)?.[1]?.toLowerCase() ?? "";
  if (!charset) {
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4000));
    charset = head.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1]?.toLowerCase() ?? "utf-8";
  }
  let html: string;
  try { html = new TextDecoder(charset).decode(bytes); } catch { html = new TextDecoder("utf-8").decode(bytes); }
  return clean(metaContent(html, "og:title")) ||
    clean(metaContent(html, "twitter:title")) ||
    clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "POST만 받아요." }, 405, origin);

  // 관리자 확인
  const auth = req.headers.get("authorization") ?? "";
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: isAdmin, error } = await supabase.rpc("is_site_admin");
  if (error || isAdmin !== true) return json({ error: "관리자만 쓸 수 있어요." }, 403, origin);

  let url = "";
  try { url = String((await req.json())?.url ?? ""); } catch { /* 빈 요청 */ }
  const u = isPublicHttpUrl(url.trim());
  if (!u) return json({ title: "" }, 200, origin);

  let title = await youtubeTitle(u);
  if (!title) {
    try { title = await pageTitle(u); } catch { title = ""; }
  }
  // 로그인 화면 같은 의미 없는 제목은 버립니다.
  if (/^(instagram|facebook|login|log in|로그인|threads)$/i.test(title)) title = "";
  return json({ title }, 200, origin);
});

import { lookup } from "node:dns/promises";
import { isPrivateIp, robotsAllows } from "@/lib/importers/html";

/**
 * Marka kampanya sayfasından insert/katalog bilgisi çıkarır.
 * Regex tabanlıdır (ek bağımlılık yok). SSRF korumalı: yalnızca http(s), özel/yerel
 * IP'ler reddedilir, her yönlendirme yeniden doğrulanır, robots.txt'e uyulur.
 */
export type ScrapedInsert = {
  title: string | null;
  description: string | null;
  images: string[];
  discountRate: number | null;
};

const UA = "DampingVarBot/1.0 (+kampanya-vitrini)";
const MAX_BYTES = 1_500_000;
const KEYWORDS = /kampanya|indirim|insert|katalog|brosur|broşür|banner|campaign|catalog|catalogue|discount|promo|firsat|fırsat/i;

async function assertPublicHost(u: URL): Promise<void> {
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Yalnızca http(s) taranır.");
  const addrs = await lookup(u.hostname, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("Özel ağ adresi reddedildi.");
}

async function fetchText(start: URL, timeoutMs = 8000, kind: "html" | "text" = "html"): Promise<string> {
  let current = start;
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHost(current);
    const res = await fetch(current, {
      redirect: "manual",
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error("Yönlendirme hedefi yok.");
      current = new URL(loc, current);
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get("content-type") ?? "";
    if (kind === "html" && !/text\/html|application\/xhtml/i.test(type)) throw new Error("HTML değil.");
    const reader = res.body?.getReader();
    if (!reader) return "";
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (total < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.length;
    }
    reader.cancel().catch(() => undefined);
    return new TextDecoder("utf-8").decode(Buffer.concat(chunks));
  }
  throw new Error("Çok fazla yönlendirme.");
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)));
}

function meta(html: string, prop: string): string | null {
  for (const tag of html.slice(0, 400_000).match(/<meta\b[^>]*>/gi) ?? []) {
    const p = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    if (p !== prop) continue;
    const c = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1];
    if (c) return decodeEntities(c).trim().slice(0, 300);
  }
  return null;
}

function absolute(base: URL, v: string | undefined): string | null {
  if (!v) return null;
  try {
    const u = new URL(decodeEntities(v.trim()), base);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 600) : null;
  } catch {
    return null;
  }
}

/** Saf ayrıştırıcı (ağ erişimi yok) — test edilebilir. */
export function parseBrandInsertHtml(html: string, base: URL): ScrapedInsert {
  const titleTag = decodeEntities(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").trim().slice(0, 200);
  const title = meta(html, "og:title") ?? (titleTag || null);
  const description = meta(html, "og:description") ?? meta(html, "description");

  const images: string[] = [];
  const add = (u: string | null) => {
    if (u && !images.includes(u) && !/\.(svg|gif)(\?|$)/i.test(u) && !/sprite|icon|logo|pixel|tracking/i.test(u)) images.push(u);
  };
  const og = absolute(base, meta(html, "og:image") ?? undefined);
  add(og);

  for (const tag of html.slice(0, 900_000).match(/<img\b[^>]*>/gi) ?? []) {
    const attr = (n: string) => new RegExp(`${n}\\s*=\\s*["']([^"']+)["']`, "i").exec(tag)?.[1];
    const srcset = attr("data-srcset") ?? attr("srcset");
    const src = attr("data-src") ?? attr("data-lazy-src") ?? attr("src") ?? srcset?.split(",").pop()?.trim().split(/\s+/)[0];
    const url = absolute(base, src);
    if (!url) continue;
    const hay = `${url} ${attr("alt") ?? ""} ${attr("class") ?? ""} ${attr("title") ?? ""}`;
    if (KEYWORDS.test(hay)) add(url);
    if (images.length >= 12) break;
  }

  let discountRate: number | null = null;
  const text = `${title ?? ""} ${description ?? ""}`;
  const rates: number[] = [];
  for (const m of text.matchAll(/%\s?(\d{1,2})\b|\b(\d{1,2})\s?%/g)) {
    const n = Number(m[1] ?? m[2]);
    if (n >= 5 && n <= 90) rates.push(n);
  }
  if (rates.length) discountRate = Math.max(...rates);

  return { title, description, images: images.slice(0, 12), discountRate };
}

export async function scrapeBrandInsertPage(pageUrl: string): Promise<ScrapedInsert> {
  const url = new URL(pageUrl);
  await assertPublicHost(url);
  try {
    const robots = await fetchText(new URL("/robots.txt", url), 4000, "text").catch(() => "");
    if (robots && !robotsAllows(robots, url.pathname)) throw new Error("robots.txt bu sayfayı yasaklıyor.");
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("robots.txt")) throw e;
  }
  return parseBrandInsertHtml(await fetchText(url), url);
}

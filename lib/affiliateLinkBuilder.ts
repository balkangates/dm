/**
 * Affiliate ağı parametre dönüştürücü (saf fonksiyon, I/O yok).
 *
 * Öncelik sırası (lib/affiliate.ts buildOutboundUrl ile uyumlu):
 *  1) Hedef URL'de {click_id} / [CLICK_ID] yer tutucusu varsa doğrudan doldurulur.
 *  2) Ağ/fırsat düzeyinde tanımlı click parametresi (explicitParam) varsa o kullanılır.
 *  3) Bilinen ağ alan adına göre parametre adı seçilir.
 *  4) Aksi halde marka siteleri için click_id + utm_source eklenir.
 *
 * Ağ parametre adları ağ panelinizdeki "sub id" ayarıyla doğrulanmalıdır;
 * aşağıdaki eşleşmeler yaygın varsayılanlardır, kesin sözleşme değildir.
 */
const PARAM_RE = /^[A-Za-z0-9_-]{1,32}$/;

const HOST_PARAMS: { test: (host: string) => boolean; param: string }[] = [
  { test: (h) => h === "ad.admitad.com" || h.endsWith(".admitad.com") || h.endsWith("admitad.com"), param: "subid" },
  { test: (h) => h.includes("gelirortaklari"), param: "aff_sub" },
  { test: (h) => h.includes("reklamaction"), param: "sub_id1" },
  { test: (h) => h === "ty.gl" || h.endsWith("trendyol.com"), param: "utm_term" },
];

export function buildTrackedAffiliateUrl(rawTargetUrl: string, clickId: string, explicitParam?: string | null): string {
  if (rawTargetUrl.includes("{click_id}") || rawTargetUrl.includes("[CLICK_ID]")) {
    return rawTargetUrl
      .replaceAll("{click_id}", encodeURIComponent(clickId))
      .replaceAll("[CLICK_ID]", encodeURIComponent(clickId));
  }

  const url = new URL(rawTargetUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Geçersiz hedef URL şeması.");
  const host = url.hostname.toLowerCase();

  if (explicitParam && PARAM_RE.test(explicitParam)) {
    url.searchParams.set(explicitParam, clickId);
    return url.toString();
  }

  const known = HOST_PARAMS.find((h) => h.test(host));
  if (known) {
    url.searchParams.set(known.param, clickId);
  } else {
    url.searchParams.set("click_id", clickId);
    if (!url.searchParams.has("utm_source")) url.searchParams.set("utm_source", "dampingvar");
  }
  return url.toString();
}

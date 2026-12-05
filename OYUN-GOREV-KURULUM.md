# FAZ 13 — Oyun · Görev · İlçe yarışması · Hakediş (dm2 → dm1 portu)

## Kurulum
1. Supabase → SQL Editor: `supabase/migrations/20261205000001_oyun_gorev_yarisma_hakedis.sql` (tekrar çalıştırılabilir).
2. (İsteğe bağlı, demo) `supabase/optional/oyun_gorev_ornek.sql`.
3. `npm run typecheck && npm run build`

## Yeni yüzeyler
- Sayfalar: `/gorevler`, `/oyunlar`, `/ilceler-yarisiyor`, `/kazanclarim` (giriş gerekir) + ana sayfada `Arena` bölümü.
- API: `POST /api/tasks/[id]/complete`, `POST /api/games/[id]/join` (ikisi de RPC'ye gider).

## dm2'den bilinçli farklar
| dm2 | dm1 portu | Neden |
|---|---|---|
| Müşteri kendi siparişini `advance` ile "teslim edildi" yapabiliyordu | Puan, yalnızca işletme/admin siparişi `COMPLETED` yapınca trigger ile yazılır | Kendi kendine puan/iade üretilemesin |
| Görev tıklayınca otomatik onay | `verify_kind`: SELF / ORDER (tamamlanmış sipariş şart) / MANUAL (admin onayı) | Doğrulanmamış hakediş olmasın |
| `users.game_points` sayaç (oku-artır-yaz) | Bakiye = `earnings` toplamı | Yarış durumu ve sahte artış yok |
| %2 iade sabit kodlu, otomatik onaylı | `scoring_rules.order_cashback_bp` (varsayılan 0 = kapalı), `CASH` + `PENDING` | Finansal sınır; puan ≠ para |
| Drizzle + özel oturum + serial id | Supabase Auth + RLS + uuid + `dv_*` RPC | dm1 mimarisi |
| Marka/şube/tedarik/kurye modeli | Taşınmadı (dm1'de `businesses`/`orders` var) | Çakışma ve çift kayıt olmasın |

## Admin
Oyun/görev/yarışma/kural satırlarını şimdilik Supabase panelinden (veya admin RLS ile) ekleyin; MANUAL görev onayı için `dv_admin_review_task(completion_id, true|false)`. Admin arayüzü bu fazda yok.

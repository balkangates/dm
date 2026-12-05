-- ÖRNEK içerik (demo). Canlıya almadan önce kendi oyun/görev/yarışmalarınızla değiştirin.
insert into public.district_competitions (title, type, prize) values ('Haftanın ilçesi', 'weekly', 'Örnek ödül')
on conflict do nothing;
insert into public.games (slug, name, description, reward_points) values
  ('carsi-kasifi', 'Çarşı Kaşifi', 'Çarşıda üç farklı mağazaya göz at.', 30)
on conflict (slug) do nothing;
insert into public.tasks (title, description, type, verify_kind, reward_points) values
  ('Bir mağazayı keşfet', 'Çarşıdan bir mağazaya gir ve menüsüne bak.', 'DISCOVERY', 'SELF', 10),
  ('İlk siparişini tamamla', 'Bir siparişin işletme tarafından tamamlandı olarak işaretlenmesi gerekir.', 'DAILY', 'ORDER', 40);

alter table public.seller_profiles
  add column if not exists etrust_url text,
  add column if not exists website_url text,
  add column if not exists instagram_url text,
  add column if not exists whatsapp_url text,
  add column if not exists public_email text,
  add column if not exists shop_address text,
  add column if not exists opening_hours text,
  add column if not exists shop_lat double precision,
  add column if not exists shop_lng double precision;

alter table public.seller_profiles
  add constraint seller_profiles_shop_lat_check
    check (shop_lat is null or shop_lat between -90 and 90),
  add constraint seller_profiles_shop_lng_check
    check (shop_lng is null or shop_lng between -180 and 180),
  add constraint seller_profiles_shop_coordinates_pair_check
    check ((shop_lat is null) = (shop_lng is null));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seller-assets', 'seller-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public seller assets are readable"
on storage.objects for select
using (bucket_id = 'seller-assets');

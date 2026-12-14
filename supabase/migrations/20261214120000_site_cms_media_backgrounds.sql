-- Website CMS only (web, never the mobile app). Additive: no row is overwritten.
alter table public.site_pages
  add column if not exists background_style text not null default '';

alter table public.site_blocks
  add column if not exists media_url text not null default '',
  add column if not exists media_alt text not null default '',
  add column if not exists background_style text not null default '';

alter table public.site_blocks drop constraint if exists site_blocks_block_type_check;
alter table public.site_blocks
  add constraint site_blocks_block_type_check
  check (block_type = any (array['header','text','button','media','section']));

-- normalizeSlug() keeps underscores, so the slug check accepts them too.
alter table public.site_pages drop constraint if exists site_pages_slug_check;
alter table public.site_pages
  add constraint site_pages_slug_check check (slug ~ '^/[a-z0-9/_-]*$');

-- Blocks follow a renamed page slug instead of blocking the rename.
alter table public.site_blocks drop constraint if exists site_blocks_page_slug_fkey;
alter table public.site_blocks
  add constraint site_blocks_page_slug_fkey
  foreign key (page_slug) references public.site_pages(slug)
  on delete cascade on update cascade;

-- Private editorial media can be seeded through the dashboard if direct bucket upload is unavailable.
begin;
create table if not exists public.avvento_media (
 edition int not null, day int not null, key text not null,
 payload text not null check(length(payload) <= 1500000),
 primary key(edition,day,key),
 foreign key(edition,day,key) references public.avvento_assets(edition,day,key) on delete cascade
);
alter table public.avvento_media enable row level security;
revoke all on public.avvento_media from public,anon,authenticated;
grant select,insert,update,delete on public.avvento_media to service_role;
commit;

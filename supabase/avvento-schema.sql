-- Additive schema only. Review and apply to the existing FerroViaLibera project.
-- No future content belongs in this PUBLIC Git repository. Seed it privately.
begin;
create table if not exists public.avvento_participants (
 user_id uuid not null references auth.users(id) on delete cascade,
 edition int not null check(edition between 2026 and 2100),
 name text not null check(char_length(name) between 1 and 60),
 ticket_id uuid not null default gen_random_uuid() unique,
 created_at timestamptz not null default now(),
 completed_at timestamptz, diploma_generated_at timestamptz,
 reminders boolean not null default false, news boolean not null default false,
 preferences_updated_at timestamptz not null default now(),
 privacy_version text not null,
 primary key(user_id,edition)
);
create table if not exists public.avvento_visits (
 user_id uuid not null, edition int not null, day int not null check(day between 1 and 24),
 opened_at timestamptz not null default now(), primary key(user_id,edition,day),
 foreign key(user_id,edition) references public.avvento_participants(user_id,edition) on delete cascade
);
create table if not exists public.avvento_games (
 user_id uuid not null, edition int not null, day int not null check(day between 1 and 24),
 state jsonb not null default '{}', completed boolean not null default false, score int,
 version int not null default 1, primary key(user_id,edition,day),
 foreign key(user_id,edition) references public.avvento_participants(user_id,edition) on delete cascade
);
create table if not exists public.avvento_content (
 edition int not null, day int not null check(day between 1 and 24),
 content jsonb not null, ready boolean not null default false,
 updated_at timestamptz not null default now(),primary key(edition,day)
);
create table if not exists public.avvento_assets (
 edition int not null, day int not null check(day between 1 and 24),
 key text not null check(key ~ '^[a-z0-9-]{1,60}$'),path text not null,
 mime text not null check(mime in ('image/jpeg','image/png','image/webp')),
 primary key(edition,day,key)
);
create table if not exists public.avvento_activity (
 user_id uuid not null,edition int not null,day date not null,
 primary key(user_id,edition,day),
 foreign key(user_id,edition) references public.avvento_participants(user_id,edition) on delete cascade
);
create table if not exists public.avvento_rate_limits(key text primary key,window_start timestamptz not null,requests int not null);
create table if not exists public.avvento_email_deliveries (
 user_id uuid not null,edition int not null,day int not null check(day between 1 and 24),
 status text not null check(status in ('pending','sent','failed')),sent_at timestamptz,
 primary key(user_id,edition,day),
 foreign key(user_id,edition) references public.avvento_participants(user_id,edition) on delete cascade
);
-- All writes and reads go through the Next.js server, with verified user ownership.
-- Deny direct REST/GraphQL access, including authenticated users.
do $$ declare t text; begin
 foreach t in array array['avvento_participants','avvento_visits','avvento_games','avvento_content','avvento_assets','avvento_activity','avvento_rate_limits','avvento_email_deliveries'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
create or replace function public.avvento_rate_limit(p_key text,p_limit int) returns boolean
language plpgsql security invoker set search_path='' as $$
declare n int;begin
 delete from public.avvento_rate_limits where window_start<now()-interval '1 day';
 insert into public.avvento_rate_limits as r(key,window_start,requests) values(p_key,now(),1)
 on conflict(key) do update set
 requests=case when r.window_start<now()-interval '10 minutes' then 1 else r.requests+1 end,
 window_start=case when r.window_start<now()-interval '10 minutes' then now() else r.window_start end
 returning requests into n;return n<=p_limit;end;$$;
revoke all on function public.avvento_rate_limit(text,int) from public,anon,authenticated;
grant execute on function public.avvento_rate_limit(text,int) to service_role;
create or replace function public.avvento_stats(p_edition int) returns jsonb
language sql security invoker set search_path='' as $$
 select jsonb_build_object(
 'participants',(select count(*) from public.avvento_participants where edition=p_edition),
 'registrations',(select coalesce(jsonb_agg(x),'[]') from (select (created_at at time zone 'Europe/Rome')::date as day,count(*) from public.avvento_participants where edition=p_edition group by 1 order by 1) x),
 'active',(select coalesce(jsonb_agg(x),'[]') from (select day,count(*) from public.avvento_activity where edition=p_edition group by day order by day) x),
 'openings',(select coalesce(jsonb_agg(x),'[]') from (select day,count(*) from public.avvento_visits where edition=p_edition group by day order by day) x),
 'averageCompletion',(select coalesce(100.0*(select count(*) from public.avvento_visits where edition=p_edition)/nullif(24*count(*),0),0) from public.avvento_participants where edition=p_edition),
 'completed',(select count(*) from public.avvento_participants where edition=p_edition and completed_at is not null),
 'diplomas',(select count(*) from public.avvento_participants where edition=p_edition and diploma_generated_at is not null),
 'reminders',(select count(*) from public.avvento_participants where edition=p_edition and reminders),
 'news',(select count(*) from public.avvento_participants where edition=p_edition and news),
 'games',(select coalesce(jsonb_agg(x),'[]') from (select day,count(*),count(*) filter(where completed) as completed from public.avvento_games where edition=p_edition group by day order by count(*) desc) x),
 'badges',(select jsonb_agg(jsonb_build_object('threshold',b.n,'count',(select count(*) from (select user_id,count(*) as c from public.avvento_visits where edition=p_edition group by user_id) v where v.c>=b.n))) from unnest(array[1,5,10,15,20,24]) b(n))
 );$$;
revoke all on function public.avvento_stats(int) from public,anon,authenticated;
grant execute on function public.avvento_stats(int) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avvento-private','avvento-private',false,8388608,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;

-- Protect against generic bucket policies added for other parts of the site.
drop policy if exists avvento_private_bucket_guard on storage.objects;
create policy avvento_private_bucket_guard on storage.objects as restrictive
 for all to anon,authenticated
 using (bucket_id <> 'avvento-private') with check (bucket_id <> 'avvento-private');
do $$ begin
 if not exists (select 1 from storage.buckets where id='avvento-private' and not public) then
 raise exception 'Avvento requires a private storage bucket';
 end if;
end $$;

-- Conservative daily OTP budget, atomically reserved before calling the mail provider.
create or replace function public.avvento_reserve_email(p_limit int) returns boolean
language plpgsql security invoker set search_path='' as $$
declare n int;begin
 if p_limit<1 then return false;end if;
 insert into public.avvento_rate_limits as r(key,window_start,requests)
 values('otp-budget-'||(now() at time zone 'UTC')::date,now(),1)
 on conflict(key) do update set requests=r.requests+1 returning requests into n;
 return n<=p_limit;end;$$;
revoke all on function public.avvento_reserve_email(int) from public,anon,authenticated;
grant execute on function public.avvento_reserve_email(int) to service_role;

create table if not exists public.avvento_consent_events (
 id uuid primary key default gen_random_uuid(),user_id uuid not null,edition int not null,
 preference text not null check(preference in ('reminders','news')),enabled boolean not null,
 privacy_version text not null,changed_at timestamptz not null default now(),
 foreign key(user_id,edition) references public.avvento_participants(user_id,edition) on delete cascade
);
alter table public.avvento_consent_events enable row level security;
revoke all on public.avvento_consent_events from anon,authenticated;
grant all on public.avvento_consent_events to service_role;
create or replace function public.avvento_record_preferences() returns trigger
language plpgsql security invoker set search_path='' as $$ begin
 if TG_OP='INSERT' then
 insert into public.avvento_consent_events(user_id,edition,preference,enabled,privacy_version)
 values(new.user_id,new.edition,'reminders',new.reminders,new.privacy_version),(new.user_id,new.edition,'news',new.news,new.privacy_version);
 else
 if new.reminders is distinct from old.reminders then
 insert into public.avvento_consent_events(user_id,edition,preference,enabled,privacy_version) values(new.user_id,new.edition,'reminders',new.reminders,new.privacy_version);end if;
 if new.news is distinct from old.news then
 insert into public.avvento_consent_events(user_id,edition,preference,enabled,privacy_version) values(new.user_id,new.edition,'news',new.news,new.privacy_version);end if;
 end if;return new;end;$$;
revoke all on function public.avvento_record_preferences() from public,anon,authenticated;
grant execute on function public.avvento_record_preferences() to service_role;
drop trigger if exists avvento_preferences_history on public.avvento_participants;
create trigger avvento_preferences_history after insert or update on public.avvento_participants
for each row execute function public.avvento_record_preferences();

commit;

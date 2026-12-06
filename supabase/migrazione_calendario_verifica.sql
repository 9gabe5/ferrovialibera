begin;
create table public.calendario_2027_verifiche (
  id uuid primary key,
  dati jsonb not null,
  token_hash text not null,
  creata_il timestamptz not null default now(),
  scade_il timestamptz not null default (now() + interval '30 minutes'),
  confermata_il timestamptz,
  annullata boolean not null default false
);
alter table public.calendario_2027_verifiche enable row level security;
revoke all on public.calendario_2027_verifiche from public, anon, authenticated;
grant select,insert,update on public.calendario_2027_verifiche to service_role;
alter table public.calendario_2027_richieste
  add column if not exists consegnato boolean not null default false,
  add column if not exists sospetto boolean not null default false;

create function public.calendario_2027_conferma(p_id uuid,p_hash text)
returns public.calendario_2027_richieste language plpgsql security definer set search_path='' as $$
declare
  verifica public.calendario_2027_verifiche;
  ordine public.calendario_2027_richieste;
  d jsonb;
begin
  select * into verifica from public.calendario_2027_verifiche where id=p_id for update;
  if not found or verifica.token_hash is distinct from p_hash or verifica.scade_il <= clock_timestamp()
     or verifica.annullata then raise exception 'verifica_non_valida'; end if;
  if verifica.confermata_il is not null then raise exception 'gia_confermata'; end if;
  if exists (select 1 from public.calendario_2027_richieste where id=p_id) then
    raise exception 'verifica_non_valida';
  end if;
  d := verifica.dati;
  perform 1 from public.calendario_2027_disponibilita where id for update;
  if d->>'p_modalita' <> 'preventivo' and (
    (d->>'p_a3')::int + (d->>'p_a5')::int + (
      select coalesce(sum(a3+a5),0) from public.calendario_2027_richieste
      where lower(email)=lower(d->>'p_email') and not annullato and modalita <> 'preventivo'
    ) > 5
  ) then raise exception 'limite_copie'; end if;
  select * into ordine from public.calendario_2027_registra(p_id,(d->>'p_a3')::int,(d->>'p_a5')::int,
    d->>'p_nome',d->>'p_email',nullif(d->'p_indirizzo','null'::jsonb),d->>'p_modalita',(d->>'p_totale')::int);
  if ordine.annullato then raise exception 'verifica_non_valida'; end if;
  update public.calendario_2027_verifiche set confermata_il=clock_timestamp() where id=p_id;
  return ordine;
end; $$;
revoke all on function public.calendario_2027_conferma(uuid,text) from public,anon,authenticated;
grant execute on function public.calendario_2027_conferma(uuid,text) to service_role;
-- Il vecchio endpoint non può più impegnare stock nella fase di transizione.
revoke execute on function public.calendario_2027_registra(uuid,integer,integer,text,text,jsonb,text,integer) from service_role;
commit;

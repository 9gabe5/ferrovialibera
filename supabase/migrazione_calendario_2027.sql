begin;

create table public.calendario_2027_disponibilita (
  id boolean primary key default true check (id),
  a3 integer check (a3 between 0 and 50),
  a5 integer check (a5 between 0 and 50)
);
insert into public.calendario_2027_disponibilita (id) values (true);

create table public.calendario_2027_richieste (
  id uuid primary key,
  creata_il timestamptz not null default now(),
  a3 integer not null check (a3 between 0 and 50),
  a5 integer not null check (a5 between 0 and 50),
  nome text not null,
  email text not null,
  indirizzo jsonb,
  modalita text not null check (modalita in ('roma', 'spedizione', 'preventivo')),
  totale integer,
  annullato boolean not null default false,
  email_cliente boolean not null default false,
  email_associazione boolean not null default false,
  check (a3 + a5 > 0),
  check ((modalita in ('roma', 'preventivo') and indirizzo is null)
    or (modalita = 'spedizione' and jsonb_typeof(indirizzo) = 'object' and indirizzo is not null)),
  check ((modalita = 'preventivo' and totale is null)
    or (modalita <> 'preventivo' and totale is not null))
);

alter table public.calendario_2027_disponibilita enable row level security;
alter table public.calendario_2027_richieste enable row level security;
revoke all on public.calendario_2027_disponibilita, public.calendario_2027_richieste from public, anon, authenticated;
grant select, update on public.calendario_2027_disponibilita to service_role;
grant select, insert, update on public.calendario_2027_richieste to service_role;

create function public.calendario_2027_registra(
  p_id uuid, p_a3 integer, p_a5 integer, p_nome text, p_email text,
  p_indirizzo jsonb, p_modalita text, p_totale integer
) returns public.calendario_2027_richieste
language plpgsql security invoker set search_path = ''
as $$
declare
  richieste public.calendario_2027_richieste;
  stock public.calendario_2027_disponibilita;
begin
  select * into strict stock from public.calendario_2027_disponibilita where id for update;
  select * into richieste from public.calendario_2027_richieste where id = p_id;
  if found then
    if (richieste.a3, richieste.a5, richieste.nome, richieste.email, richieste.indirizzo, richieste.modalita, richieste.totale)
       is distinct from (p_a3, p_a5, p_nome, p_email, p_indirizzo, p_modalita, p_totale) then
      raise exception using errcode = 'P0001', message = 'richiesta_diversa';
    end if;
    return richieste;
  end if;
  if stock.a3 is null or stock.a5 is null then
    raise exception using errcode = 'P0001', message = 'preordini_chiusi';
  end if;
  if p_a3 > stock.a3 or p_a5 > stock.a5 then
    raise exception using errcode = 'P0001', message = 'disponibilita_insufficiente';
  end if;
  if p_modalita <> 'preventivo' then
    update public.calendario_2027_disponibilita set a3 = a3 - p_a3, a5 = a5 - p_a5 where id;
  end if;
  insert into public.calendario_2027_richieste (id, a3, a5, nome, email, indirizzo, modalita, totale)
    values (p_id, p_a3, p_a5, p_nome, p_email, p_indirizzo, p_modalita, p_totale)
    returning * into richieste;
  return richieste;
end;
$$;
revoke execute on function public.calendario_2027_registra(uuid, integer, integer, text, text, jsonb, text, integer)
  from public, anon, authenticated;
grant execute on function public.calendario_2027_registra(uuid, integer, integer, text, text, jsonb, text, integer)
  to service_role;

create function public.calendario_2027_annulla(p_id uuid) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  richiesta public.calendario_2027_richieste;
begin
  perform 1 from public.calendario_2027_disponibilita where id for update;
  update public.calendario_2027_richieste set annullato = true where id = p_id and not annullato
    returning * into richiesta;
  if not found then return false; end if;
  if richiesta.modalita <> 'preventivo' then
    update public.calendario_2027_disponibilita set a3 = a3 + richiesta.a3, a5 = a5 + richiesta.a5 where id;
  end if;
  return true;
end;
$$;
revoke execute on function public.calendario_2027_annulla(uuid) from public, anon, authenticated;
grant execute on function public.calendario_2027_annulla(uuid) to service_role;
commit;

-- ============================================================================
-- Adopta una Mascotita · Tehuacán (Hub Ciudadano de Bienestar Animal)
-- Blueprint SQL DDL + RLS + Triggers (Fase 1 -> Fase 3)
-- Estándares: Supabase Postgres Best Practices (ADR-002, ADR-003, ADR-004, ADR-008, ADR-009, ADR-010)
-- ============================================================================

create schema if not exists private;

-- ----------------------------------------------------------------------------
-- 1. Membresías y helpers de seguridad en esquema private (no expuesto en API)
-- ----------------------------------------------------------------------------
create table if not exists public.hub_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('founder_admin', 'moderator', 'map_editor')),
  created_at timestamptz not null default now()
);

alter table public.hub_admins enable row level security;

create table if not exists public.organizations (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  org_type text not null check (
    org_type in ('shelter', 'vet_clinic', 'sponsor', 'university', 'association', 'public_facility')
  ),
  verification_status text not null default 'open_invite' check (
    verification_status in ('public_directory', 'open_invite', 'verified_partner')
  ),
  public_zone text not null,
  -- Privacidad física (ADR-008/009): solo entidades no-refugio pueden tener dirección/pin público
  public_address text,
  public_lat numeric(9,6),
  public_lng numeric(9,6),
  capacity_status text not null default 'na' check (capacity_status in ('green', 'yellow', 'red', 'na')),
  vet_sponsor_tier text not null default 'none' check (
    vet_sponsor_tier in ('none', 'tier1_consult', 'tier2_vaccines', 'tier3_surgery')
  ),
  sponsor_tier text not null default 'none' check (
    sponsor_tier in ('none', 'tier1_corporate', 'tier2_anchor', 'tier3_local')
  ),
  adult_adoption_bonus boolean not null default false,
  emergency_24h boolean not null default false,
  urgent_needs text[] not null default '{}',
  public_url text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint organizations_no_shelter_exact_geo check (
    org_type <> 'shelter' or (public_address is null and public_lat is null and public_lng is null)
  )
);

create index if not exists organizations_type_status_idx
  on public.organizations (org_type, verification_status);

alter table public.organizations enable row level security;

create table if not exists public.organization_members (
  id bigint generated always as identity primary key,
  organization_id bigint not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  member_role text not null check (member_role in ('owner', 'coordinator', 'vet_verifier')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index if not exists organization_members_org_id_idx on public.organization_members (organization_id);
create index if not exists organization_members_user_id_idx on public.organization_members (user_id);

alter table public.organization_members enable row level security;

-- Contacto privado separado para proteger refugios contra abandonos en puerta
create table if not exists public.organization_private_contacts (
  id bigint generated always as identity primary key,
  organization_id bigint not null unique references public.organizations (id) on delete cascade,
  responsible_name text not null,
  private_contact text not null,
  internal_notes text,
  updated_at timestamptz not null default now()
);

alter table public.organization_private_contacts enable row level security;

-- Helper functions en esquema private con search_path vacío y revocación de permisos
create or replace function private.is_hub_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.hub_admins
    where user_id = (select auth.uid())
  );
$$;

create or replace function private.is_org_member(target_org_id bigint)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members
    where organization_id = target_org_id
      and user_id = (select auth.uid())
  );
$$;

revoke execute on function private.is_hub_admin() from public, anon, authenticated, service_role;
revoke execute on function private.is_org_member(bigint) from public, anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. Mascotas (Anti-Sesgo de Edad + Parejas + Moderación)
-- ----------------------------------------------------------------------------
create table if not exists public.pets (
  id bigint generated always as identity primary key,
  slug text not null unique,
  organization_id bigint references public.organizations (id) on delete set null,
  name text not null,
  species text not null check (species in ('dog', 'cat')),
  sex text not null check (sex in ('female', 'male', 'pair')),
  life_stage text not null check (life_stage in ('young', 'adult', 'senior')),
  is_bonded_pair boolean not null default false,
  is_special_needs boolean not null default false,
  special_needs_routine text,
  is_sterilized boolean not null default false,
  is_vaccinated boolean not null default false,
  status text not null default 'available' check (status in ('available', 'in_process', 'adopted')),
  moderation_status text not null default 'pending' check (moderation_status in ('pending', 'approved', 'archived')),
  vibe_tags text[] not null default '{}',
  adult_superpowers text[] not null default '{}',
  story text not null,
  public_zone text not null,
  photo_url text not null,
  video_reel_url text,
  eligible_for_sleepover boolean not null default false,
  listed_at timestamptz not null default now(),
  adopted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists pets_organization_id_idx on public.pets (organization_id);
create index if not exists pets_vibe_tags_gin_idx on public.pets using gin (vibe_tags);
create index if not exists pets_public_available_idx
  on public.pets (listed_at asc)
  where status = 'available' and moderation_status = 'approved';

alter table public.pets enable row level security;

-- ----------------------------------------------------------------------------
-- 3. Pre-Solicitudes y Hogares Temporales (Zero-INE Storage, LFPDPPP 2025/SABG)
-- ----------------------------------------------------------------------------
create table if not exists public.adoption_inquiries (
  id bigint generated always as identity primary key,
  pet_id bigint not null references public.pets (id) on delete cascade,
  applicant_name text not null,
  contact_channel text not null check (contact_channel in ('whatsapp', 'instagram_dm')),
  contact_handle_or_phone text not null,
  housing_type text not null check (housing_type in ('apartment', 'house_fenced', 'house_open')),
  hours_away smallint not null check (hours_away between 0 and 24),
  household_agreed boolean not null default true,
  accepted_five_rules boolean not null check (accepted_five_rules = true),
  accepted_privacy_notice boolean not null check (accepted_privacy_notice = true),
  ref_handle text,
  status text not null default 'new' check (status in ('new', 'reviewed', 'handoff', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists adoption_inquiries_pet_id_idx on public.adoption_inquiries (pet_id);
create index if not exists adoption_inquiries_status_idx on public.adoption_inquiries (status, created_at desc);

alter table public.adoption_inquiries enable row level security;

create table if not exists public.foster_applications (
  id bigint generated always as identity primary key,
  applicant_name text not null,
  contact_channel text not null check (contact_channel in ('whatsapp', 'instagram_dm')),
  contact_handle_or_phone text not null,
  public_zone text not null,
  foster_mode text not null check (foster_mode in ('standard_weeks', 'weekend_sleepover', 'day_outing')),
  accepted_species text not null check (accepted_species in ('dog', 'cat', 'both')),
  weeks_available smallint check (weeks_available between 0 and 52),
  accepted_privacy_notice boolean not null check (accepted_privacy_notice = true),
  status text not null default 'pending' check (status in ('pending', 'verified', 'active', 'inactive')),
  created_at timestamptz not null default now()
);

create index if not exists foster_applications_status_idx on public.foster_applications (status, foster_mode);

alter table public.foster_applications enable row level security;

-- ----------------------------------------------------------------------------
-- 4. Fondos Cero Custodia (SAT) y Vales con Doble Estado Anti-Fraude
-- ----------------------------------------------------------------------------
create table if not exists public.funding_causes (
  id bigint generated always as identity primary key,
  slug text not null unique,
  pet_id bigint references public.pets (id) on delete set null,
  provider_org_id bigint not null references public.organizations (id) on delete restrict,
  title text not null,
  cause_type text not null check (cause_type in ('sterilization', 'food_foster', 'vet_care', 'community_cer')),
  -- Prohibición estructural de cuentas bancarias personales (ADR-003)
  funding_channel text not null check (funding_channel in ('vet_voucher', 'in_kind_store', 'authorized_ac')),
  locality_name text not null default 'Tehuacán Centro',
  target_amount_mxn numeric(10,2) not null check (target_amount_mxn > 0),
  covered_amount_mxn numeric(10,2) not null default 0 check (covered_amount_mxn >= 0),
  transparency_receipt_url text,
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default now(),
  constraint funding_causes_completed_requires_receipt check (
    status <> 'completed' or transparency_receipt_url is not null
  )
);

create index if not exists funding_causes_pet_id_idx on public.funding_causes (pet_id);
create index if not exists funding_causes_provider_org_id_idx on public.funding_causes (provider_org_id);
create index if not exists funding_causes_status_idx on public.funding_causes (status);

alter table public.funding_causes enable row level security;

create table if not exists public.allies (
  id bigint generated always as identity primary key,
  user_id uuid unique references auth.users (id) on delete set null,
  handle text not null unique,
  platform text not null check (platform in ('instagram', 'facebook')),
  display_name text not null,
  visibility_mode text not null default 'impact_only' check (
    visibility_mode in ('impact_and_amount', 'impact_only', 'anonymous')
  ),
  shares_count integer not null default 0 check (shares_count >= 0),
  adult_shares_count integer not null default 0 check (adult_shares_count >= 0),
  verified_vouchers_count integer not null default 0 check (verified_vouchers_count >= 0),
  verified_amount_mxn numeric(10,2) not null default 0 check (verified_amount_mxn >= 0),
  created_at timestamptz not null default now()
);

create index if not exists allies_user_id_idx on public.allies (user_id);

alter table public.allies enable row level security;

create table if not exists public.voucher_pledges (
  id bigint generated always as identity primary key,
  cause_id bigint not null references public.funding_causes (id) on delete restrict,
  provider_org_id bigint not null references public.organizations (id) on delete restrict,
  folio text not null unique,
  ally_handle text references public.allies (handle) on delete set null,
  amount_mxn numeric(10,2) not null check (amount_mxn >= 30),
  proof_status text not null default 'declared' check (
    proof_status in ('declared', 'verified_by_provider', 'verified_by_admin', 'rejected')
  ),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists voucher_pledges_cause_id_idx on public.voucher_pledges (cause_id);
create index if not exists voucher_pledges_provider_org_id_idx on public.voucher_pledges (provider_org_id);
create index if not exists voucher_pledges_ally_handle_idx on public.voucher_pledges (ally_handle);

alter table public.voucher_pledges enable row level security;

-- Trigger atómico: solo vales verificados modifican barras y totales públicos
create or replace function private.sync_verified_voucher_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_cause_id bigint;
  target_ally text;
begin
  target_cause_id := coalesce(new.cause_id, old.cause_id);
  target_ally := coalesce(new.ally_handle, old.ally_handle);

  update public.funding_causes fc
  set covered_amount_mxn = coalesce((
    select sum(vp.amount_mxn)
    from public.voucher_pledges vp
    where vp.cause_id = target_cause_id
      and vp.proof_status in ('verified_by_provider', 'verified_by_admin')
  ), 0)
  where fc.id = target_cause_id;

  if target_ally is not null then
    update public.allies a
    set
      verified_vouchers_count = coalesce((
        select count(*)
        from public.voucher_pledges vp
        where vp.ally_handle = target_ally
          and vp.proof_status in ('verified_by_provider', 'verified_by_admin')
      ), 0),
      verified_amount_mxn = coalesce((
        select sum(vp.amount_mxn)
        from public.voucher_pledges vp
        where vp.ally_handle = target_ally
          and vp.proof_status in ('verified_by_provider', 'verified_by_admin')
      ), 0)
    where a.handle = target_ally;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists voucher_pledges_sync_totals_trg on public.voucher_pledges;
create trigger voucher_pledges_sync_totals_trg
  after insert or update of proof_status, amount_mxn or delete
  on public.voucher_pledges
  for each row execute function private.sync_verified_voucher_totals();

-- ----------------------------------------------------------------------------
-- 5. Difusión (?ref=), Pasaporte Post-Adopción y Mapa de Tehuacán (ADR-009)
-- ----------------------------------------------------------------------------
create table if not exists public.referral_events (
  id bigint generated always as identity primary key,
  ref_handle text not null references public.allies (handle) on delete cascade,
  pet_id bigint references public.pets (id) on delete set null,
  event_type text not null check (event_type in ('visit', 'card_download', 'inquiry_attributed')),
  created_at timestamptz not null default now()
);

create index if not exists referral_events_ref_handle_idx on public.referral_events (ref_handle, created_at desc);
create index if not exists referral_events_pet_id_idx on public.referral_events (pet_id);

alter table public.referral_events enable row level security;

create table if not exists public.adoption_updates (
  id bigint generated always as identity primary key,
  pet_id bigint not null references public.pets (id) on delete cascade,
  milestone_month smallint not null check (milestone_month in (1, 3, 6)),
  photo_url text not null,
  note text,
  approved_for_gallery boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists adoption_updates_pet_id_idx on public.adoption_updates (pet_id);

alter table public.adoption_updates enable row level security;

create table if not exists public.map_campaigns (
  id bigint generated always as identity primary key,
  slug text not null unique,
  organizer_org_id bigint references public.organizations (id) on delete set null,
  title text not null,
  campaign_type text not null check (campaign_type in ('vaccination', 'sterilization', 'event', 'collection_point')),
  status text not null check (status in ('upcoming', 'completed')),
  locality_name text not null,
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  pets_served_count integer check (pets_served_count is null or pets_served_count >= 0),
  requirements_note text,
  created_at timestamptz not null default now()
);

create index if not exists map_campaigns_organizer_idx on public.map_campaigns (organizer_org_id);
create index if not exists map_campaigns_status_starts_idx on public.map_campaigns (status, starts_at desc);
create index if not exists map_campaigns_locality_idx on public.map_campaigns (locality_name, starts_at desc);

alter table public.map_campaigns enable row level security;

-- ----------------------------------------------------------------------------
-- 6. Políticas RLS Optimizadas (Lectura Pública Controlada + Aislamiento Privado)
-- ----------------------------------------------------------------------------
-- Organizaciones: lectura pública (sin contacto privado); refugio actualiza solo su semáforo
create policy organizations_public_read on public.organizations
  for select using (true);

create policy organizations_admin_write on public.organizations
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

create policy organizations_member_update on public.organizations
  for update to authenticated
  using ((select private.is_org_member(id)))
  with check ((select private.is_org_member(id)));

-- Contactos privados: exclusivo admins
create policy org_private_contacts_admin_only on public.organization_private_contacts
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Mascotas: solo aprobadas son visibles al público
create policy pets_public_read on public.pets
  for select using (moderation_status = 'approved');

create policy pets_admin_all on public.pets
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Pre-solicitudes y hogares temporales: solo lectura/gestión para admins (alta vía Worker con Turnstile)
create policy adoption_inquiries_admin_only on public.adoption_inquiries
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

create policy foster_applications_admin_only on public.foster_applications
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Causas y mapa: lectura pública, escritura admin
create policy funding_causes_public_read on public.funding_causes
  for select using (true);

create policy funding_causes_admin_all on public.funding_causes
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

create policy map_campaigns_public_read on public.map_campaigns
  for select using (true);

create policy map_campaigns_admin_all on public.map_campaigns
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Vales: público solo ve verificados; veterinaria miembro puede verificar los propios
create policy voucher_pledges_public_verified_read on public.voucher_pledges
  for select using (proof_status in ('verified_by_provider', 'verified_by_admin'));

create policy voucher_pledges_provider_verify on public.voucher_pledges
  for update to authenticated
  using ((select private.is_org_member(provider_org_id)))
  with check ((select private.is_org_member(provider_org_id)));

create policy voucher_pledges_admin_all on public.voucher_pledges
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Membresías y roles internos (evita aviso RLS sin política en Supabase Advisors)
create policy hub_admins_self_read on public.hub_admins
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy org_members_self_or_admin_read on public.organization_members
  for select to authenticated
  using ((select auth.uid()) = user_id or (select private.is_hub_admin()));

create policy org_members_admin_write on public.organization_members
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Difusión (?ref=): inserción controlada desde Worker (service_role / Turnstile); lectura admin
create policy referral_events_admin_read on public.referral_events
  for select to authenticated
  using ((select private.is_hub_admin()));

-- Pasaporte Post-Adopción: público solo ve actualizaciones aprobadas para galería ¡Adoptados!
create policy adoption_updates_public_approved_read on public.adoption_updates
  for select using (approved_for_gallery = true);

create policy adoption_updates_admin_all on public.adoption_updates
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Aliados: usuario dueño lee/edita su propio perfil; público consulta solo la vista enmascarada
create policy allies_self_select on public.allies
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy allies_self_update on public.allies
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy allies_admin_all on public.allies
  for all to authenticated
  using ((select private.is_hub_admin()))
  with check ((select private.is_hub_admin()));

-- Vista pública segura de Aliados que respeta visibility_mode (ADR-010)
-- Nota: public.allies no expone SELECT a anon para impedir lectura directa de verified_amount_mxn;
-- esta vista controlada expone únicamente los campos autorizados según visibility_mode.
create or replace view public.public_allies_board as
select
  id,
  case when visibility_mode = 'anonymous' then 'Aliado anónimo' else display_name end as public_name,
  case when visibility_mode = 'anonymous' then null else handle end as public_handle,
  platform,
  visibility_mode,
  shares_count,
  adult_shares_count,
  verified_vouchers_count,
  case when visibility_mode = 'impact_and_amount' then verified_amount_mxn else null end as public_amount_mxn
from public.allies;

grant select on public.public_allies_board to anon, authenticated;

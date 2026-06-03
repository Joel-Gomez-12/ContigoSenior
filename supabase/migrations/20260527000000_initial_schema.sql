-- =====================================================================
-- 20260527000000_initial_schema.sql
-- Contigo Senior — Esquema completo + RLS
-- Aplicar en: Supabase Dashboard → SQL Editor, o con `supabase db push`
-- =====================================================================

-- ---- Personas mayores (usuarios del acompañamiento) ----
create table if not exists mayores (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null,
  edad         int,
  voz          text,                                   -- preferencia de voz TTS
  modelo       text default 'claude-haiku-4-5-20251001',
  plan         text default 'esencial',                -- esencial | plus | founder
  activo       boolean default true,
  created_at   timestamptz default now()
);

-- ---- Familiares y amigos del círculo del mayor ----
-- user_id vincula la fila con el usuario de Supabase Auth que la creó.
-- Es la clave que las políticas RLS usan para saber quién puede acceder a qué mayor.
create table if not exists personas_circulo (
  id           uuid primary key default gen_random_uuid(),
  mayor_id     uuid not null references mayores(id) on delete cascade,
  nombre       text not null,
  rol          text not null,                          -- hija, hijo, nieto, amiga, vecino...
  es_cuidador  boolean default false,                  -- recibe resúmenes diarios
  email        text,
  user_id      uuid references auth.users(id) on delete set null,
  created_at   timestamptz default now()
);

-- ---- Recuerdos y contexto del onboarding ----
create table if not exists recuerdos (
  id           uuid primary key default gen_random_uuid(),
  mayor_id     uuid not null references mayores(id) on delete cascade,
  categoria    text not null,                          -- biografia | familia | aficiones | salud | temas_evitar | anecdota | amigo
  contenido    text not null,
  aportado_por uuid references personas_circulo(id) on delete set null,
  created_at   timestamptz default now()
);

-- ---- Conversaciones (cada sesión de charla con María) ----
create table if not exists conversaciones (
  id             uuid primary key default gen_random_uuid(),
  mayor_id       uuid not null references mayores(id) on delete cascade,
  iniciada_en    timestamptz default now(),
  finalizada_en  timestamptz
);

-- ---- Mensajes (cada turno dentro de una conversación) ----
create table if not exists mensajes (
  id               uuid primary key default gen_random_uuid(),
  conversacion_id  uuid not null references conversaciones(id) on delete cascade,
  rol              text not null check (rol in ('mayor', 'maria')),
  texto            text not null,
  created_at       timestamptz default now()
);

-- ---- Resumen diario para la familia ----
create table if not exists resumenes_diarios (
  id            uuid primary key default gen_random_uuid(),
  mayor_id      uuid not null references mayores(id) on delete cascade,
  fecha         date not null,
  resumen       text not null,
  estado_animo  text,                                  -- animada | tranquila | nostalgica | triste | ansiosa | confusa
  destacados    text,                                  -- texto con guiones, parseado por el frontend
  created_at    timestamptz default now(),
  unique (mayor_id, fecha)
);

-- ---- Alertas (situaciones detectadas en conversación) ----
create table if not exists alertas (
  id               uuid primary key default gen_random_uuid(),
  mayor_id         uuid not null references mayores(id) on delete cascade,
  conversacion_id  uuid references conversaciones(id) on delete set null,
  nivel            text not null check (nivel in ('urgente', 'seguimiento')),
  categoria        text not null,                      -- fuego | caida | persona_desconocida | salud | emergencia | animo_bajo | soledad
  detalle          text,
  disparada_por    text,                               -- palabra o frase que la activó
  atendida         boolean default false,
  created_at       timestamptz default now()
);

-- ---- Índices ----
create index if not exists idx_circulo_mayor    on personas_circulo (mayor_id);
create index if not exists idx_circulo_user     on personas_circulo (user_id);
create index if not exists idx_recuerdos_mayor  on recuerdos (mayor_id, categoria);
create index if not exists idx_conv_mayor       on conversaciones (mayor_id, iniciada_en);
create index if not exists idx_mensajes_conv    on mensajes (conversacion_id, created_at);
create index if not exists idx_resumenes_mayor  on resumenes_diarios (mayor_id, fecha desc);
create index if not exists idx_alertas_mayor    on alertas (mayor_id, atendida, created_at desc);

-- =====================================================================
-- FUNCIÓN AUXILIAR DE RLS
--
-- Comprueba si el usuario autenticado pertenece al círculo de un mayor.
-- SECURITY DEFINER: corre con los privilegios del propietario (postgres),
-- no del llamador, lo que le permite leer personas_circulo aunque RLS
-- esté activo en esa tabla. Sin esto crearíamos un bucle infinito de políticas.
-- =====================================================================
create or replace function auth_user_has_access(p_mayor_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.personas_circulo
    where mayor_id = p_mayor_id
      and user_id  = auth.uid()
  )
$$;

-- =====================================================================
-- ROW LEVEL SECURITY
--
-- Las Edge Functions usan service_role → bypass automático de RLS.
-- El frontend usa anon_key → queda sujeto a estas políticas.
-- =====================================================================

alter table mayores            enable row level security;
alter table personas_circulo   enable row level security;
alter table recuerdos          enable row level security;
alter table conversaciones     enable row level security;
alter table mensajes           enable row level security;
alter table resumenes_diarios  enable row level security;
alter table alertas            enable row level security;

-- ── mayores ──────────────────────────────────────────────────────────
create policy "mayores_select" on mayores for select
  using (auth_user_has_access(id));

-- Cualquier usuario autenticado puede registrar un nuevo mayor (primer onboarding).
-- En sprints futuros, restringir a un solo mayor por usuario si fuera necesario.
create policy "mayores_insert" on mayores for insert
  with check (auth.role() = 'authenticated');

create policy "mayores_update" on mayores for update
  using (auth_user_has_access(id));

-- ── personas_circulo ─────────────────────────────────────────────────
-- Ver: el propio registro, o cualquier miembro del mismo círculo
create policy "circulo_select" on personas_circulo for select
  using (
    user_id = auth.uid()
    or auth_user_has_access(mayor_id)
  );

-- Insertar: usuario autenticado.
-- Permite el bootstrapping: el primer cuidador crea su fila aunque aún
-- no haya nadie en el círculo con su user_id.
create policy "circulo_insert" on personas_circulo for insert
  with check (auth.role() = 'authenticated');

create policy "circulo_update" on personas_circulo for update
  using (user_id = auth.uid() or auth_user_has_access(mayor_id));

create policy "circulo_delete" on personas_circulo for delete
  using (user_id = auth.uid() or auth_user_has_access(mayor_id));

-- ── recuerdos ────────────────────────────────────────────────────────
create policy "recuerdos_select" on recuerdos for select
  using (auth_user_has_access(mayor_id));

create policy "recuerdos_insert" on recuerdos for insert
  with check (auth_user_has_access(mayor_id));

create policy "recuerdos_update" on recuerdos for update
  using (auth_user_has_access(mayor_id));

create policy "recuerdos_delete" on recuerdos for delete
  using (auth_user_has_access(mayor_id));

-- ── conversaciones ───────────────────────────────────────────────────
create policy "conversaciones_select" on conversaciones for select
  using (auth_user_has_access(mayor_id));

-- INSERT solo vía Edge Function (service_role); no se expone al cliente.

-- ── mensajes ─────────────────────────────────────────────────────────
-- Solo lectura para el cliente (la Edge Function inserta con service_role).
create policy "mensajes_select" on mensajes for select
  using (
    exists (
      select 1 from public.conversaciones c
      where c.id = conversacion_id
        and auth_user_has_access(c.mayor_id)
    )
  );

-- ── resumenes_diarios ────────────────────────────────────────────────
create policy "resumenes_select" on resumenes_diarios for select
  using (auth_user_has_access(mayor_id));

-- ── alertas ──────────────────────────────────────────────────────────
create policy "alertas_select" on alertas for select
  using (auth_user_has_access(mayor_id));

-- El cuidador puede marcar alertas como atendidas desde la app.
create policy "alertas_update" on alertas for update
  using (auth_user_has_access(mayor_id));

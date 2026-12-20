-- Perfil público-do-próprio-usuário (nome, foto, @ das redes) e preferências do estúdio (tema, ícone, atalhos).
-- Privado: cada conta só lê e escreve a própria linha. Some junto com a conta (LGPD art. 18, VI).
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 60),
  -- Foto reduzida no navegador (data URL WebP/JPEG ~256 px); limite evita uso como armazenamento genérico.
  avatar text check (avatar is null or (char_length(avatar) <= 120000 and avatar ~ '^data:image/(webp|jpeg|png);base64,')),
  socials jsonb not null default '{}'::jsonb check (jsonb_typeof(socials) = 'object' and pg_column_size(socials) <= 2048),
  prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(prefs) = 'object' and pg_column_size(prefs) <= 8192),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

-- O horário da última alteração vem do banco, não do relógio do navegador.
create or replace function public.user_preferences_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists user_preferences_touch on public.user_preferences;
create trigger user_preferences_touch before insert or update on public.user_preferences for each row execute function public.user_preferences_touch();

drop policy if exists "own preferences: select" on public.user_preferences;
drop policy if exists "own preferences: insert" on public.user_preferences;
drop policy if exists "own preferences: update" on public.user_preferences;
drop policy if exists "own preferences: delete" on public.user_preferences;
create policy "own preferences: select" on public.user_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy "own preferences: insert" on public.user_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own preferences: update" on public.user_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own preferences: delete" on public.user_preferences for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.user_preferences from anon;
grant select, insert, update, delete on public.user_preferences to authenticated;

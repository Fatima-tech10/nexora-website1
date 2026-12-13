-- Nexora platform foundation for a new Supabase project.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.uid() is not null and exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = 'admin'
  ), false);
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated, service_role;

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.touch_updated_at() from public;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id, role) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();
create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function private.touch_updated_at();
insert into public.profiles (id, full_name)
select id, left(coalesce(raw_user_meta_data ->> 'full_name', ''), 120)
from auth.users
on conflict (id) do nothing;
insert into public.user_roles (user_id, role)
select id, 'customer' from auth.users
on conflict (user_id, role) do nothing;

create table public.business_divisions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.business_divisions (slug, name, description) values
  ('agriculture', 'Nexora Agri', 'Research and technology concepts for more resilient agriculture.'),
  ('resources', 'Nexora Resource', 'Exploration of responsible resource and energy systems.'),
  ('business', 'Nexora Business', 'Practical intelligence and technology for business decisions.'),
  ('other', 'Other', 'General questions for Nexora Technologies.')
on conflict (slug) do update set name = excluded.name, description = excluded.description;

create table public.customer_inquiries (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid references auth.users(id) on delete set null,
  division_id uuid references public.business_divisions(id) on delete set null,
  name text check (name is null or char_length(name) between 2 and 120),
  email text check (email is null or char_length(email) <= 254),
  interest text check (interest is null or char_length(interest) <= 100),
  subject text not null check (char_length(subject) between 3 and 120),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'under_review', 'in_progress', 'responded', 'closed')),
  source text not null default 'customer_portal' check (source in ('customer_portal', 'public_contact', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (submitted_by is not null or email is not null)
);
create index customer_inquiries_owner_created_idx on public.customer_inquiries (submitted_by, created_at desc);
create index customer_inquiries_status_created_idx on public.customer_inquiries (status, created_at desc);
create trigger inquiries_touch_updated_at before update on public.customer_inquiries
  for each row execute function private.touch_updated_at();

create table public.inquiry_notes (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.customer_inquiries(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  note text not null check (char_length(note) between 1 and 5000),
  created_at timestamptz not null default now()
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  division_id uuid references public.business_divisions(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null default '',
  body text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  division_id uuid references public.business_divisions(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  subject text not null check (char_length(subject) between 3 and 120),
  details text not null check (char_length(details) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'under_review', 'in_progress', 'responded', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index service_requests_owner_created_idx on public.service_requests (user_id, created_at desc);
create index service_requests_status_created_idx on public.service_requests (status, created_at desc);
create trigger service_requests_touch_updated_at before update on public.service_requests
  for each row execute function private.touch_updated_at();
create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Nexora assistant chat' check (char_length(title) <= 100),
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chat_conversations_owner_created_idx on public.chat_conversations (user_id, created_at desc);
create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  sequence_no integer not null check (sequence_no >= 0),
  content text not null check (char_length(content) between 1 and 5000),
  created_at timestamptz not null default now(),
  unique (conversation_id, sequence_no)
);
create index chat_messages_conversation_sequence_idx on public.chat_messages (conversation_id, sequence_no);

create table public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  content text not null,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.knowledge_documents (slug, title, content, is_published) values
  ('nexora-overview', 'Nexora overview', 'Nexora Technologies is an early-stage, research-first technology venture. It explores practical technology across agriculture, resources and energy, and business intelligence. These are planned areas of development. Do not describe them as launched products, completed services, or live operational systems. Agriculture is the initial business focus. Visitors can contact Nexora at monijasikandar688@gmail.com.', true),
  ('nexora-agri', 'Nexora Agri', 'Nexora Agri is the agriculture-focused initial division. Its stated focus is exploring practical agriculture-related technology and business solutions. Specific operational products, prices, or service availability have not been confirmed.', true),
  ('nexora-resource', 'Nexora Resource', 'Nexora Resource is a planned division providing a structured foundation for resource-related solutions, including the broader resources and energy focus. Do not claim operational projects or services that have not been confirmed.', true),
  ('nexora-business', 'Nexora Business', 'Nexora Business is a planned division providing a foundation for business-oriented technology and business intelligence. Do not claim specific operational products or customers that have not been confirmed.', true)
on conflict (slug) do update set title = excluded.title, content = excluded.content;
create table public.content_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null default '',
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.content_blocks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.content_pages(id) on delete cascade,
  block_key text not null check (block_key ~ '^[a-z0-9-]+$'),
  heading text not null default '',
  body text not null default '',
  sort_order integer not null default 0,
  unique (page_id, block_key)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_owner_created_idx on public.notifications (user_id, created_at desc);
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 1 and 100),
  entity_type text not null check (char_length(entity_type) <= 100),
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create trigger services_touch_updated_at before update on public.services
  for each row execute function private.touch_updated_at();
create trigger content_pages_touch_updated_at before update on public.content_pages
  for each row execute function private.touch_updated_at();
create trigger knowledge_touch_updated_at before update on public.knowledge_documents
  for each row execute function private.touch_updated_at();
create or replace function public.set_user_admin_role(p_user_id uuid, p_enabled boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare admin_count integer;
begin
  if not private.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_user_id is null or p_enabled is null then
    raise exception 'A user and role action are required';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('nexora-admin-role', 0));
  if p_enabled then
    insert into public.user_roles (user_id, role) values (p_user_id, 'admin')
    on conflict (user_id, role) do nothing;
  else
    select count(*) into admin_count from public.user_roles where role = 'admin';
    if admin_count <= 1 and exists (select 1 from public.user_roles where user_id = p_user_id and role = 'admin') then
      raise exception 'The last administrator cannot be removed';
    end if;
    delete from public.user_roles where user_id = p_user_id and role = 'admin';
  end if;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'admin.role_changed', 'profile', p_user_id, jsonb_build_object('admin_enabled', p_enabled));
end;
$$;
revoke all on function public.set_user_admin_role(uuid, boolean) from public, anon;
grant execute on function public.set_user_admin_role(uuid, boolean) to authenticated;

create or replace function private.log_inquiry_status_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    insert into public.activity_logs (actor_id, action, entity_type, entity_id, details)
    values (auth.uid(), 'inquiry.status_changed', 'customer_inquiry', new.id,
      jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  return new;
end;
$$;
revoke all on function private.log_inquiry_status_change() from public;
create trigger inquiry_status_audit after update on public.customer_inquiries
  for each row execute function private.log_inquiry_status_change();

create table private.rate_limits (
  key text not null,
  endpoint text not null,
  window_started_at timestamptz not null,
  request_count integer not null,
  primary key (key, endpoint)
);
create index rate_limits_expiry_idx on private.rate_limits (window_started_at);
create or replace function public.consume_rate_limit(p_key text, p_endpoint text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare current_count integer;
begin
  if p_key !~ '^[a-f0-9]{64}$' or p_endpoint not in ('contact', 'chat')
    or p_limit < 1 or p_limit > 1000 or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate-limit arguments';
  end if;
  if random() < 0.01 then
    delete from private.rate_limits where window_started_at < now() - interval '2 days';
  end if;
  insert into private.rate_limits (key, endpoint, window_started_at, request_count)
  values (p_key, p_endpoint, now(), 1)
  on conflict (key, endpoint) do update set
    request_count = case
      when private.rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then 1
      else private.rate_limits.request_count + 1
    end,
    window_started_at = case
      when private.rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then now()
      else private.rate_limits.window_started_at
    end
  returning request_count into current_count;
  return current_count <= p_limit;
end;
$$;
revoke all on function public.consume_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer, integer) to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.business_divisions enable row level security;
alter table public.customer_inquiries enable row level security;
alter table public.inquiry_notes enable row level security;
alter table public.services enable row level security;
alter table public.service_requests enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.knowledge_documents enable row level security;
alter table public.content_pages enable row level security;
alter table public.content_blocks enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

create policy "Profiles are visible to their owner and admins" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Customers update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "Users and admins can view roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Active divisions are readable" on public.business_divisions
  for select to anon, authenticated using (is_active or (select private.is_admin()));
create policy "Admins manage divisions" on public.business_divisions
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Customers and admins view inquiries" on public.customer_inquiries
  for select to authenticated using (submitted_by = (select auth.uid()) or (select private.is_admin()));
create policy "Customers create their own new inquiries" on public.customer_inquiries
  for insert to authenticated with check (
    submitted_by = (select auth.uid()) and status = 'new' and source = 'customer_portal'
    and (division_id is null or exists (select 1 from public.business_divisions d where d.id = division_id and d.is_active))
  );
create policy "Admins update inquiries" on public.customer_inquiries
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins manage inquiry notes" on public.inquiry_notes
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Published services are visible" on public.services
  for select to anon, authenticated using (is_published or (select private.is_admin()));
create policy "Admins manage services" on public.services
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Customers view their own service requests" on public.service_requests
  for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Customers create their own service requests" on public.service_requests
  for insert to authenticated with check (
    user_id = (select auth.uid()) and status = 'new'
    and (division_id is null or exists (select 1 from public.business_divisions d where d.id = division_id and d.is_active))
    and (service_id is null or exists (select 1 from public.services s where s.id = service_id and s.is_published))
  );
create policy "Admins update service requests" on public.service_requests
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Customers manage their own chat conversations" on public.chat_conversations
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers create opted-in conversations" on public.chat_conversations
  for insert to authenticated with check (user_id = (select auth.uid()) and consent_at is not null);
create policy "Customers read their own chat messages" on public.chat_messages
  for select to authenticated using (exists (
    select 1 from public.chat_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())
  ));
create policy "Customers add messages to their own conversations" on public.chat_messages
  for insert to authenticated with check (exists (
    select 1 from public.chat_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())
  ));
create policy "Published knowledge is readable" on public.knowledge_documents
  for select to anon, authenticated using (is_published or (select private.is_admin()));
create policy "Admins manage knowledge" on public.knowledge_documents
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Published pages are readable" on public.content_pages
  for select to anon, authenticated using (is_published or (select private.is_admin()));
create policy "Admins manage pages" on public.content_pages
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Blocks for published pages are readable" on public.content_blocks
  for select to anon, authenticated using (
    exists (select 1 from public.content_pages p where p.id = page_id and p.is_published)
    or (select private.is_admin())
  );
create policy "Admins manage content blocks" on public.content_blocks
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Customers read their notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers update read state on their notifications" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Admins create notifications" on public.notifications
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins read activity logs" on public.activity_logs
  for select to authenticated using ((select private.is_admin()));
create policy "Admins record activity logs" on public.activity_logs
  for insert to authenticated with check ((select private.is_admin()));

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.business_divisions to anon, authenticated;
grant insert, select, update on public.customer_inquiries to authenticated;
grant select, insert on public.inquiry_notes to authenticated;
grant select, insert, update, delete on public.services to authenticated;
grant select, insert, update on public.service_requests to authenticated;
grant select, insert on public.chat_conversations to authenticated;
grant select, insert on public.chat_messages to authenticated;
grant select, insert, update, delete on public.knowledge_documents to authenticated;
grant select, insert, update, delete on public.content_pages to authenticated;
grant select, insert, update, delete on public.content_blocks to authenticated;
grant select, insert on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select, insert on public.activity_logs to authenticated;
grant select on public.services, public.knowledge_documents, public.content_pages, public.content_blocks to anon;
grant all on public.profiles, public.user_roles, public.business_divisions, public.customer_inquiries,
  public.inquiry_notes, public.services, public.service_requests, public.chat_conversations,
  public.chat_messages, public.knowledge_documents, public.content_pages, public.content_blocks,
  public.notifications, public.activity_logs to service_role;


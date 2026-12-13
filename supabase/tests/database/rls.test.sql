create extension if not exists pgtap with schema extensions;
begin;
set local search_path = extensions, public, auth, pg_temp;
select plan(5);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'customer-a@example.test', '', now(), '{}', '{"full_name":"Customer A"}', now(), now()),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'customer-b@example.test', '', now(), '{}', '{"full_name":"Customer B"}', now(), now());
insert into public.user_roles (user_id, role)
values ('10000000-0000-4000-8000-000000000002', 'admin')
on conflict (user_id, role) do nothing;

insert into public.customer_inquiries (id, submitted_by, subject, message, status, source)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Own inquiry', 'A customer inquiry longer than ten chars.', 'new', 'customer_portal'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Other inquiry', 'A customer inquiry longer than ten chars.', 'new', 'customer_portal');
insert into public.content_pages (slug, title, is_published) values
  ('test-published', 'Published page', true), ('test-draft', 'Draft page', false);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select is((select count(*)::integer from public.customer_inquiries), 1, 'customer sees only their inquiry');
select is((select count(*)::integer from public.customer_inquiries where id = '20000000-0000-4000-8000-000000000002'), 0, 'customer cannot see another customer inquiry');
update public.customer_inquiries set status = 'closed' where id = '20000000-0000-4000-8000-000000000001';
reset role;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select is((select status from public.customer_inquiries where id = '20000000-0000-4000-8000-000000000001'), 'new', 'customer cannot change inquiry status');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.customer_inquiries), 2, 'admin can review all inquiries');
reset role;
set local role anon;
select is((select count(*)::integer from public.content_pages where slug like 'test-%'), 1, 'anonymous visitors see published pages only');

select * from finish();
rollback;


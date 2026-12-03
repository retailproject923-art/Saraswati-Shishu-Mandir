-- Keep school management privileges separate from finance-only accountant access.
create or replace function private.is_school_management()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('owner','principal','management')
  );
$function$;

create or replace function private.is_school_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('owner','principal','management')
  );
$function$;

-- Accountants can read fee ledgers and class rates but cannot edit invoices/payments.
drop policy if exists "finance users read fee invoices" on public.fee_invoices;
create policy "finance users read fee invoices"
  on public.fee_invoices for select to authenticated
  using (private.is_finance_user());

drop policy if exists "finance users read fee payments" on public.fee_payments;
create policy "finance users read fee payments"
  on public.fee_payments for select to authenticated
  using (private.is_finance_user());

drop policy if exists "finance users read fee class rates" on public.fee_class_rates;
create policy "finance users read fee class rates"
  on public.fee_class_rates for select to authenticated
  using (private.is_finance_user());

-- Donation verification is a finance task; keep it out of general school-admin access.
drop policy if exists "finance users read school donations" on public.school_donations;
create policy "finance users read school donations"
  on public.school_donations for select to authenticated
  using (private.is_finance_user());

drop policy if exists "finance users update school donations" on public.school_donations;
create policy "finance users update school donations"
  on public.school_donations for update to authenticated
  using (private.is_finance_user())
  with check (private.is_finance_user());

-- Capital expenditure records are visible to finance users without granting admin control.
drop policy if exists "finance users read capex records" on public.capex_records;
create policy "finance users read capex records"
  on public.capex_records for select to authenticated
  using (private.is_finance_user());

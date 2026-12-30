-- 017_gastos_editar_cualquier_miembro.sql
-- Cualquier miembro de la sala ya podía AÑADIR gastos y repartos, pero solo
-- quien lo creó (o un admin) podía EDITARLOS o BORRARLOS. Si otro miembro
-- editaba un gasto ajeno, el UPDATE/DELETE se bloqueaba en silencio por RLS
-- (0 filas afectadas, sin error) mientras el INSERT del nuevo reparto sí se
-- colaba, duplicando filas de expense_splits y descuadrando el balance.
--
-- Arreglo: cualquier miembro de la sala puede editar/borrar gastos, su
-- reparto, y liquidaciones (igual que ya puede añadirlos).
-- Ejecuta este script en el SQL editor de tu proyecto Supabase.

-- ---- expenses ----

drop policy if exists "expenses_update_if_owner_or_admin" on public.expenses;
create policy "expenses_update_if_member"
  on public.expenses for update
  using (public.is_room_member(expenses.room_id));

drop policy if exists "expenses_delete_if_owner_or_admin" on public.expenses;
create policy "expenses_delete_if_member"
  on public.expenses for delete
  using (public.is_room_member(expenses.room_id));

-- ---- expense_splits ----

drop policy if exists "expense_splits_update_if_owner_or_admin" on public.expense_splits;
create policy "expense_splits_update_if_member"
  on public.expense_splits for update
  using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_splits.expense_id
        and public.is_room_member(e.room_id)
    )
  );

drop policy if exists "expense_splits_delete_if_owner_or_admin" on public.expense_splits;
create policy "expense_splits_delete_if_member"
  on public.expense_splits for delete
  using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_splits.expense_id
        and public.is_room_member(e.room_id)
    )
  );

-- ---- settlements ----

drop policy if exists "settlements_delete_if_owner_or_admin" on public.settlements;
create policy "settlements_delete_if_member"
  on public.settlements for delete
  using (public.is_room_member(settlements.room_id));

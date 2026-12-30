import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CopyLinkButton } from "@/components/copy-link-button";
import { SubmitButton } from "@/components/submit-button";
import { ToolHeader } from "@/components/tool-header";
import { getTool } from "@/lib/tools";
import type { Expense, ExpenseSplit, RoomMember, Settlement } from "@/lib/types/gastos";
import { computeBalances, detailedDebts, findSplitMismatches, simplifyDebts } from "@/lib/gastos/balances";
import { expenseCategoryLabel } from "../constants";
import { AddMemberForm } from "./add-member-form";
import { AddExpenseButton } from "./add-expense-button";
import { EditExpenseButton } from "./edit-expense-button";
import { RecordPaymentButton } from "./record-payment-button";
import { deleteExpense, deleteSettlement, fixExpenseSplit, recordSettlement } from "./actions";

type Tab = "resumen" | "gastos" | "miembros";

type FeedEntry =
  | { kind: "expense"; sortKey: string; expense: Expense }
  | { kind: "settlement"; sortKey: string; settlement: Settlement };

const GASTOS_COLOR = getTool("gastos")!.color;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ roomId: string }>;
}): Promise<Metadata> {
  const { roomId } = await params;
  const supabase = await createClient();
  const { data: room } = await supabase
    .from("rooms")
    .select("name")
    .eq("id", roomId)
    .single();

  const name = room?.name ?? "Divisor de gastos";

  return {
    title: name,
    manifest: `/gastos/${roomId}/manifest.webmanifest`,
    appleWebApp: {
      capable: true,
      title: name,
      statusBarStyle: "default",
    },
    icons: {
      apple: "/icons/gastos/icon-180.png",
      icon: "/icons/gastos/icon-192.png",
    },
  };
}

export default async function RoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { roomId } = await params;
  const { tab: tabParam } = await searchParams;
  const tab: Tab =
    tabParam === "gastos" || tabParam === "miembros" ? tabParam : "resumen";

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: room } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", roomId)
    .single();

  if (!room) notFound();

  const { data: membersData } = await supabase
    .from("room_members")
    .select("*")
    .eq("room_id", roomId)
    .order("created_at", { ascending: true });
  const members = (membersData ?? []) as RoomMember[];
  const memberName = (id: string) =>
    members.find((m) => m.id === id)?.display_name ?? "?";

  const { data: expensesData } = await supabase
    .from("expenses")
    .select("*")
    .eq("room_id", roomId)
    .is("deleted_at", null)
    .order("expense_date", { ascending: false });
  const expenses = (expensesData ?? []) as Expense[];

  const expenseIds = expenses.map((e) => e.id);
  const { data: splitsData } =
    expenseIds.length > 0
      ? await supabase
          .from("expense_splits")
          .select("*")
          .in("expense_id", expenseIds)
      : { data: [] };
  const splits = (splitsData ?? []) as ExpenseSplit[];

  const splitsByExpense = new Map<string, ExpenseSplit[]>();
  for (const split of splits) {
    const list = splitsByExpense.get(split.expense_id) ?? [];
    list.push(split);
    splitsByExpense.set(split.expense_id, list);
  }

  const { data: settlementsData } = await supabase
    .from("settlements")
    .select("*")
    .eq("room_id", roomId)
    .order("settled_at", { ascending: false });
  const settlements = (settlementsData ?? []) as Settlement[];

  const balances = computeBalances(
    members.map((m) => m.id),
    expenses,
    splits,
    settlements,
  );
  const simplified = simplifyDebts(balances);
  const detailed = detailedDebts(expenses, splits);
  const mismatches = findSplitMismatches(expenses, splits);

  const feed: FeedEntry[] = [
    ...expenses.map((e) => ({
      kind: "expense" as const,
      sortKey: e.created_at,
      expense: e,
    })),
    ...settlements.map((s) => ({
      kind: "settlement" as const,
      sortKey: s.settled_at,
      settlement: s,
    })),
  ].sort((a, b) => b.sortKey.localeCompare(a.sortKey));

  const myMember = members.find((m) => m.user_id === user?.id);
  const myBalance = myMember
    ? (balances.find((b) => b.memberId === myMember.id)?.amount ?? 0)
    : 0;
  const isSettled = Math.abs(myBalance) < 0.01;

  return (
    <>
      <ToolHeader color={GASTOS_COLOR}>
        <h1 className="mb-6 text-2xl font-semibold">{room.name}</h1>

        <div className="mx-auto flex h-44 w-44 flex-col items-center justify-center rounded-full bg-black/25 text-center">
          {isSettled ? (
            <>
              <span className="text-4xl">✓</span>
              <span className="mt-1 text-sm text-white/80">Sin deudas</span>
            </>
          ) : (
            <>
              <span className="text-3xl font-semibold">
                {myBalance > 0 ? "+" : ""}
                {myBalance.toFixed(2)} €
              </span>
              <span className="mt-1 text-sm text-white/80">
                {myBalance > 0 ? "te deben" : "debes"}
              </span>
            </>
          )}
        </div>
      </ToolHeader>

      <main className="mx-auto max-w-md p-6 pb-24">
        {mismatches.length > 0 && (
          <div className="mb-6 flex flex-col gap-2 rounded-lg border border-red-300 bg-red-50 p-4 text-sm dark:border-red-900 dark:bg-red-950/40">
            <p className="font-medium text-red-700 dark:text-red-400">
              {mismatches.length === 1
                ? "Hay un gasto cuyo reparto no cuadra con su importe"
                : `Hay ${mismatches.length} gastos cuyo reparto no cuadra con su importe`}
            </p>
            <p className="text-red-700/80 dark:text-red-400/80">
              Esto descuadra el balance total aunque las deudas de cada
              persona parezcan correctas. Puedes recalcular el reparto a
              partes iguales entre quien ya estuviera metido.
            </p>
            <ul className="flex flex-col gap-2">
              {mismatches.map((m) => (
                <li
                  key={m.expenseId}
                  className="flex items-center justify-between gap-2 rounded-md border border-red-200 bg-white px-3 py-2 dark:border-red-900 dark:bg-neutral-900"
                >
                  <span>
                    <span className="font-medium">{m.description}</span>
                    <span className="block text-xs text-red-700/80 dark:text-red-400/80">
                      Importe {m.amount.toFixed(2)} € · reparto suma{" "}
                      {m.splitSum.toFixed(2)} € ({m.diff > 0 ? "faltan" : "sobran"}{" "}
                      {Math.abs(m.diff).toFixed(2)} €)
                    </span>
                  </span>
                  <form action={fixExpenseSplit.bind(null, roomId, m.expenseId)}>
                    <SubmitButton
                      pendingText="Arreglando…"
                      className="whitespace-nowrap text-xs text-red-700 underline underline-offset-2 dark:text-red-400"
                    >
                      Recalcular
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mb-6 flex gap-2 text-sm">
          <TabLink roomId={roomId} tab="resumen" active={tab === "resumen"}>
            Resumen
          </TabLink>
          <TabLink roomId={roomId} tab="gastos" active={tab === "gastos"}>
            Gastos
          </TabLink>
          <TabLink roomId={roomId} tab="miembros" active={tab === "miembros"}>
            Miembros
          </TabLink>
        </div>

        {tab === "resumen" && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="mb-2 font-medium">Deudas pendientes</h2>
              <ul className="flex flex-col gap-2">
                {simplified.map((t, i) => (
                  <SettlementRow
                    key={i}
                    roomId={roomId}
                    from={t.from}
                    to={t.to}
                    amount={t.amount}
                    fromName={memberName(t.from)}
                    toName={memberName(t.to)}
                  />
                ))}
              </ul>
              {simplified.length === 0 && (
                <p className="text-sm text-neutral-500">Todo saldado. 🎉</p>
              )}
              <div className="mt-2">
                <RecordPaymentButton roomId={roomId} members={members} />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-medium">Últimos movimientos</h2>
                {feed.length > 5 && (
                  <Link
                    href={`/gastos/${roomId}?tab=gastos`}
                    className="text-sm text-neutral-500 underline underline-offset-2"
                  >
                    Ver todos
                  </Link>
                )}
              </div>
              <ul className="flex flex-col gap-2">
                {feed.slice(0, 5).map((entry) => (
                  <FeedItemRow
                    key={
                      entry.kind === "expense"
                        ? entry.expense.id
                        : entry.settlement.id
                    }
                    entry={entry}
                    roomId={roomId}
                    members={members}
                    memberName={memberName}
                    splitsByExpense={splitsByExpense}
                  />
                ))}
              </ul>
              {feed.length === 0 && (
                <p className="text-sm text-neutral-500">Aún no hay movimientos.</p>
              )}
            </div>

            <details>
              <summary className="cursor-pointer text-sm text-neutral-500">
                Ver balance de cada miembro
              </summary>
              <ul className="mt-2 flex flex-col gap-1 text-sm">
                {balances.map((b) => (
                  <li
                    key={b.memberId}
                    className="flex items-center justify-between"
                  >
                    <span>{memberName(b.memberId)}</span>
                    <span
                      className={
                        b.amount > 0
                          ? "text-green-600"
                          : b.amount < 0
                            ? "text-red-600"
                            : "text-neutral-500"
                      }
                    >
                      {b.amount > 0 ? "+" : ""}
                      {b.amount.toFixed(2)} €
                    </span>
                  </li>
                ))}
              </ul>
            </details>

            <details>
              <summary className="cursor-pointer text-sm text-neutral-500">
                Ver deuda detallada (gasto a gasto)
              </summary>
              <ul className="mt-2 flex flex-col gap-1 text-sm">
                {detailed.map((t, i) => (
                  <li key={i} className="flex items-center justify-between">
                    <span>
                      {memberName(t.from)} → {memberName(t.to)}
                    </span>
                    <span>{t.amount.toFixed(2)} €</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        )}

        {tab === "gastos" && (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-2">
              {feed.map((entry) => (
                <FeedItemRow
                  key={
                    entry.kind === "expense"
                      ? entry.expense.id
                      : entry.settlement.id
                  }
                  entry={entry}
                  roomId={roomId}
                  members={members}
                  memberName={memberName}
                  splitsByExpense={splitsByExpense}
                />
              ))}
            </ul>
            {feed.length === 0 && (
              <p className="text-sm text-neutral-500">Aún no hay movimientos.</p>
            )}
          </div>
        )}

        {tab === "miembros" && (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-2">
              {members.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800"
                >
                  <div>
                    <div>{m.display_name}</div>
                    <div className="text-xs text-neutral-500">{m.phone}</div>
                    {m.is_ghost && (
                      <CopyLinkButton
                        path={`/gastos/${roomId}/unirse?miembro=${m.id}`}
                        label="Copiar enlace de invitación"
                      />
                    )}
                  </div>
                  <span className="text-xs text-neutral-500">
                    {m.role === "admin" ? "Admin" : "Miembro"}
                    {m.is_ghost ? " · fantasma" : ""}
                  </span>
                </li>
              ))}
            </ul>
            <AddMemberForm roomId={roomId} />
          </div>
        )}
      </main>

      {(tab === "resumen" || tab === "gastos") && (
        <AddExpenseButton roomId={roomId} members={members} color={GASTOS_COLOR} />
      )}
    </>
  );
}

function TabLink({
  roomId,
  tab,
  active,
  children,
}: {
  roomId: string;
  tab: Tab;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={`/gastos/${roomId}?tab=${tab}`}
      className={`rounded-full border px-3 py-1 ${
        active
          ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
          : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
      }`}
    >
      {children}
    </Link>
  );
}

function FeedItemRow({
  entry,
  roomId,
  members,
  memberName,
  splitsByExpense,
}: {
  entry: FeedEntry;
  roomId: string;
  members: RoomMember[];
  memberName: (id: string) => string;
  splitsByExpense: Map<string, ExpenseSplit[]>;
}) {
  if (entry.kind === "expense") {
    const { expense } = entry;
    return (
      <li className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800">
        <div className="flex items-center justify-between">
          <span className="font-medium">{expense.description}</span>
          <span>{expense.amount.toFixed(2)} €</span>
        </div>
        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span>
            {memberName(expense.paid_by)} · {expense.expense_date} ·{" "}
            {expenseCategoryLabel(expense.category)}
          </span>
          <div className="flex items-center gap-2">
            <EditExpenseButton
              roomId={roomId}
              members={members}
              expense={expense}
              splits={splitsByExpense.get(expense.id) ?? []}
            />
            <form action={deleteExpense.bind(null, roomId, expense.id)}>
              <SubmitButton className="hover:text-red-600">✕</SubmitButton>
            </form>
          </div>
        </div>
      </li>
    );
  }

  const { settlement } = entry;
  return (
    <li className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/30">
      <div className="flex items-center justify-between">
        <span className="font-medium">
          💸 {memberName(settlement.from_member_id)} →{" "}
          {memberName(settlement.to_member_id)}
        </span>
        <span>{settlement.amount.toFixed(2)} €</span>
      </div>
      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span>
          {settlement.note ? settlement.note : "Pago saldado"} ·{" "}
          {settlement.settled_at.slice(0, 10)}
        </span>
        <form action={deleteSettlement.bind(null, roomId, settlement.id)}>
          <SubmitButton className="hover:text-red-600">✕</SubmitButton>
        </form>
      </div>
    </li>
  );
}

function SettlementRow({
  roomId,
  from,
  to,
  amount,
  fromName,
  toName,
}: {
  roomId: string;
  from: string;
  to: string;
  amount: number;
  fromName: string;
  toName: string;
}) {
  return (
    <li className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800">
      <span>
        {fromName} debe {amount.toFixed(2)} € a {toName}
      </span>
      <form action={recordSettlement}>
        <input type="hidden" name="room_id" value={roomId} />
        <input type="hidden" name="from_member_id" value={from} />
        <input type="hidden" name="to_member_id" value={to} />
        <input type="hidden" name="amount" value={amount} />
        <input type="hidden" name="method" value="efectivo" />
        <SubmitButton
          pendingText="Saldando…"
          className="text-xs text-green-700 underline underline-offset-2 dark:text-green-400"
        >
          Marcar saldado
        </SubmitButton>
      </form>
    </li>
  );
}

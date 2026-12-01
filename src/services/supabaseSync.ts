import { dbMappers, type DbRow, isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AppNotification,
  CompanySettings,
  Customer,
  Expense,
  LedgerEntry,
  Order,
  Product,
  RecurringExpenseRule,
  Supplier,
  TreasuryAccount,
  TreasuryTransaction,
  UserAccount,
} from '../types/erp';

export interface ERPSyncPayload {
  products?: Product[];
  orders?: Order[];
  customers?: Customer[];
  suppliers?: Supplier[];
  expenses?: Expense[];
  recurringRules?: RecurringExpenseRule[];
  treasuryAccounts?: TreasuryAccount[];
  transactions?: TreasuryTransaction[];
  ledgerEntries?: LedgerEntry[];
  users?: UserAccount[];
  notifications?: AppNotification[];
  settings?: CompanySettings;
}

export interface FetchSupabaseResult {
  isEmpty: boolean;
  data: ERPSyncPayload;
}

async function upsertChunked(table: string, rows: DbRow[], chunkSize = 200): Promise<void> {
  if (!supabase || rows.length === 0) return;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict: 'id' });
    if (error) {
      throw new Error(`[${table}] ${error.message}`);
    }
  }
}

export async function fetchAllERPFromSupabase(): Promise<FetchSupabaseResult> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase غير مُعد في متغيرات البيئة');
  }

  const [
    productsRes,
    customersRes,
    suppliersRes,
    ordersRes,
    expensesRes,
    rulesRes,
    accountsRes,
    txRes,
    ledgerRes,
    usersRes,
    notifRes,
    settingsRes,
  ] = await Promise.all([
    supabase.from('erp_products').select('*').order('created_at', { ascending: false }),
    supabase.from('erp_customers').select('*').order('created_at', { ascending: false }),
    supabase.from('erp_suppliers').select('*').order('created_at', { ascending: false }),
    supabase.from('erp_orders').select('*').order('date', { ascending: false }),
    supabase.from('erp_expenses').select('*').order('date', { ascending: false }),
    supabase.from('erp_recurring_rules').select('*').order('created_at', { ascending: false }),
    supabase.from('erp_treasury_accounts').select('*').order('id', { ascending: true }),
    supabase.from('erp_transactions').select('*').order('date', { ascending: false }),
    supabase.from('erp_ledger_entries').select('*').order('date', { ascending: true }),
    supabase.from('erp_users').select('*').order('id', { ascending: true }),
    supabase.from('erp_notifications').select('*').order('created_at', { ascending: false }),
    supabase.from('erp_settings').select('*').eq('id', 'default').maybeSingle(),
  ]);

  const errors = [
    productsRes.error,
    customersRes.error,
    suppliersRes.error,
    ordersRes.error,
    expensesRes.error,
    rulesRes.error,
    accountsRes.error,
    txRes.error,
    ledgerRes.error,
    usersRes.error,
    notifRes.error,
    settingsRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors.map((e) => e?.message).join(' | '));
  }

  const products = (productsRes.data ?? []).map((r) => dbMappers.productFromDb(r as DbRow));
  const customers = (customersRes.data ?? []).map((r) => dbMappers.customerFromDb(r as DbRow));
  const suppliers = (suppliersRes.data ?? []).map((r) => dbMappers.supplierFromDb(r as DbRow));
  const orders = (ordersRes.data ?? []).map((r) => dbMappers.orderFromDb(r as DbRow));
  const expenses = (expensesRes.data ?? []).map((r) => dbMappers.expenseFromDb(r as DbRow));
  const recurringRules = (rulesRes.data ?? []).map((r) => dbMappers.recurringRuleFromDb(r as DbRow));
  const treasuryAccounts = (accountsRes.data ?? []).map((r) => dbMappers.treasuryAccountFromDb(r as DbRow));
  const transactions = (txRes.data ?? []).map((r) => dbMappers.transactionFromDb(r as DbRow));
  const ledgerEntries = (ledgerRes.data ?? []).map((r) => dbMappers.ledgerFromDb(r as DbRow));
  const users = (usersRes.data ?? []).map((r) => dbMappers.userFromDb(r as DbRow));
  const notifications = (notifRes.data ?? []).map((r) => dbMappers.notificationFromDb(r as DbRow));
  const settings = settingsRes.data ? dbMappers.settingsFromDb(settingsRes.data as DbRow) : undefined;

  const isEmpty =
    products.length === 0 &&
    customers.length === 0 &&
    suppliers.length === 0 &&
    orders.length === 0 &&
    expenses.length === 0;

  return {
    isEmpty,
    data: {
      ...(products.length ? { products } : {}),
      ...(customers.length ? { customers } : {}),
      ...(suppliers.length ? { suppliers } : {}),
      ...(orders.length ? { orders } : {}),
      ...(expenses.length ? { expenses } : {}),
      ...(recurringRules.length ? { recurringRules } : {}),
      ...(treasuryAccounts.length ? { treasuryAccounts } : {}),
      ...(transactions.length ? { transactions } : {}),
      ...(ledgerEntries.length ? { ledgerEntries } : {}),
      ...(users.length ? { users } : {}),
      ...(notifications.length ? { notifications } : {}),
      ...(settings ? { settings } : {}),
    },
  };
}

export async function syncPayloadToSupabase(payload: ERPSyncPayload): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;

  const jobs: Promise<void>[] = [];

  if (payload.suppliers?.length) {
    jobs.push(upsertChunked('erp_suppliers', payload.suppliers.map(dbMappers.supplierToDb)));
  }
  if (payload.customers?.length) {
    jobs.push(upsertChunked('erp_customers', payload.customers.map(dbMappers.customerToDb)));
  }
  if (payload.products?.length) {
    jobs.push(upsertChunked('erp_products', payload.products.map(dbMappers.productToDb)));
  }
  if (payload.treasuryAccounts?.length) {
    jobs.push(upsertChunked('erp_treasury_accounts', payload.treasuryAccounts.map(dbMappers.treasuryAccountToDb)));
  }
  if (payload.orders?.length) {
    jobs.push(upsertChunked('erp_orders', payload.orders.map(dbMappers.orderToDb)));
  }
  if (payload.expenses?.length) {
    jobs.push(upsertChunked('erp_expenses', payload.expenses.map(dbMappers.expenseToDb)));
  }
  if (payload.recurringRules?.length) {
    jobs.push(upsertChunked('erp_recurring_rules', payload.recurringRules.map(dbMappers.recurringRuleToDb)));
  }
  if (payload.transactions?.length) {
    jobs.push(upsertChunked('erp_transactions', payload.transactions.map(dbMappers.transactionToDb)));
  }
  if (payload.ledgerEntries?.length) {
    jobs.push(upsertChunked('erp_ledger_entries', payload.ledgerEntries.map(dbMappers.ledgerToDb)));
  }
  if (payload.users?.length) {
    jobs.push(upsertChunked('erp_users', payload.users.map(dbMappers.userToDb)));
  }
  if (payload.notifications?.length) {
    jobs.push(upsertChunked('erp_notifications', payload.notifications.map(dbMappers.notificationToDb)));
  }
  if (payload.settings) {
    jobs.push(upsertChunked('erp_settings', [dbMappers.settingsToDb(payload.settings)]));
  }

  await Promise.all(jobs);
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const hasValidUrl = /^https?:\/\/.+/.test(rawUrl);
const hasValidKey = rawAnonKey.length > 10;

export const isSupabaseConfigured = hasValidUrl && hasValidKey;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

const num = (val: unknown, fallback = 0): number => {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const optNum = (val: unknown): number | undefined => {
  if (val === null || val === undefined || val === '') return undefined;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : undefined;
};

export type DbRow = Record<string, unknown>;

export const dbMappers = {
  productToDb(p: Product): DbRow {
    return {
      id: p.id,
      sku: p.sku,
      barcode: p.barcode,
      name: p.name,
      category: p.category,
      unit: p.unit,
      cost_price: p.costPrice,
      wholesale_price: p.wholesalePrice,
      sell_price: p.sellPrice,
      original_price: p.originalPrice ?? null,
      stock: p.stock,
      min_stock: p.minStock,
      supplier_id: p.supplierId,
      supplier_name: p.supplierName,
      image: p.image,
      spec_label: p.specLabel ?? null,
      discount_tag: p.discountTag ?? null,
      is_pos_featured: Boolean(p.isPosFeatured),
    };
  },
  productFromDb(r: DbRow): Product {
    return {
      id: String(r.id),
      sku: String(r.sku ?? ''),
      barcode: String(r.barcode ?? ''),
      name: String(r.name ?? ''),
      category: String(r.category ?? 'عام'),
      unit: String(r.unit ?? 'قطعة'),
      costPrice: num(r.cost_price),
      wholesalePrice: num(r.wholesale_price),
      sellPrice: num(r.sell_price),
      originalPrice: optNum(r.original_price),
      stock: num(r.stock),
      minStock: num(r.min_stock, 5),
      supplierId: String(r.supplier_id ?? ''),
      supplierName: String(r.supplier_name ?? ''),
      image: String(r.image ?? ''),
      specLabel: r.spec_label ? String(r.spec_label) : undefined,
      discountTag: r.discount_tag ? String(r.discount_tag) : undefined,
      isPosFeatured: Boolean(r.is_pos_featured),
    };
  },

  customerToDb(c: Customer): DbRow {
    return {
      id: c.id,
      code: c.code,
      name: c.name,
      company: c.company ?? null,
      phone: c.phone,
      email: c.email,
      type: c.type,
      balance: c.balance,
      credit_limit: c.creditLimit ?? null,
      total_purchases: c.totalPurchases,
      last_order_date: c.lastOrderDate,
      governorate: c.governorate ?? null,
      address: c.address,
      avatar: c.avatar ?? null,
      notes: c.notes ?? null,
    };
  },
  customerFromDb(r: DbRow): Customer {
    return {
      id: String(r.id),
      code: String(r.code ?? ''),
      name: String(r.name ?? ''),
      company: r.company ? String(r.company) : undefined,
      phone: String(r.phone ?? ''),
      email: String(r.email ?? ''),
      type: (r.type as Customer['type']) ?? 'نقدي',
      balance: num(r.balance),
      creditLimit: optNum(r.credit_limit),
      totalPurchases: num(r.total_purchases),
      lastOrderDate: String(r.last_order_date ?? ''),
      governorate: r.governorate ? String(r.governorate) : undefined,
      address: String(r.address ?? ''),
      avatar: r.avatar ? String(r.avatar) : undefined,
      notes: r.notes ? String(r.notes) : undefined,
    };
  },

  supplierToDb(s: Supplier): DbRow {
    return {
      id: s.id,
      code: s.code,
      name: s.name,
      contact_person: s.contactPerson ?? null,
      category: s.category,
      phone: s.phone,
      secondary_phone: s.secondaryPhone ?? null,
      email: s.email,
      total_supplied: s.totalSupplied,
      balance: s.balance,
      credit_limit: s.creditLimit ?? null,
      payment_terms: s.paymentTerms,
      last_supply_date: s.lastSupplyDate,
      status: s.status,
      governorate: s.governorate ?? null,
      address: s.address ?? null,
      notes: s.notes ?? null,
    };
  },
  supplierFromDb(r: DbRow): Supplier {
    return {
      id: String(r.id),
      code: String(r.code ?? ''),
      name: String(r.name ?? ''),
      contactPerson: r.contact_person ? String(r.contact_person) : undefined,
      category: String(r.category ?? 'توريد عام'),
      phone: String(r.phone ?? ''),
      secondaryPhone: r.secondary_phone ? String(r.secondary_phone) : undefined,
      email: String(r.email ?? ''),
      totalSupplied: num(r.total_supplied),
      balance: num(r.balance),
      creditLimit: optNum(r.credit_limit),
      paymentTerms: String(r.payment_terms ?? 'نقدي / آجل'),
      lastSupplyDate: String(r.last_supply_date ?? ''),
      status: (r.status as Supplier['status']) ?? 'نشط',
      governorate: r.governorate ? String(r.governorate) : undefined,
      address: r.address ? String(r.address) : undefined,
      notes: r.notes ? String(r.notes) : undefined,
    };
  },

  orderToDb(o: Order): DbRow {
    return {
      id: o.id,
      order_number: o.orderNumber,
      date: o.date,
      time: o.time,
      customer_id: o.customerId,
      customer_name: o.customerName,
      customer_phone: o.customerPhone,
      customer_info: o.customerInfo ?? null,
      items: o.items,
      subtotal: o.subtotal,
      discount: o.discount,
      total: o.total,
      payment_method: o.paymentMethod,
      status: o.status,
      source: o.source,
      shipping_company: o.shippingCompany ?? 'بدون شحن',
      tracking_number: o.trackingNumber ?? null,
      shipping_cost: o.shippingCost ?? 0,
      shipping_payer: o.shippingPayer ?? 'customer',
      extra_expenses: o.extraExpenses ?? 0,
      extra_expenses_payer: o.extraExpensesPayer ?? 'customer',
      deposit_amount: o.depositAmount ?? 0,
      paid_amount: o.paidAmount ?? 0,
      notes: o.notes ?? null,
    };
  },
  orderFromDb(r: DbRow): Order {
    return {
      id: String(r.id),
      orderNumber: String(r.order_number ?? ''),
      date: String(r.date ?? ''),
      time: String(r.time ?? ''),
      customerId: String(r.customer_id ?? ''),
      customerName: String(r.customer_name ?? 'عميل نقدي عام'),
      customerPhone: String(r.customer_phone ?? ''),
      customerInfo: (r.customer_info as Order['customerInfo']) ?? undefined,
      items: Array.isArray(r.items) ? (r.items as Order['items']) : [],
      subtotal: num(r.subtotal),
      discount: num(r.discount),
      total: num(r.total),
      paymentMethod: (r.payment_method as Order['paymentMethod']) ?? 'كاش',
      status: (r.status as Order['status']) ?? 'مكتمل',
      source: (r.source as Order['source']) ?? 'مبيعات',
      shippingCompany: (r.shipping_company as Order['shippingCompany']) ?? 'بدون شحن',
      trackingNumber: r.tracking_number ? String(r.tracking_number) : undefined,
      shippingCost: optNum(r.shipping_cost),
      shippingPayer: (r.shipping_payer as Order['shippingPayer']) ?? 'customer',
      extraExpenses: optNum(r.extra_expenses),
      extraExpensesPayer: (r.extra_expenses_payer as Order['extraExpensesPayer']) ?? 'customer',
      depositAmount: optNum(r.deposit_amount),
      paidAmount: optNum(r.paid_amount),
      notes: r.notes ? String(r.notes) : undefined,
    };
  },

  expenseToDb(e: Expense): DbRow {
    return {
      id: e.id,
      voucher_number: e.voucherNumber,
      title: e.title,
      category: e.category,
      amount: e.amount,
      date: e.date,
      payment_source_id: e.paymentSourceId,
      payment_source_label: e.paymentSourceLabel,
      beneficiary: e.beneficiary,
      beneficiary_phone: e.beneficiaryPhone ?? null,
      is_recurring: e.isRecurring,
      recurring_day: e.recurringDay ?? null,
      recurring_rule_id: e.recurringRuleId ?? null,
      attachment_name: e.attachmentName ?? null,
      notes: e.notes ?? null,
    };
  },
  expenseFromDb(r: DbRow): Expense {
    return {
      id: String(r.id),
      voucherNumber: String(r.voucher_number ?? ''),
      title: String(r.title ?? ''),
      category: (r.category as Expense['category']) ?? 'petty_cash',
      amount: num(r.amount),
      date: String(r.date ?? ''),
      paymentSourceId: String(r.payment_source_id ?? 'acc-cash'),
      paymentSourceLabel: String(r.payment_source_label ?? ''),
      beneficiary: String(r.beneficiary ?? ''),
      beneficiaryPhone: r.beneficiary_phone ? String(r.beneficiary_phone) : undefined,
      isRecurring: Boolean(r.is_recurring),
      recurringDay: r.recurring_day ? String(r.recurring_day) : undefined,
      recurringRuleId: r.recurring_rule_id ? String(r.recurring_rule_id) : undefined,
      attachmentName: r.attachment_name ? String(r.attachment_name) : undefined,
      notes: r.notes ? String(r.notes) : undefined,
    };
  },

  recurringRuleToDb(rule: RecurringExpenseRule): DbRow {
    return {
      id: rule.id,
      title: rule.title,
      category: rule.category,
      base_amount: rule.baseAmount,
      deduction_day: rule.deductionDay,
      start_date: rule.startDate,
      payment_source_id: rule.paymentSourceId,
      payment_source_label: rule.paymentSourceLabel,
      beneficiary: rule.beneficiary,
      beneficiary_phone: rule.beneficiaryPhone ?? null,
      is_active: rule.isActive,
      last_generated_month: rule.lastGeneratedMonth ?? null,
      notes: rule.notes ?? null,
    };
  },
  recurringRuleFromDb(r: DbRow): RecurringExpenseRule {
    return {
      id: String(r.id),
      title: String(r.title ?? ''),
      category: (r.category as RecurringExpenseRule['category']) ?? 'petty_cash',
      baseAmount: num(r.base_amount),
      deductionDay: num(r.deduction_day, 1),
      startDate: String(r.start_date ?? ''),
      paymentSourceId: String(r.payment_source_id ?? 'acc-cash'),
      paymentSourceLabel: String(r.payment_source_label ?? ''),
      beneficiary: String(r.beneficiary ?? ''),
      beneficiaryPhone: r.beneficiary_phone ? String(r.beneficiary_phone) : undefined,
      isActive: Boolean(r.is_active),
      lastGeneratedMonth: r.last_generated_month ? String(r.last_generated_month) : undefined,
      notes: r.notes ? String(r.notes) : undefined,
    };
  },

  treasuryAccountToDb(a: TreasuryAccount): DbRow {
    return {
      id: a.id,
      name: a.name,
      short_name: a.shortName,
      type: a.type,
      balance: a.balance,
      account_number: a.accountNumber,
      icon: a.icon,
      today_change: a.todayChange,
    };
  },
  treasuryAccountFromDb(r: DbRow): TreasuryAccount {
    return {
      id: String(r.id),
      name: String(r.name ?? ''),
      shortName: String(r.short_name ?? ''),
      type: (r.type as TreasuryAccount['type']) ?? 'cash',
      balance: num(r.balance),
      accountNumber: String(r.account_number ?? ''),
      icon: String(r.icon ?? 'account_balance_wallet'),
      todayChange: String(r.today_change ?? '0 ج.م'),
    };
  },

  transactionToDb(t: TreasuryTransaction): DbRow {
    return {
      id: t.id,
      voucher_number: t.voucherNumber,
      date: t.date,
      time: t.time,
      type: t.type,
      category: t.category,
      description: t.description,
      party_name: t.partyName,
      account_id: t.accountId,
      account_name: t.accountName,
      to_account_id: t.toAccountId ?? null,
      to_account_name: t.toAccountName ?? null,
      amount: t.amount,
      fees: t.fees ?? 0,
      balance_after: t.balanceAfter,
      reference: t.reference ?? null,
    };
  },
  transactionFromDb(r: DbRow): TreasuryTransaction {
    return {
      id: String(r.id),
      voucherNumber: String(r.voucher_number ?? ''),
      date: String(r.date ?? ''),
      time: String(r.time ?? ''),
      type: (r.type as TreasuryTransaction['type']) ?? 'in',
      category: String(r.category ?? ''),
      description: String(r.description ?? ''),
      partyName: String(r.party_name ?? ''),
      accountId: String(r.account_id ?? 'acc-cash'),
      accountName: String(r.account_name ?? ''),
      toAccountId: r.to_account_id ? String(r.to_account_id) : undefined,
      toAccountName: r.to_account_name ? String(r.to_account_name) : undefined,
      amount: num(r.amount),
      fees: optNum(r.fees),
      balanceAfter: num(r.balance_after),
      reference: r.reference ? String(r.reference) : undefined,
    };
  },

  ledgerToDb(l: LedgerEntry): DbRow {
    return {
      id: l.id,
      party_id: l.partyId,
      party_type: l.partyType,
      date: l.date,
      voucher: l.voucher,
      type: l.type,
      description: l.description,
      debit: l.debit,
      credit: l.credit,
    };
  },
  ledgerFromDb(r: DbRow): LedgerEntry {
    return {
      id: String(r.id),
      partyId: String(r.party_id ?? ''),
      partyType: (r.party_type as LedgerEntry['partyType']) ?? 'customer',
      date: String(r.date ?? ''),
      voucher: String(r.voucher ?? ''),
      type: (r.type as LedgerEntry['type']) ?? 'invoice',
      description: String(r.description ?? ''),
      debit: num(r.debit),
      credit: num(r.credit),
    };
  },

  userToDb(u: UserAccount): DbRow {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role_id: u.roleId,
      role_label: u.roleLabel,
      branch: u.branch,
      treasury_access: u.treasuryAccess,
      status: u.status,
      last_active: u.lastActive,
      permissions: u.permissions,
      require_2fa: u.require2FA,
      allow_mobile: u.allowMobile,
    };
  },
  userFromDb(r: DbRow): UserAccount {
    return {
      id: String(r.id),
      name: String(r.name ?? ''),
      email: String(r.email ?? ''),
      phone: String(r.phone ?? ''),
      roleId: (r.role_id as UserAccount['roleId']) ?? 'cashier',
      roleLabel: String(r.role_label ?? ''),
      branch: String(r.branch ?? 'الفرع الرئيسي'),
      treasuryAccess: String(r.treasury_access ?? 'محدود'),
      status: (r.status as UserAccount['status']) ?? 'active',
      lastActive: String(r.last_active ?? ''),
      permissions: (r.permissions as UserAccount['permissions']) ?? ({} as UserAccount['permissions']),
      require2FA: Boolean(r.require_2fa),
      allowMobile: Boolean(r.allow_mobile),
    };
  },

  notificationToDb(n: AppNotification): DbRow {
    return {
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      time: n.time,
      read: n.read,
      target_view: n.targetView ?? null,
    };
  },
  notificationFromDb(r: DbRow): AppNotification {
    return {
      id: String(r.id),
      title: String(r.title ?? ''),
      message: String(r.message ?? ''),
      type: (r.type as AppNotification['type']) ?? 'info',
      time: String(r.time ?? ''),
      read: Boolean(r.read),
      targetView: r.target_view ? (String(r.target_view) as AppNotification['targetView']) : undefined,
    };
  },

  settingsToDb(s: CompanySettings): DbRow {
    return {
      id: 'default',
      company_name: s.companyName,
      commercial_register: s.commercialRegister,
      currency: s.currency,
      address: s.address,
      phone: s.phone,
      whatsapp_notifications: s.whatsappNotifications,
      auto_daily_backup: s.autoDailyBackup,
      backup_time: s.backupTime,
      receipt_footer: s.receiptFooter,
    };
  },
  settingsFromDb(r: DbRow): CompanySettings {
    return {
      companyName: String(r.company_name ?? ''),
      commercialRegister: String(r.commercial_register ?? ''),
      currency: 'ج.م (EGP)',
      address: String(r.address ?? ''),
      phone: String(r.phone ?? ''),
      whatsappNotifications: Boolean(r.whatsapp_notifications ?? true),
      autoDailyBackup: Boolean(r.auto_daily_backup ?? true),
      backupTime: String(r.backup_time ?? '23:30'),
      receiptFooter: String(r.receipt_footer ?? ''),
    };
  },
};

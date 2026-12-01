import {
  CompanySettings,
  Customer,
  CustomerInfo,
  Expense,
  ExpenseCategory,
  LedgerEntry,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  RecurringExpenseRule,
  ShippingCompany,
  ShippingPayer,
  Supplier,
  TreasuryAccount,
  TreasuryTransaction,
  UserAccount,
} from '../types/erp';
import { getTodayIsoDate } from './format';

export interface BackupDataPayload {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  suppliers: Supplier[];
  expenses: Expense[];
  treasuryAccounts: TreasuryAccount[];
  recurringRules: RecurringExpenseRule[];
  transactions: TreasuryTransaction[];
  ledgerEntries: LedgerEntry[];
  users: UserAccount[];
  settings: CompanySettings;
}

export interface BackupFileEnvelope {
  app: 'aladdin-erp';
  version: '2.0';
  exportedAt: string;
  collections: {
    products: Product[];
    orders: Order[];
    customers: Customer[];
    suppliers: Supplier[];
    expenses: Expense[];
    treasury: TreasuryAccount[];
    recurringRules: RecurringExpenseRule[];
    transactions: TreasuryTransaction[];
    ledgerEntries: LedgerEntry[];
    users: UserAccount[];
    settings: CompanySettings;
  };
}

export interface ParsedBackupResult {
  detectedFormat: 'v2' | 'legacy';
  summary: {
    ordersCount: number;
    customersCount: number;
    suppliersCount: number;
    productsCount: number;
    expensesCount: number;
    recurringRulesCount: number;
  };
  data: Partial<BackupDataPayload>;
}

function asArray<T = Record<string, unknown>>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function num(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function str(val: unknown, fallback = ''): string {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
}

function normalizePaymentMethod(raw: unknown): PaymentMethod {
  const v = String(raw ?? '').trim().toLowerCase();
  if (v.includes('إنستاباي') || v.includes('instapay')) return 'إنستاباي';
  if (v.includes('فودافون') || v.includes('vodafone') || v.includes('محفظ') || v.includes('wallet')) {
    return 'فودافون كاش';
  }
  if (
    v.includes('بنك') ||
    v.includes('تحويل') ||
    v.includes('بطاق') ||
    v.includes('bank') ||
    v.includes('card') ||
    v.includes('transfer')
  ) {
    return 'تحويل بنكي';
  }
  if (v.includes('آجل') || v.includes('credit') || v.includes('deferred') || v.includes('cod')) {
    return 'آجل';
  }
  return 'كاش';
}

function normalizeOrderStatus(raw: unknown, hasShipping: boolean): OrderStatus {
  const v = String(raw ?? '').trim().toLowerCase();
  if (v.includes('مرتجع') || v.includes('return')) return 'مرتجع شحن';
  if (v.includes('مستلم') || v.includes('delivered')) return 'مستلم';
  if (v.includes('قيد الشحن') || v.includes('shipping') || v.includes('out_for_delivery')) return 'قيد الشحن';
  if (v.includes('انتظار') || v.includes('waiting')) return 'قيد الانتظار';
  if (v.includes('تجهيز') || v.includes('preparing') || v.includes('pending')) return 'قيد التجهيز';
  if (v.includes('آجل') || v.includes('deferred') || v.includes('cod')) return 'آجل';
  if (v.includes('ملغي') || v.includes('cancel')) return 'ملغي';
  if (v.includes('مكتمل') || v.includes('complete') || v.includes('paid')) return 'مكتمل';
  return hasShipping ? 'قيد الشحن' : 'مكتمل';
}

function normalizeShippingCompany(raw: unknown): ShippingCompany {
  const v = String(raw ?? '').trim().toLowerCase();
  if (!v || v.includes('بدون') || v === 'none') return 'بدون شحن';
  if (v.includes('أرجنت') || v.includes('ارجنت') || v.includes('urgent')) return 'أرجنت';
  if (v.includes('ربع')) return 'عربية ربع نقل';
  if (v.includes('نص')) return 'عربية نص نقل';
  if (v.includes('جامبو') || v.includes('jumbo')) return 'عربية جامبو';
  return 'أخرى';
}

function normalizePayer(raw: unknown): ShippingPayer {
  const v = String(raw ?? '').trim().toLowerCase();
  if (v === 'merchant' || v.includes('التاجر') || v.includes('مجاني')) return 'merchant';
  return 'customer';
}

function normalizeExpenseCategory(raw: unknown): ExpenseCategory {
  const v = String(raw ?? '').trim().toLowerCase();
  if (v === 'rent' || v.includes('إيجار')) return 'rent';
  if (v === 'salaries' || v.includes('راتب') || v.includes('رواتب')) return 'salaries';
  if (v === 'facilities' || v.includes('مرافق') || v.includes('كهرباء')) return 'facilities';
  if (v === 'shipping' || v.includes('شحن')) return 'shipping';
  if (v === 'marketing' || v.includes('تسويق')) return 'marketing';
  return 'petty_cash';
}

function mapLegacyAccountId(raw: unknown): string {
  const id = String(raw ?? '').trim();
  if (id === 'acc-cib' || id === 'acc-nbe' || id === 'acc-bank') return 'acc-bank';
  if (id === 'acc-instapay') return 'acc-instapay';
  if (id === 'acc-wallet' || id === 'acc-vf') return 'acc-wallet';
  return 'acc-cash';
}

export function buildBackupPayload(data: BackupDataPayload): BackupFileEnvelope {
  return {
    app: 'aladdin-erp',
    version: '2.0',
    exportedAt: getTodayIsoDate(),
    collections: {
      products: data.products,
      orders: data.orders,
      customers: data.customers,
      suppliers: data.suppliers,
      expenses: data.expenses,
      treasury: data.treasuryAccounts,
      recurringRules: data.recurringRules,
      transactions: data.transactions,
      ledgerEntries: data.ledgerEntries,
      users: data.users,
      settings: data.settings,
    },
  };
}

export function downloadJsonBackup(data: BackupDataPayload, filename?: string): void {
  const envelope = buildBackupPayload(data);
  const json = JSON.stringify(envelope, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = getTodayIsoDate();
  link.href = url;
  link.setAttribute('download', filename ?? `aladdin_backup_${stamp}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseAndNormalizeBackup(
  rawJsonText: string,
  fallbackSettings: CompanySettings
): ParsedBackupResult {
  const parsed = JSON.parse(rawJsonText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('ملف JSON غير صالح');
  }

  const isV2 =
    parsed.app === 'aladdin-erp' &&
    parsed.collections &&
    typeof parsed.collections === 'object';

  const root =
    (parsed.collections as Record<string, unknown>) ??
    (parsed.data as Record<string, unknown>) ??
    (parsed.state as Record<string, unknown>) ??
    (parsed.backup as Record<string, unknown>) ??
    parsed;

  // Normalize Customers
  const rawCustomers = asArray(root.customers ?? root.clients);
  const customers: Customer[] = rawCustomers.map((c, idx) => ({
    id: str(c.id, `cust-imp-${Date.now()}-${idx}`),
    code: str(c.code, `CUS-${900 + idx}`),
    name: str(c.name ?? c.customerName ?? c.fullName, 'عميل مستورد'),
    company: typeof c.company === 'string' && c.company.trim() ? c.company.trim() : undefined,
    phone: str(c.phone ?? c.mobile ?? c.customerPhone, '—'),
    email: str(c.email, 'client@mail.com'),
    type: c.type === 'VIP' || c.type === 'آجل' ? c.type : 'نقدي',
    balance: Math.max(0, num(c.balance ?? c.debt, 0)),
    totalPurchases: Math.max(0, num(c.totalPurchases ?? c.totalOrdersValue, 0)),
    lastOrderDate: str(c.lastOrderDate, getTodayIsoDate()),
    governorate: typeof c.governorate === 'string' && c.governorate.trim() ? c.governorate.trim() : undefined,
    address: str(c.address, str(c.governorate, 'القاهرة')),
    avatar: typeof c.avatar === 'string' ? c.avatar : undefined,
    notes: typeof c.notes === 'string' ? c.notes : undefined,
  }));

  const customerMap = new Map(customers.map((c) => [c.id, c]));

  // Normalize Suppliers
  const rawSuppliers = asArray(root.suppliers ?? root.vendors);
  const suppliers: Supplier[] = rawSuppliers.map((s, idx) => ({
    id: str(s.id, `sup-imp-${Date.now()}-${idx}`),
    code: str(s.code, `SUP-${200 + idx}`),
    name: str(s.name ?? s.supplierName, 'مورد مستورد'),
    contactPerson: typeof s.contactPerson === 'string' && s.contactPerson.trim() ? s.contactPerson.trim() : undefined,
    category: str(s.category, 'توريدات عامة'),
    phone: str(s.phone ?? s.mobile, '—'),
    secondaryPhone:
      typeof s.secondaryPhone === 'string' && s.secondaryPhone.trim() ? s.secondaryPhone.trim() : undefined,
    email: str(s.email, 'supply@company.eg'),
    totalSupplied: Math.max(0, num(s.totalSupplied, 0)),
    balance: Math.max(0, num(s.balance ?? s.openingBalance, 0)),
    paymentTerms: str(s.paymentTerms, 'آجل 30 يوم'),
    lastSupplyDate: str(s.lastSupplyDate, getTodayIsoDate()),
    status: s.status === 'مراجعة' ? 'مراجعة' : 'نشط',
    governorate: typeof s.governorate === 'string' && s.governorate.trim() ? s.governorate.trim() : undefined,
    address: typeof s.address === 'string' && s.address.trim() ? s.address.trim() : undefined,
    notes: typeof s.notes === 'string' && s.notes.trim() ? s.notes.trim() : undefined,
  }));

  // Normalize Products
  const rawProducts = asArray(root.products ?? root.items ?? root.inventory);
  const products: Product[] = rawProducts.map((p, idx) => ({
    id: str(p.id, `prd-imp-${Date.now()}-${idx}`),
    sku: str(p.sku ?? p.code, `SKU-${1000 + idx}`),
    barcode: str(p.barcode, `622000${100000 + idx}`),
    name: str(p.name ?? p.title, 'صنف مستورد'),
    category: str(p.category, 'مستلزمات'),
    unit: str(p.unit, 'قطعة'),
    costPrice: Math.max(0, num(p.costPrice ?? p.buyPrice ?? p.cost, 0)),
    wholesalePrice: Math.max(0, num(p.wholesalePrice ?? p.sellPrice ?? p.price, 0)),
    sellPrice: Math.max(0, num(p.sellPrice ?? p.price, 0)),
    originalPrice: p.originalPrice !== undefined ? num(p.originalPrice) : undefined,
    stock: Math.max(0, num(p.stock ?? p.quantity ?? p.qty, 0)),
    minStock: Math.max(0, num(p.minStock, 5)),
    supplierId: str(p.supplierId, suppliers[0]?.id ?? 'sup-1'),
    supplierName: str(p.supplierName, suppliers[0]?.name ?? 'مورد عام'),
    image: str(p.image, ''),
    specLabel: typeof p.specLabel === 'string' ? p.specLabel : undefined,
    discountTag: typeof p.discountTag === 'string' ? p.discountTag : undefined,
    isPosFeatured: Boolean(p.isPosFeatured),
  }));

  const productMap = new Map(products.map((p) => [p.id, p]));
  const productSkuMap = new Map(products.map((p) => [p.sku.toLowerCase(), p]));

  // Normalize Orders (mapping legacy items/cart & customerInfo safely without crashing)
  const rawOrders = asArray(root.orders ?? root.invoices ?? root.sales);
  const orders: Order[] = rawOrders.map((o, idx) => {
    const rawItems = asArray(o.items ?? o.cart ?? o.products ?? o.lines);
    const items: OrderItem[] = rawItems.map((it, j) => {
      const prodId = str(it.productId ?? it.id, `prd-item-${j}`);
      const sku = str(it.sku ?? it.code, `SKU-${j + 1}`);
      const matchedProd = productMap.get(prodId) ?? productSkuMap.get(sku.toLowerCase());
      return {
        productId: prodId,
        sku,
        name: str(it.name ?? it.productName ?? it.title, 'صنف'),
        unitPrice: Math.max(0, num(it.unitPrice ?? it.price, 0)),
        costPrice: Math.max(
          0,
          num(it.costPrice ?? it.buyPrice ?? it.cost, matchedProd?.costPrice ?? 0)
        ),
        qty: Math.max(1, num(it.qty ?? it.quantity, 1)),
        image: typeof it.image === 'string' ? it.image : undefined,
      };
    });

    const subtotal =
      o.subtotal !== undefined
        ? Math.max(0, num(o.subtotal))
        : items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
    const discount = Math.max(0, num(o.discount, 0));
    const rawShippingCost = Math.max(0, num(o.shippingCost ?? o.shippingFees, 0));
    const parsedShippingCompany = normalizeShippingCompany(o.shippingCompany ?? o.courier);
    const shippingCompany: ShippingCompany =
      parsedShippingCompany === 'بدون شحن' && rawShippingCost > 0 ? 'أخرى' : parsedShippingCompany;
    const shippingCost = rawShippingCost;
    const shippingPayer = normalizePayer(o.shippingPayer);
    const extraExpenses = Math.max(0, num(o.extraExpenses ?? o.packagingFees ?? o.additionalFees, 0));
    const extraExpensesPayer = normalizePayer(o.extraExpensesPayer);
    const depositAmount = Math.max(0, num(o.depositAmount ?? o.deposit ?? o.paidAdvance, 0));

    const computedTotal = Math.max(
      0,
      subtotal -
        discount +
        (shippingPayer === 'customer' ? shippingCost : 0) +
        (extraExpensesPayer === 'customer' ? extraExpenses : 0)
    );

    const custId = str(o.customerId, 'manual');
    const matchedCust = customerMap.get(custId);
    const rawInfo = (o.customerInfo && typeof o.customerInfo === 'object'
      ? (o.customerInfo as Record<string, unknown>)
      : {}) as Record<string, unknown>;

    const resolvedName = str(
      rawInfo.name ?? o.customerName ?? o.clientName ?? matchedCust?.name,
      'عميل نقدي'
    );
    const resolvedPhone = str(
      rawInfo.phone ?? o.customerPhone ?? o.clientPhone ?? matchedCust?.phone,
      '—'
    );
    const resolvedGov =
      str(rawInfo.governorate ?? o.governorate ?? matchedCust?.governorate, '') || undefined;
    const resolvedAddress =
      str(rawInfo.address ?? o.address ?? o.shippingAddress ?? matchedCust?.address, '') || undefined;

    const customerInfo: CustomerInfo = {
      name: resolvedName,
      phone: resolvedPhone,
      governorate: resolvedGov,
      address: resolvedAddress,
    };

    const paymentMethod = normalizePaymentMethod(o.paymentMethod);
    const status = normalizeOrderStatus(o.status, shippingCompany !== 'بدون شحن');
    const paidAmount =
      o.paidAmount !== undefined
        ? Math.min(computedTotal, Math.max(0, num(o.paidAmount)))
        : paymentMethod === 'آجل' ||
          status === 'آجل' ||
          status === 'قيد الشحن' ||
          status === 'قيد الانتظار'
        ? Math.min(computedTotal, depositAmount)
        : computedTotal;

    return {
      id: str(o.id, `ord-imp-${Date.now()}-${idx}`),
      orderNumber: str(o.orderNumber ?? o.invoiceNumber ?? o.code, `#IMP-${1000 + idx}`),
      date: str(o.date, getTodayIsoDate()),
      time: str(o.time, '12:00 م'),
      customerId: custId,
      customerName: resolvedName,
      customerPhone: resolvedPhone,
      customerInfo,
      items,
      subtotal,
      discount,
      total: computedTotal,
      paymentMethod,
      status,
      source: o.source === 'POS' ? 'POS' : 'مبيعات',
      shippingCompany,
      trackingNumber: str(o.trackingNumber ?? o.waybill ?? o.policyNumber, '') || undefined,
      shippingCost,
      shippingPayer,
      extraExpenses,
      extraExpensesPayer,
      depositAmount: Math.min(computedTotal, depositAmount),
      paidAmount,
      notes: typeof o.notes === 'string' ? o.notes : undefined,
    };
  });

  // Normalize Expenses
  const rawExpenses = asArray(root.expenses);
  const expenses: Expense[] = rawExpenses.map((e, idx) => ({
    id: str(e.id, `exp-imp-${Date.now()}-${idx}`),
    voucherNumber: str(e.voucherNumber, `EXP-IMP-${100 + idx}`),
    title: str(e.title ?? e.description, 'مصروف تشغيلي'),
    category: normalizeExpenseCategory(e.category),
    amount: Math.max(0, num(e.amount, 0)),
    date: str(e.date, getTodayIsoDate()),
    paymentSourceId: mapLegacyAccountId(e.paymentSourceId),
    paymentSourceLabel: str(e.paymentSourceLabel, 'كاش / الدرج النقدي'),
    beneficiary: str(e.beneficiary, ''),
    beneficiaryPhone: typeof e.beneficiaryPhone === 'string' ? e.beneficiaryPhone : undefined,
    isRecurring: Boolean(e.isRecurring),
    recurringDay: e.recurringDay !== undefined ? String(e.recurringDay) : undefined,
    recurringRuleId: typeof e.recurringRuleId === 'string' ? e.recurringRuleId : undefined,
    attachmentName: typeof e.attachmentName === 'string' ? e.attachmentName : undefined,
    notes: typeof e.notes === 'string' ? e.notes : undefined,
  }));

  // Normalize Recurring Rules
  const rawRules = asArray(root.recurringRules ?? root.recurringExpenses);
  const recurringRules: RecurringExpenseRule[] = rawRules.map((r, idx) => ({
    id: str(r.id, `rec-imp-${Date.now()}-${idx}`),
    title: str(r.title, 'التزام دوري'),
    category: normalizeExpenseCategory(r.category),
    baseAmount: Math.max(1, num(r.baseAmount ?? r.amount, 1000)),
    deductionDay: Math.max(1, Math.min(28, num(r.deductionDay ?? r.day, 1))),
    startDate: str(r.startDate, getTodayIsoDate()),
    paymentSourceId: mapLegacyAccountId(r.paymentSourceId),
    paymentSourceLabel: str(r.paymentSourceLabel, 'كاش / الدرج النقدي'),
    beneficiary: str(r.beneficiary, 'مستفيد'),
    beneficiaryPhone: typeof r.beneficiaryPhone === 'string' ? r.beneficiaryPhone : undefined,
    isActive: r.isActive !== false,
    lastGeneratedMonth: typeof r.lastGeneratedMonth === 'string' ? r.lastGeneratedMonth : undefined,
    notes: typeof r.notes === 'string' ? r.notes : undefined,
  }));

  const rawTreasury = root.treasury ?? root.treasuryAccounts;
  const rawSettings =
    root.settings && typeof root.settings === 'object'
      ? (root.settings as Record<string, unknown>)
      : undefined;

  const settings: CompanySettings | undefined = rawSettings
    ? {
        companyName: str(rawSettings.companyName, fallbackSettings.companyName),
        commercialRegister: str(rawSettings.commercialRegister, fallbackSettings.commercialRegister),
        currency: 'ج.م (EGP)',
        address: str(rawSettings.address, fallbackSettings.address),
        phone: str(rawSettings.phone, fallbackSettings.phone),
        whatsappNotifications:
          typeof rawSettings.whatsappNotifications === 'boolean'
            ? rawSettings.whatsappNotifications
            : fallbackSettings.whatsappNotifications,
        autoDailyBackup:
          typeof rawSettings.autoDailyBackup === 'boolean'
            ? rawSettings.autoDailyBackup
            : fallbackSettings.autoDailyBackup,
        backupTime: str(rawSettings.backupTime, fallbackSettings.backupTime),
        receiptFooter: str(rawSettings.receiptFooter, fallbackSettings.receiptFooter),
      }
    : undefined;

  const data: Partial<BackupDataPayload> = {};
  if (products.length > 0) data.products = products;
  if (orders.length > 0) data.orders = orders;
  if (customers.length > 0) data.customers = customers;
  if (suppliers.length > 0) data.suppliers = suppliers;
  if (expenses.length > 0) data.expenses = expenses;
  if (recurringRules.length > 0) data.recurringRules = recurringRules;
  if (Array.isArray(rawTreasury) && rawTreasury.length > 0) {
    data.treasuryAccounts = rawTreasury as TreasuryAccount[];
  }
  if (Array.isArray(root.transactions) && root.transactions.length > 0) {
    data.transactions = root.transactions as TreasuryTransaction[];
  }
  if (Array.isArray(root.ledgerEntries) && root.ledgerEntries.length > 0) {
    data.ledgerEntries = root.ledgerEntries as LedgerEntry[];
  }
  if (Array.isArray(root.users) && root.users.length > 0) {
    data.users = root.users as UserAccount[];
  }
  if (settings) data.settings = settings;

  return {
    detectedFormat: isV2 ? 'v2' : 'legacy',
    summary: {
      ordersCount: orders.length,
      customersCount: customers.length,
      suppliersCount: suppliers.length,
      productsCount: products.length,
      expensesCount: expenses.length,
      recurringRulesCount: recurringRules.length,
    },
    data,
  };
}

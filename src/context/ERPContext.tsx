import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AppNotification,
  CompanySettings,
  Customer,
  CustomerInfo,
  Expense,
  ExpenseCategory,
  LedgerEntry,
  NavPath,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  RecurringExpenseRule,
  ShippingCompany,
  ShippingPayer,
  Supplier,
  ToastMessage,
  TreasuryAccount,
  TreasuryTransaction,
  UserAccount,
} from '../types/erp';
import {
  INITIAL_CUSTOMERS,
  INITIAL_EXPENSES,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_RECURRING_RULES,
  INITIAL_SETTINGS,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
  INITIAL_TREASURY_ACCOUNTS,
  INITIAL_USERS,
} from '../data/seedData';
import { getCurrentTimeAr, getOrderPaidAmount, getTodayIsoDate } from '../utils/format';
import { downloadJsonBackup, parseAndNormalizeBackup, ParsedBackupResult } from '../utils/backupJson';

const STORAGE_KEY = 'aladdin_smart_erp_v2';

interface ERPState {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  suppliers: Supplier[];
  expenses: Expense[];
  recurringRules: RecurringExpenseRule[];
  treasuryAccounts: TreasuryAccount[];
  transactions: TreasuryTransaction[];
  ledgerEntries: LedgerEntry[];
  users: UserAccount[];
  notifications: AppNotification[];
  settings: CompanySettings;
  isDark: boolean;
  isDemoMode: boolean;
}

export type ModalState =
  | { type: 'none' }
  | { type: 'order'; editOrder?: Order | null }
  | { type: 'order-detail'; order: Order }
  | { type: 'statement'; partyType: 'customer' | 'supplier'; partyId: string }
  | { type: 'payment'; mode: 'receipt' | 'disbursement'; partyId?: string }
  | { type: 'expense' }
  | { type: 'transfer'; fromId?: string; toId?: string }
  | { type: 'user'; editUser?: UserAccount | null }
  | { type: 'product'; editProduct?: Product | null }
  | { type: 'stock-audit'; product?: Product | null }
  | { type: 'barcode-batch'; productIds?: string[] }
  | { type: 'add-customer'; editCustomer?: Customer | null }
  | { type: 'add-supplier'; editSupplier?: Supplier | null }
  | { type: 'supply-order'; supplier?: Supplier | null }
  | { type: 'supplier-return'; supplier?: Supplier | null };

interface CreateOrderInput {
  customerId: string;
  customerInfo?: CustomerInfo;
  saveAsNewCustomer?: boolean;
  items: OrderItem[];
  discount: number;
  paymentMethod: PaymentMethod;
  status?: OrderStatus;
  source: 'POS' | 'مبيعات';
  shippingCompany?: ShippingCompany;
  trackingNumber?: string;
  shippingCost?: number;
  shippingPayer?: ShippingPayer;
  extraExpenses?: number;
  extraExpensesPayer?: ShippingPayer;
  depositAmount?: number;
  notes?: string;
}

interface RecordPaymentInput {
  mode: 'receipt' | 'disbursement';
  partyId: string;
  orderId?: string;
  amount: number;
  accountId: string;
  date: string;
  reference?: string;
  notes?: string;
}

interface SupplierReturnInput {
  supplierId: string;
  productId: string;
  qty: number;
  unitPrice: number;
  refundType: 'cash' | 'credit_deduction';
  accountId: string;
  notes?: string;
}

interface AddExpenseInput {
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentSourceId: string;
  paymentSourceLabel?: string;
  beneficiary: string;
  beneficiaryPhone?: string;
  isRecurring: boolean;
  recurringDay?: string;
  startDate?: string;
  attachmentName?: string;
  notes?: string;
}

interface TransferFundsInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  fees: number;
  feeBearer: 'source' | 'destination' | 'company_expense';
  reference: string;
  notes: string;
}

interface ERPContextValue extends ERPState {
  activePath: NavPath;
  setActivePath: (path: NavPath) => void;
  modal: ModalState;
  openModal: (modal: ModalState) => void;
  closeModal: () => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isAiOpen: boolean;
  setIsAiOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  showToast: (title: string, subtitle?: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  toggleDark: () => void;
  toggleDemoMode: () => void;
  resetDemoData: () => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  createOrder: (input: CreateOrderInput) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  addProduct: (product: Omit<Product, 'id'>) => Product;
  updateProduct: (product: Product) => void;
  adjustStock: (productId: string, delta: number, reason: string) => void;
  addCustomer: (customer: Omit<Customer, 'id' | 'code' | 'totalPurchases' | 'lastOrderDate'>) => Customer;
  updateCustomer: (customer: Customer) => void;
  addSupplier: (supplier: Omit<Supplier, 'id' | 'code' | 'totalSupplied' | 'lastSupplyDate'>) => Supplier;
  updateSupplier: (supplier: Supplier) => void;
  recordSupplyPurchase: (supplierId: string, amount: number, paidNow: number, accountId: string, notes: string) => void;
  recordSupplierReturn: (input: SupplierReturnInput) => void;
  recordPayment: (input: RecordPaymentInput) => void;
  addExpense: (input: AddExpenseInput) => void;
  updateRecurringRule: (ruleId: string, baseAmount: number, deductionDay?: number) => void;
  toggleRecurringRule: (ruleId: string) => void;
  runDueRecurringExpenses: (forceNextMonth?: boolean) => number;
  transferFunds: (input: TransferFundsInput) => void;
  adjustTreasuryBalance: (newBalance: number, reason?: string) => void;
  addUser: (user: Omit<UserAccount, 'id' | 'lastActive'>) => void;
  updateUser: (user: UserAccount) => void;
  toggleUserStatus: (userId: string) => void;
  updateSettings: (partial: Partial<CompanySettings>) => void;
  exportJsonBackup: () => void;
  importJsonBackup: (rawJsonText: string, mode?: 'replace' | 'merge') => ParsedBackupResult;
}

const DEFAULT_STATE: ERPState = {
  products: INITIAL_PRODUCTS,
  orders: INITIAL_ORDERS,
  customers: INITIAL_CUSTOMERS,
  suppliers: INITIAL_SUPPLIERS,
  expenses: INITIAL_EXPENSES,
  recurringRules: INITIAL_RECURRING_RULES,
  treasuryAccounts: INITIAL_TREASURY_ACCOUNTS,
  transactions: INITIAL_TRANSACTIONS,
  ledgerEntries: INITIAL_LEDGER_ENTRIES,
  users: INITIAL_USERS,
  notifications: INITIAL_NOTIFICATIONS,
  settings: INITIAL_SETTINGS,
  isDark: false,
  isDemoMode: true,
};

function loadInitialState(): ERPState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ERPState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      recurringRules: parsed.recurringRules ?? INITIAL_RECURRING_RULES,
      settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}), currency: 'ج.م (EGP)' },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function getCurrentMonthKey(dateObj = new Date()): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function applyDueRecurring(prev: ERPState, targetMonthKey: string, forceAllActive = false): { nextState: ERPState; createdCount: number } {
  const todayIso = getTodayIsoDate();
  const todayDay = new Date().getDate();
  const time = getCurrentTimeAr();

  let createdCount = 0;
  let updatedAccounts = [...prev.treasuryAccounts];
  const newExpenses: Expense[] = [];
  const newTransactions: TreasuryTransaction[] = [];

  const updatedRules = prev.recurringRules.map((rule) => {
    if (!rule.isActive) return rule;
    if (rule.startDate > todayIso && !forceAllActive) return rule;
    if (rule.lastGeneratedMonth && rule.lastGeneratedMonth >= targetMonthKey && !forceAllActive) {
      return rule;
    }
    if (!forceAllActive && todayDay < rule.deductionDay) {
      return rule;
    }

    createdCount += 1;
    const voucher = `EXP-${targetMonthKey.replace('-', '')}-${Math.floor(100 + Math.random() * 899)}`;
    let accBalanceAfter = 0;
    updatedAccounts = updatedAccounts.map((acc) => {
      if (acc.id !== rule.paymentSourceId) return acc;
      accBalanceAfter = Math.max(0, acc.balance - rule.baseAmount);
      return { ...acc, balance: accBalanceAfter };
    });

    const generatedDate = `${targetMonthKey}-${String(Math.min(28, rule.deductionDay)).padStart(2, '0')}`;
    newExpenses.push({
      id: `exp-rec-${Date.now()}-${createdCount}`,
      voucherNumber: voucher,
      title: `${rule.title} (دورة ${targetMonthKey})`,
      category: rule.category,
      amount: rule.baseAmount,
      date: generatedDate,
      paymentSourceId: rule.paymentSourceId,
      paymentSourceLabel: rule.paymentSourceLabel,
      beneficiary: rule.beneficiary,
      beneficiaryPhone: rule.beneficiaryPhone,
      isRecurring: true,
      recurringDay: String(rule.deductionDay),
      recurringRuleId: rule.id,
      notes: rule.notes || 'مصروف دوري مجدول تلقائياً',
    });

    newTransactions.push({
      id: `tr-rec-${Date.now()}-${createdCount}`,
      voucherNumber: `#${voucher}`,
      date: generatedDate,
      time,
      type: 'out',
      category: 'مصروفات دورية مجدولة',
      description: `${rule.title} (${targetMonthKey})`,
      partyName: rule.beneficiary,
      accountId: rule.paymentSourceId,
      accountName: rule.paymentSourceLabel,
      amount: rule.baseAmount,
      balanceAfter: accBalanceAfter,
      reference: voucher,
    });

    return { ...rule, lastGeneratedMonth: targetMonthKey };
  });

  if (createdCount === 0) {
    return { nextState: prev, createdCount: 0 };
  }

  return {
    createdCount,
    nextState: {
      ...prev,
      recurringRules: updatedRules,
      expenses: [...newExpenses, ...prev.expenses],
      treasuryAccounts: updatedAccounts,
      transactions: [...newTransactions, ...prev.transactions],
    },
  };
}

const ERPContext = createContext<ERPContextValue | null>(null);

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ERPState>(() => {
    const initial = loadInitialState();
    const { nextState } = applyDueRecurring(initial, getCurrentMonthKey(), false);
    return nextState;
  });

  const [activePath, setActivePath] = useState<NavPath>('dashboard');
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota failures
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.isDark);
  }, [state.isDark]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isSearchOpen) setIsSearchOpen(false);
        else if (modal.type !== 'none') setModal({ type: 'none' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, modal.type]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, subtitle?: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, subtitle, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const openModal = useCallback((m: ModalState) => setModal(m), []);
  const closeModal = useCallback(() => setModal({ type: 'none' }), []);

  const toggleDark = useCallback(() => {
    setState((prev) => ({ ...prev, isDark: !prev.isDark }));
  }, []);

  const toggleDemoMode = useCallback(() => {
    setState((prev) => ({ ...prev, isDemoMode: !prev.isDemoMode }));
    showToast('تم تحديث وضع العرض', 'النظام يعمل بكامل البيانات التفاعلية الحية', 'info');
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    showToast('تمت استعادة البيانات الافتراضية', 'تمت إعادة ضبط المخازن والخزينة والفواتير بنجاح');
  }, [showToast]);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const mapPaymentToAccountId = (method: PaymentMethod): string => {
    switch (method) {
      case 'إنستاباي':
        return 'acc-instapay';
      case 'فودافون كاش':
        return 'acc-wallet';
      case 'تحويل بنكي':
        return 'acc-bank';
      case 'كاش':
      default:
        return 'acc-cash';
    }
  };

  const createOrder = useCallback(
    (input: CreateOrderInput): Order => {
      const itemsWithCost: OrderItem[] = input.items.map((it) => {
        const prod = state.products.find((p) => p.id === it.productId);
        return {
          ...it,
          costPrice: prod ? prod.costPrice : (it.costPrice ?? 0),
        };
      });

      const subtotal = itemsWithCost.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
      const shippingCost = input.shippingCost ?? 0;
      const shippingPayer = input.shippingPayer ?? 'customer';
      const shippingAddedToCustomer = shippingPayer === 'customer' ? shippingCost : 0;
      const extraExpenses = input.extraExpenses ?? 0;
      const extraExpensesPayer = input.extraExpensesPayer ?? 'customer';
      const extraAddedToCustomer = extraExpensesPayer === 'customer' ? extraExpenses : 0;
      const total = Math.max(0, subtotal - input.discount + shippingAddedToCustomer + extraAddedToCustomer);
      const deposit = Math.min(total, Math.max(0, input.depositAmount ?? 0));

      const orderNum =
        input.source === 'POS'
          ? `#INV-${Math.floor(98215 + Math.random() * 900)}`
          : `#ORD-2025-${Math.floor(892 + Math.random() * 100)}`;

      const existingCust = state.customers.find((c) => c.id === input.customerId);
      const resolvedInfo: CustomerInfo = input.customerInfo
        ? {
            name: input.customerInfo.name.trim() || 'عميل نقدي عام',
            phone: input.customerInfo.phone.trim() || '—',
            governorate: input.customerInfo.governorate?.trim() || undefined,
            address: input.customerInfo.address?.trim() || undefined,
          }
        : {
            name: existingCust ? existingCust.name : 'عميل نقدي عام (Cash Walk-in)',
            phone: existingCust ? existingCust.phone : '—',
            governorate: existingCust?.governorate,
            address: existingCust?.address,
          };

      const today = getTodayIsoDate();
      const time = getCurrentTimeAr();

      const resolvedStatus: OrderStatus =
        input.status ??
        (input.shippingCompany && input.shippingCompany !== 'بدون شحن'
          ? 'قيد الشحن'
          : input.paymentMethod === 'آجل'
          ? 'آجل'
          : 'مكتمل');

      const isPendingOrder =
        input.paymentMethod === 'آجل' ||
        resolvedStatus === 'قيد الشحن' ||
        resolvedStatus === 'قيد الانتظار' ||
        resolvedStatus === 'قيد التجهيز' ||
        resolvedStatus === 'آجل';
      const collectedNow = isPendingOrder ? deposit : total;
      const addedBalance = Math.max(0, total - collectedNow);

      let finalCustomerId = input.customerId;
      let newCustomerRecord: Customer | null = null;
      if (!existingCust && input.saveAsNewCustomer && resolvedInfo.name.trim()) {
        finalCustomerId = `cust-${Date.now()}`;
        newCustomerRecord = {
          id: finalCustomerId,
          code: `CUS-${Math.floor(800 + Math.random() * 199)}`,
          name: resolvedInfo.name,
          phone: resolvedInfo.phone,
          email: 'client@mail.com',
          type: input.paymentMethod === 'آجل' ? 'آجل' : 'نقدي',
          balance: addedBalance,
          totalPurchases: total,
          lastOrderDate: today,
          governorate: resolvedInfo.governorate,
          address: resolvedInfo.address || resolvedInfo.governorate || 'القاهرة',
        };
      }

      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: orderNum,
        date: today,
        time,
        customerId: finalCustomerId,
        customerName: resolvedInfo.name,
        customerPhone: resolvedInfo.phone,
        customerInfo: resolvedInfo,
        items: itemsWithCost,
        subtotal,
        discount: input.discount,
        total,
        paymentMethod: input.paymentMethod,
        status: resolvedStatus,
        source: input.source,
        shippingCompany: input.shippingCompany ?? 'بدون شحن',
        trackingNumber: input.trackingNumber,
        shippingCost,
        shippingPayer,
        extraExpenses,
        extraExpensesPayer,
        depositAmount: deposit,
        paidAmount: collectedNow,
        notes: input.notes,
      };

      setState((prev) => {
        const updatedProducts = prev.products.map((p) => {
          const ordered = itemsWithCost.find((it) => it.productId === p.id);
          if (!ordered) return p;
          return { ...p, stock: Math.max(0, p.stock - ordered.qty) };
        });

        const updatedCustomers = newCustomerRecord
          ? [newCustomerRecord, ...prev.customers]
          : prev.customers.map((c) => {
              if (c.id !== finalCustomerId) return c;
              return {
                ...c,
                totalPurchases: c.totalPurchases + total,
                lastOrderDate: today,
                balance: c.balance + addedBalance,
              };
            });

        let updatedAccounts = prev.treasuryAccounts;
        let updatedTransactions = prev.transactions;

        if (collectedNow > 0 && newOrder.status !== 'ملغي' && newOrder.status !== 'مرتجع شحن') {
          const targetAccId = mapPaymentToAccountId(
            input.paymentMethod === 'آجل' ? 'إنستاباي' : input.paymentMethod
          );
          let newAccBalance = 0;
          let accName = 'كاش / الدرج النقدي';
          updatedAccounts = prev.treasuryAccounts.map((acc) => {
            if (acc.id !== targetAccId) return acc;
            newAccBalance = acc.balance + collectedNow;
            accName = acc.shortName;
            return { ...acc, balance: newAccBalance };
          });

          const newTx: TreasuryTransaction = {
            id: `tr-${Date.now()}`,
            voucherNumber: `#RCV-${Math.floor(1000 + Math.random() * 8999)}`,
            date: today,
            time,
            type: 'in',
            category: isPendingOrder
              ? 'عربون شحن / طلب'
              : input.source === 'POS'
              ? 'مبيعات POS'
              : 'مبيعات فواتير',
            description: isPendingOrder
              ? `تحصيل عربون طلب ${orderNum} (${resolvedStatus})`
              : `تحصيل فاتورة ${orderNum} (${input.paymentMethod})`,
            partyName: resolvedInfo.name,
            accountId: targetAccId,
            accountName: accName,
            amount: collectedNow,
            balanceAfter: newAccBalance,
            reference: input.trackingNumber || orderNum,
          };
          updatedTransactions = [newTx, ...prev.transactions];
        }

        const shouldAddLedger = Boolean(existingCust || newCustomerRecord);
        const updatedLedger = shouldAddLedger
          ? [
              ...prev.ledgerEntries,
              {
                id: `led-${Date.now()}`,
                partyId: finalCustomerId,
                partyType: 'customer' as const,
                date: today,
                voucher: orderNum.replace('#', ''),
                type: 'invoice' as const,
                description: `فاتورة مبيعات (${input.paymentMethod})`,
                debit: total,
                credit: collectedNow,
              },
            ]
          : prev.ledgerEntries;

        return {
          ...prev,
          products: updatedProducts,
          customers: updatedCustomers,
          treasuryAccounts: updatedAccounts,
          transactions: updatedTransactions,
          ledgerEntries: updatedLedger,
          orders: [newOrder, ...prev.orders],
        };
      });

      showToast(
        `تم إصدار الفاتورة ${orderNum} بنجاح`,
        `الصافي ${total.toLocaleString('en-US')} ج.م — تم تحديث المخزون والخزينة`
      );
      return newOrder;
    },
    [state.customers, state.products, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const targetOrder = state.orders.find((o) => o.id === orderId);
      if (!targetOrder || targetOrder.status === status) return;

      const today = getTodayIsoDate();
      const time = getCurrentTimeAr();
      const wasCancelledOrReturned =
        targetOrder.status === 'ملغي' || targetOrder.status === 'مرتجع شحن';
      const isNowCancelledOrReturned = status === 'ملغي' || status === 'مرتجع شحن';
      const currentPaid = getOrderPaidAmount(targetOrder);
      const remainingUnpaid = Math.max(0, targetOrder.total - currentPaid);

      setState((prev) => {
        const ord = prev.orders.find((o) => o.id === orderId);
        if (!ord || ord.status === status) return prev;

        let updatedProducts = prev.products;
        let updatedCustomers = prev.customers;
        let updatedAccounts = prev.treasuryAccounts;
        let updatedTransactions = prev.transactions;
        let updatedLedger = prev.ledgerEntries;
        let nextPaidAmount = ord.paidAmount;

        // Transition to 'مكتمل' (Fulfilled / Delivered): collect any remaining balance into Treasury
        if (status === 'مكتمل') {
          if (wasCancelledOrReturned) {
            // Re-deduct stock if an order is restored from cancelled/returned to completed
            updatedProducts = prev.products.map((p) => {
              const ordered = ord.items.find((it) => it.productId === p.id);
              return ordered ? { ...p, stock: Math.max(0, p.stock - ordered.qty) } : p;
            });
          }

          if (remainingUnpaid > 0) {
            const targetAccId = mapPaymentToAccountId(
              ord.paymentMethod === 'آجل' ? 'كاش' : ord.paymentMethod
            );
            let newAccBalance = 0;
            let accName = 'كاش / الدرج النقدي';
            updatedAccounts = prev.treasuryAccounts.map((acc) => {
              if (acc.id !== targetAccId) return acc;
              newAccBalance = acc.balance + remainingUnpaid;
              accName = acc.shortName;
              return { ...acc, balance: newAccBalance };
            });

            const voucher = `RCV-${Math.floor(202500 + Math.random() * 999)}`;
            const newTx: TreasuryTransaction = {
              id: `tr-${Date.now()}`,
              voucherNumber: `#${voucher}`,
              date: today,
              time,
              type: 'in',
              category: 'تحصيل متبقي فاتورة',
              description: `تحصيل متبقي فاتورة ${ord.orderNumber} عند إتمام التسليم`,
              partyName: ord.customerName,
              accountId: targetAccId,
              accountName: accName,
              amount: remainingUnpaid,
              balanceAfter: newAccBalance,
              reference: ord.trackingNumber || ord.orderNumber,
            };
            updatedTransactions = [newTx, ...prev.transactions];

            updatedCustomers = prev.customers.map((c) =>
              c.id === ord.customerId
                ? { ...c, balance: Math.max(0, c.balance - remainingUnpaid) }
                : c
            );

            if (prev.customers.some((c) => c.id === ord.customerId)) {
              updatedLedger = [
                ...prev.ledgerEntries,
                {
                  id: `led-${Date.now()}`,
                  partyId: ord.customerId,
                  partyType: 'customer',
                  date: today,
                  voucher,
                  type: 'payment',
                  description: `تحصيل متبقي فاتورة ${ord.orderNumber} (${accName})`,
                  debit: 0,
                  credit: remainingUnpaid,
                },
              ];
            }
          }
          nextPaidAmount = ord.total;
        } else if (isNowCancelledOrReturned && !wasCancelledOrReturned) {
          // Transition to Cancelled or Shipping Return: restore stock & reverse unpaid receivable (retained deposit stays)
          updatedProducts = prev.products.map((p) => {
            const ordered = ord.items.find((it) => it.productId === p.id);
            return ordered ? { ...p, stock: p.stock + ordered.qty } : p;
          });

          if (remainingUnpaid > 0) {
            updatedCustomers = prev.customers.map((c) =>
              c.id === ord.customerId
                ? { ...c, balance: Math.max(0, c.balance - remainingUnpaid) }
                : c
            );
            if (prev.customers.some((c) => c.id === ord.customerId)) {
              updatedLedger = [
                ...prev.ledgerEntries,
                {
                  id: `led-${Date.now()}`,
                  partyId: ord.customerId,
                  partyType: 'customer',
                  date: today,
                  voucher: ord.orderNumber.replace('#', ''),
                  type: 'return',
                  description: `تسوية مديونية طلب (${status}) — ${ord.orderNumber}`,
                  debit: 0,
                  credit: remainingUnpaid,
                },
              ];
            }
          }
          nextPaidAmount = currentPaid;
        }

        const updatedOrders = prev.orders.map((o) =>
          o.id === orderId ? { ...o, status, paidAmount: nextPaidAmount } : o
        );

        return {
          ...prev,
          products: updatedProducts,
          customers: updatedCustomers,
          treasuryAccounts: updatedAccounts,
          transactions: updatedTransactions,
          ledgerEntries: updatedLedger,
          orders: updatedOrders,
        };
      });

      if (status === 'مكتمل' && remainingUnpaid > 0) {
        showToast(
          `تم تسليم الطلب ${targetOrder.orderNumber} وتحصيل المتبقي`,
          `تم إضافة ${remainingUnpaid.toLocaleString('en-US')} ج.م إلى الخزينة وتحديث حساب العميل`
        );
      } else if (isNowCancelledOrReturned && !wasCancelledOrReturned) {
        showToast(
          `تم تحديث حالة الطلب إلى "${status}"`,
          'تمت إعادة الكميات للمخزن وتعديل حساب العميل',
          'warning'
        );
      } else {
        showToast('تم تحديث حالة الطلب والشحن', `الحالة الجديدة: ${status}`, 'info');
      }
    },
    [state.orders, showToast]
  );

  const addProduct = useCallback(
    (product: Omit<Product, 'id'>): Product => {
      const created: Product = { ...product, id: `prd-${Date.now()}` };
      setState((prev) => ({ ...prev, products: [created, ...prev.products] }));
      showToast('تم حفظ الصنف بنجاح', `${created.name} (${created.sku})`);
      return created;
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (product: Product) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === product.id ? product : p)),
      }));
      showToast('تم تحديث بيانات الصنف', product.name);
    },
    [showToast]
  );

  const adjustStock = useCallback(
    (productId: string, delta: number, reason: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p
        ),
      }));
      showToast(
        'تم حفظ تعديل كمية المخزون',
        `${delta >= 0 ? `+${delta}` : delta} قطعة — ${reason || 'تعديل كمية'}`
      );
    },
    [showToast]
  );

  const addCustomer = useCallback(
    (customer: Omit<Customer, 'id' | 'code' | 'totalPurchases' | 'lastOrderDate'>): Customer => {
      const created: Customer = {
        ...customer,
        id: `cust-${Date.now()}`,
        code: `CUS-${Math.floor(800 + Math.random() * 199)}`,
        totalPurchases: 0,
        lastOrderDate: getTodayIsoDate(),
      };
      setState((prev) => ({ ...prev, customers: [created, ...prev.customers] }));
      showToast('تم تسجيل العميل بنجاح', `${created.name} (${created.code})`);
      return created;
    },
    [showToast]
  );

  const updateCustomer = useCallback(
    (customer: Customer) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === customer.id ? customer : c)),
      }));
      showToast('تم تحديث بيانات العميل', customer.name);
    },
    [showToast]
  );

  const addSupplier = useCallback(
    (supplier: Omit<Supplier, 'id' | 'code' | 'totalSupplied' | 'lastSupplyDate'>): Supplier => {
      const created: Supplier = {
        ...supplier,
        id: `sup-${Date.now()}`,
        code: `SUP-${Math.floor(105 + Math.random() * 890)}`,
        totalSupplied: 0,
        lastSupplyDate: getTodayIsoDate(),
      };
      setState((prev) => ({ ...prev, suppliers: [created, ...prev.suppliers] }));
      showToast('تمت إضافة المورد بنجاح', created.name);
      return created;
    },
    [showToast]
  );

  const updateSupplier = useCallback(
    (supplier: Supplier) => {
      setState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) => (s.id === supplier.id ? supplier : s)),
      }));
      showToast('تم تحديث بيانات المورد', supplier.name);
    },
    [showToast]
  );

  const recordSupplyPurchase = useCallback(
    (supplierId: string, amount: number, paidNow: number, accountId: string, notes: string) => {
      const today = getTodayIsoDate();
      const time = getCurrentTimeAr();
      const voucher = `PUR-${Math.floor(202500 + Math.random() * 900)}`;

      setState((prev) => {
        const sup = prev.suppliers.find((s) => s.id === supplierId);
        const remaining = Math.max(0, amount - paidNow);

        const updatedSuppliers = prev.suppliers.map((s) =>
          s.id === supplierId
            ? {
                ...s,
                totalSupplied: s.totalSupplied + amount,
                balance: s.balance + remaining,
                lastSupplyDate: today,
              }
            : s
        );

        let accName = 'كاش / الدرج النقدي';
        let newAccBal = 0;
        const updatedAccounts = prev.treasuryAccounts.map((a) => {
          if (a.id !== accountId || paidNow <= 0) return a;
          accName = a.shortName;
          newAccBal = Math.max(0, a.balance - paidNow);
          return { ...a, balance: newAccBal };
        });

        const updatedTransactions =
          paidNow > 0
            ? [
                {
                  id: `tr-${Date.now()}`,
                  voucherNumber: `#${voucher}`,
                  date: today,
                  time,
                  type: 'out' as const,
                  category: 'فاتورة توريد بضاعة',
                  description: notes || `سداد دفعة توريد (${sup?.name ?? ''})`,
                  partyName: sup?.name ?? 'مورد',
                  accountId,
                  accountName: accName,
                  amount: paidNow,
                  balanceAfter: newAccBal,
                  reference: voucher,
                },
                ...prev.transactions,
              ]
            : prev.transactions;

        const updatedLedger = [
          ...prev.ledgerEntries,
          {
            id: `led-${Date.now()}`,
            partyId: supplierId,
            partyType: 'supplier' as const,
            date: today,
            voucher,
            type: 'invoice' as const,
            description: notes || 'فاتورة توريد مشتريات بضاعة',
            debit: paidNow,
            credit: amount,
          },
        ];

        return {
          ...prev,
          suppliers: updatedSuppliers,
          treasuryAccounts: updatedAccounts,
          transactions: updatedTransactions,
          ledgerEntries: updatedLedger,
        };
      });
      showToast('تم تسجيل فاتورة التوريد بنجاح', `قيمة التوريد ${amount.toLocaleString('en-US')} ج.م`);
    },
    [showToast]
  );

  const recordSupplierReturn = useCallback(
    (input: SupplierReturnInput) => {
      const today = getTodayIsoDate();
      const time = getCurrentTimeAr();
      const voucher = `RET-${Math.floor(202500 + Math.random() * 900)}`;
      const totalReturn = Math.max(0, input.qty * input.unitPrice);

      setState((prev) => {
        const sup = prev.suppliers.find((s) => s.id === input.supplierId);
        const prod = prev.products.find((p) => p.id === input.productId);

        const updatedProducts = prev.products.map((p) =>
          p.id === input.productId ? { ...p, stock: Math.max(0, p.stock - input.qty) } : p
        );

        const updatedSuppliers = prev.suppliers.map((s) =>
          s.id === input.supplierId && input.refundType === 'credit_deduction'
            ? { ...s, balance: Math.max(0, s.balance - totalReturn) }
            : s
        );

        let accName = 'كاش / الدرج النقدي';
        let newAccBal = 0;
        const updatedAccounts =
          input.refundType === 'cash'
            ? prev.treasuryAccounts.map((a) => {
                if (a.id !== input.accountId) return a;
                accName = a.shortName;
                newAccBal = a.balance + totalReturn;
                return { ...a, balance: newAccBal };
              })
            : prev.treasuryAccounts;

        const updatedTransactions =
          input.refundType === 'cash'
            ? [
                {
                  id: `tr-${Date.now()}`,
                  voucherNumber: `#${voucher}`,
                  date: today,
                  time,
                  type: 'in' as const,
                  category: 'مرتجع مشتريات لمورد',
                  description:
                    input.notes ||
                    `استرداد نقدي لمرتجع (${prod?.name ?? 'صنف'} × ${input.qty}) من ${sup?.name ?? 'مورد'}`,
                  partyName: sup?.name ?? 'مورد',
                  accountId: input.accountId,
                  accountName: accName,
                  amount: totalReturn,
                  balanceAfter: newAccBal,
                  reference: voucher,
                },
                ...prev.transactions,
              ]
            : prev.transactions;

        const newLedger: LedgerEntry = {
          id: `led-${Date.now()}`,
          partyId: input.supplierId,
          partyType: 'supplier',
          date: today,
          voucher,
          type: 'return',
          description:
            input.notes ||
            `مرتجع بضاعة (${prod?.name ?? ''} × ${input.qty}) — ${
              input.refundType === 'cash' ? `استرداد نقدي (${accName})` : 'خصم من رصيد المورد الدائن'
            }`,
          debit: input.refundType === 'credit_deduction' ? totalReturn : 0,
          credit: 0,
        };

        return {
          ...prev,
          products: updatedProducts,
          suppliers: updatedSuppliers,
          treasuryAccounts: updatedAccounts,
          transactions: updatedTransactions,
          ledgerEntries: [...prev.ledgerEntries, newLedger],
        };
      });

      showToast(
        'تم تسجيل مرتجع المورد بنجاح',
        input.refundType === 'cash'
          ? `تمت إضافة ${totalReturn.toLocaleString('en-US')} ج.م إلى الخزينة وتحديث المخزون`
          : `تم خصم ${totalReturn.toLocaleString('en-US')} ج.م من مستحقات المورد وتحديث المخزون`
      );
    },
    [showToast]
  );

  const recordPayment = useCallback(
    (input: RecordPaymentInput) => {
      const time = getCurrentTimeAr();
      const voucher =
        input.mode === 'receipt'
          ? `RCV-${Math.floor(202500 + Math.random() * 999)}`
          : `PAY-${Math.floor(202500 + Math.random() * 999)}`;

      setState((prev) => {
        const isReceipt = input.mode === 'receipt';
        let partyName = 'طرف تعامل';
        let linkedOrderNumber = '';

        const updatedOrders =
          isReceipt && input.orderId
            ? prev.orders.map((ord) => {
                if (ord.id !== input.orderId) return ord;
                linkedOrderNumber = ord.orderNumber;
                const currentPaid = getOrderPaidAmount(ord);
                const nextPaid = Math.min(ord.total, currentPaid + input.amount);
                const nextStatus: OrderStatus =
                  nextPaid >= ord.total && ord.status === 'آجل' ? 'مكتمل' : ord.status;
                return { ...ord, paidAmount: nextPaid, status: nextStatus };
              })
            : prev.orders;

        const updatedCustomers = isReceipt
          ? prev.customers.map((c) => {
              if (c.id !== input.partyId) return c;
              partyName = c.name;
              return { ...c, balance: Math.max(0, c.balance - input.amount) };
            })
          : prev.customers;

        const updatedSuppliers = !isReceipt
          ? prev.suppliers.map((s) => {
              if (s.id !== input.partyId) return s;
              partyName = s.name;
              return { ...s, balance: Math.max(0, s.balance - input.amount) };
            })
          : prev.suppliers;

        let accName = 'كاش / الدرج النقدي';
        let newBalance = 0;
        const updatedAccounts = prev.treasuryAccounts.map((acc) => {
          if (acc.id !== input.accountId) return acc;
          accName = acc.shortName;
          newBalance = isReceipt ? acc.balance + input.amount : Math.max(0, acc.balance - input.amount);
          return { ...acc, balance: newBalance };
        });

        const invoiceSuffix = linkedOrderNumber ? ` — فاتورة ${linkedOrderNumber}` : '';
        const newTx: TreasuryTransaction = {
          id: `tr-${Date.now()}`,
          voucherNumber: `#${voucher}`,
          date: input.date || getTodayIsoDate(),
          time,
          type: isReceipt ? 'in' : 'out',
          category: isReceipt ? 'استلام فلوس من عميل' : 'دفع فلوس لمورد',
          description:
            input.notes ||
            (isReceipt
              ? `استلام دفعة من ${partyName}${invoiceSuffix}`
              : `دفع حساب ${partyName}`),
          partyName,
          accountId: input.accountId,
          accountName: accName,
          amount: input.amount,
          balanceAfter: newBalance,
          reference: input.reference || linkedOrderNumber || voucher,
        };

        const newLedger: LedgerEntry = {
          id: `led-${Date.now()}`,
          partyId: input.partyId,
          partyType: isReceipt ? 'customer' : 'supplier',
          date: input.date || getTodayIsoDate(),
          voucher,
          type: 'payment',
          description:
            input.notes ||
            (isReceipt ? `استلام فلوس (${accName})${invoiceSuffix}` : `دفع فلوس (${accName})`),
          debit: isReceipt ? 0 : input.amount,
          credit: isReceipt ? input.amount : 0,
        };

        return {
          ...prev,
          orders: updatedOrders,
          customers: updatedCustomers,
          suppliers: updatedSuppliers,
          treasuryAccounts: updatedAccounts,
          transactions: [newTx, ...prev.transactions],
          ledgerEntries: [...prev.ledgerEntries, newLedger],
        };
      });

      showToast(
        input.mode === 'receipt' ? 'تم استلام الفلوس وتحديث الحساب' : 'تم تسجيل الدفعة للمورد بنجاح',
        `المبلغ: ${input.amount.toLocaleString('en-US')} ج.م`
      );
    },
    [showToast]
  );

  const addExpense = useCallback(
    (input: AddExpenseInput) => {
      const time = getCurrentTimeAr();
      const voucher = `EXP-${Math.floor(20250142 + Math.random() * 800)}`;
      const account = state.treasuryAccounts.find((a) => a.id === input.paymentSourceId);
      const sourceLabel = account ? account.shortName : (input.paymentSourceLabel ?? 'كاش / الدرج النقدي');
      const ruleId = input.isRecurring ? `rec-${Date.now()}` : undefined;
      const deductionDayNum =
        input.recurringDay === 'last' ? 28 : Math.max(1, Math.min(28, Number(input.recurringDay) || 1));

      const created: Expense = {
        id: `exp-${Date.now()}`,
        voucherNumber: voucher,
        title: input.title,
        category: input.category,
        amount: input.amount,
        date: input.date,
        paymentSourceId: input.paymentSourceId,
        paymentSourceLabel: sourceLabel,
        beneficiary: input.beneficiary,
        beneficiaryPhone: input.beneficiaryPhone,
        isRecurring: input.isRecurring,
        recurringDay: input.recurringDay,
        recurringRuleId: ruleId,
        attachmentName: input.attachmentName,
        notes: input.notes,
      };

      setState((prev) => {
        let newBalance = 0;
        const updatedAccounts = prev.treasuryAccounts.map((acc) => {
          if (acc.id !== input.paymentSourceId) return acc;
          newBalance = Math.max(0, acc.balance - input.amount);
          return { ...acc, balance: newBalance };
        });

        const newTx: TreasuryTransaction = {
          id: `tr-${Date.now()}`,
          voucherNumber: `#${voucher}`,
          date: input.date || getTodayIsoDate(),
          time,
          type: 'out',
          category: input.isRecurring ? 'مصروفات دورية مجدولة' : 'مصروفات تشغيلية',
          description: input.title,
          partyName: input.beneficiary,
          accountId: input.paymentSourceId,
          accountName: sourceLabel,
          amount: input.amount,
          balanceAfter: newBalance,
          reference: voucher,
        };

        const updatedRules: RecurringExpenseRule[] =
          input.isRecurring && ruleId
            ? [
                {
                  id: ruleId,
                  title: input.title,
                  category: input.category,
                  baseAmount: input.amount,
                  deductionDay: deductionDayNum,
                  startDate: input.startDate || input.date || getTodayIsoDate(),
                  paymentSourceId: input.paymentSourceId,
                  paymentSourceLabel: sourceLabel,
                  beneficiary: input.beneficiary,
                  beneficiaryPhone: input.beneficiaryPhone,
                  isActive: true,
                  lastGeneratedMonth: (input.date || getTodayIsoDate()).slice(0, 7),
                  notes: input.notes,
                },
                ...prev.recurringRules,
              ]
            : prev.recurringRules;

        return {
          ...prev,
          expenses: [created, ...prev.expenses],
          recurringRules: updatedRules,
          treasuryAccounts: updatedAccounts,
          transactions: [newTx, ...prev.transactions],
        };
      });

      showToast(
        input.isRecurring ? 'تم حفظ المصروف وتثبيته شهرياً' : 'تم تسجيل المصروف بنجاح',
        `تم خصم ${input.amount.toLocaleString('en-US')} ج.م من الخزينة (${sourceLabel})`
      );
    },
    [state.treasuryAccounts, showToast]
  );

  const updateRecurringRule = useCallback(
    (ruleId: string, baseAmount: number, deductionDay?: number) => {
      setState((prev) => ({
        ...prev,
        recurringRules: prev.recurringRules.map((r) =>
          r.id === ruleId
            ? {
                ...r,
                baseAmount: Math.max(1, baseAmount),
                deductionDay: deductionDay ?? r.deductionDay,
              }
            : r
        ),
      }));
      showToast(
        'تم تحديث قيمة المصروف الشهري للأشهر الجاية',
        `المبلغ الجديد ${baseAmount.toLocaleString('en-US')} ج.م — المصاريف القديمة زي ما هي`
      );
    },
    [showToast]
  );

  const toggleRecurringRule = useCallback(
    (ruleId: string) => {
      setState((prev) => ({
        ...prev,
        recurringRules: prev.recurringRules.map((r) =>
          r.id === ruleId ? { ...r, isActive: !r.isActive } : r
        ),
      }));
      showToast('تم تحديث حالة المصروف الشهري', 'تم حفظ التعديل بنجاح', 'info');
    },
    [showToast]
  );

  const runDueRecurringExpenses = useCallback(
    (forceNextMonth = false): number => {
      let generated = 0;
      const now = new Date();
      if (forceNextMonth) {
        now.setMonth(now.getMonth() + 1);
      }
      const targetKey = getCurrentMonthKey(now);

      setState((prev) => {
        const { nextState, createdCount } = applyDueRecurring(prev, targetKey, forceNextMonth);
        generated = createdCount;
        return nextState;
      });

      if (generated > 0) {
        showToast(
          `تم تسجيل ${generated} مصاريف شهرية ثابتة`,
          `تم إضافتها لشهر ${targetKey} وخصمها من الخزينة`
        );
      } else {
        showToast('كل المصاريف الشهرية متسجلة بالفعل', 'مفيش مصاريف ثابتة ناقصة للشهر ده', 'info');
      }
      return generated;
    },
    [showToast]
  );

  const transferFunds = useCallback(
    (input: TransferFundsInput) => {
      const today = getTodayIsoDate();
      const time = getCurrentTimeAr();
      const voucher = `#TRF-2025-${Math.floor(46 + Math.random() * 900)}`;

      setState((prev) => {
        const fromAcc = prev.treasuryAccounts.find((a) => a.id === input.fromAccountId);
        const toAcc = prev.treasuryAccounts.find((a) => a.id === input.toAccountId);
        if (!fromAcc || !toAcc) return prev;

        const sourceDeduction =
          input.feeBearer === 'source' ? input.amount + input.fees : input.amount;
        const destAddition =
          input.feeBearer === 'destination' ? Math.max(0, input.amount - input.fees) : input.amount;

        let newDestBal = toAcc.balance + destAddition;

        const updatedAccounts = prev.treasuryAccounts.map((acc) => {
          if (acc.id === input.fromAccountId) {
            return { ...acc, balance: Math.max(0, acc.balance - sourceDeduction) };
          }
          if (acc.id === input.toAccountId) {
            newDestBal = acc.balance + destAddition;
            return { ...acc, balance: newDestBal };
          }
          return acc;
        });

        const newTx: TreasuryTransaction = {
          id: `tr-${Date.now()}`,
          voucherNumber: voucher,
          date: today,
          time,
          type: 'transfer',
          category: 'مناقلة داخلية',
          description: input.notes || `تحويل من ${fromAcc.shortName} إلى ${toAcc.shortName}`,
          partyName: 'تحويل داخلي معتمد',
          accountId: fromAcc.id,
          accountName: fromAcc.shortName,
          toAccountId: toAcc.id,
          toAccountName: toAcc.shortName,
          amount: input.amount,
          fees: input.fees,
          balanceAfter: newDestBal,
          reference: input.reference,
        };

        return {
          ...prev,
          treasuryAccounts: updatedAccounts,
          transactions: [newTx, ...prev.transactions],
        };
      });

      showToast(
        `تم التحويل بنجاح (${voucher})`,
        `تم تحويل ${input.amount.toLocaleString('en-US')} ج.م بنجاح`
      );
    },
    [showToast]
  );

  const adjustTreasuryBalance = useCallback(
    (newBalance: number, reason?: string) => {
      const target = Math.max(0, Number(newBalance) || 0);
      const today = getTodayIsoDate();
      const time = getCurrentTimeAr();
      const voucher = `#ADJ-${Math.floor(1000 + Math.random() * 8999)}`;

      setState((prev) => {
        const currentTotal = prev.treasuryAccounts.reduce((s, a) => s + a.balance, 0);
        const delta = target - currentTotal;
        const updatedAccounts = prev.treasuryAccounts.map((acc, index) =>
          index === 0 ? { ...acc, balance: target } : { ...acc, balance: 0 }
        );

        const adjTx: TreasuryTransaction = {
          id: `tr-adj-${Date.now()}`,
          voucherNumber: voucher,
          date: today,
          time,
          type: delta >= 0 ? 'in' : 'out',
          category: 'تعديل رصيد الخزينة (أدمين)',
          description: reason?.trim() || `تعديل رصيد الخزينة من ${currentTotal.toLocaleString('en-US')} إلى ${target.toLocaleString('en-US')} ج.م`,
          partyName: 'المدير العام (Admin)',
          accountId: updatedAccounts[0]?.id ?? 'acc-cash',
          accountName: 'الخزينة الرئيسية',
          amount: Math.abs(delta),
          balanceAfter: target,
          reference: voucher,
        };

        return {
          ...prev,
          treasuryAccounts: updatedAccounts,
          transactions: [adjTx, ...prev.transactions],
        };
      });

      showToast(
        'تم تعديل رصيد الخزينة بنجاح',
        `الرصيد الحالي في الخزينة: ${target.toLocaleString('en-US')} ج.م`
      );
    },
    [showToast]
  );

  const addUser = useCallback(
    (user: Omit<UserAccount, 'id' | 'lastActive'>) => {
      const created: UserAccount = {
        ...user,
        id: `usr-${Date.now()}`,
        lastActive: 'تمت الإضافة الآن',
      };
      setState((prev) => ({ ...prev, users: [created, ...prev.users] }));
      showToast('تم إنشاء حساب الموظف بنجاح', `${created.name} — ${created.roleLabel}`);
    },
    [showToast]
  );

  const updateUser = useCallback(
    (user: UserAccount) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === user.id ? user : u)),
      }));
      showToast('تم تحديث صلاحيات المستخدم', user.name);
    },
    [showToast]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u
        ),
      }));
      showToast('تم تحديث حالة الحساب', 'تم تطبيق حالة الصلاحية فوراً', 'info');
    },
    [showToast]
  );

  const updateSettings = useCallback(
    (partial: Partial<CompanySettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial, currency: 'ج.م (EGP)' },
      }));
      showToast('تم حفظ إعدادات النظام', 'تم تطبيق التغييرات على كافة الفروع');
    },
    [showToast]
  );

  const exportJsonBackup = useCallback(() => {
    downloadJsonBackup({
      products: state.products,
      orders: state.orders,
      customers: state.customers,
      suppliers: state.suppliers,
      expenses: state.expenses,
      treasuryAccounts: state.treasuryAccounts,
      recurringRules: state.recurringRules,
      transactions: state.transactions,
      ledgerEntries: state.ledgerEntries,
      users: state.users,
      settings: state.settings,
    });
    showToast(
      'تم تصدير النسخة الاحتياطية بنجاح',
      `aladdin_backup_${getTodayIsoDate()}.json — (${state.orders.length} طلب، ${state.customers.length} عميل، ${state.products.length} صنف)`
    );
  }, [state, showToast]);

  const importJsonBackup = useCallback(
    (rawJsonText: string, mode: 'replace' | 'merge' = 'replace'): ParsedBackupResult => {
      const parsed = parseAndNormalizeBackup(rawJsonText, state.settings);
      const mergeById = <T extends { id: string }>(incoming: T[] | undefined, existing: T[]): T[] => {
        if (!incoming || incoming.length === 0) return existing;
        if (mode === 'replace') return incoming;
        const map = new Map(existing.map((item) => [item.id, item]));
        for (const item of incoming) {
          map.set(item.id, item);
        }
        return Array.from(map.values());
      };

      setState((prev) => ({
        ...prev,
        products: mergeById(parsed.data.products, prev.products),
        orders: mergeById(parsed.data.orders, prev.orders),
        customers: mergeById(parsed.data.customers, prev.customers),
        suppliers: mergeById(parsed.data.suppliers, prev.suppliers),
        expenses: mergeById(parsed.data.expenses, prev.expenses),
        recurringRules: mergeById(parsed.data.recurringRules, prev.recurringRules),
        treasuryAccounts: parsed.data.treasuryAccounts ?? prev.treasuryAccounts,
        transactions: mergeById(parsed.data.transactions, prev.transactions),
        ledgerEntries: mergeById(parsed.data.ledgerEntries, prev.ledgerEntries),
        users: mergeById(parsed.data.users, prev.users),
        settings: parsed.data.settings ? { ...prev.settings, ...parsed.data.settings, currency: 'ج.م (EGP)' } : prev.settings,
      }));

      showToast(
        `تم استيراد ${parsed.summary.productsCount} منتج، ${parsed.summary.ordersCount} طلب، ${parsed.summary.customersCount} عميل بنجاح`,
        parsed.detectedFormat === 'legacy'
          ? 'تمت معالجة وتحويل ملف النسخة القديمة وتوافقه مع النظام بنجاح'
          : 'تمت استعادة ملف النسخة الاحتياطية بنجاح'
      );

      return parsed;
    },
    [state.settings, showToast]
  );

  return (
    <ERPContext.Provider
      value={{
        ...state,
        activePath,
        setActivePath,
        modal,
        openModal,
        closeModal,
        isSearchOpen,
        setIsSearchOpen,
        isAiOpen,
        setIsAiOpen,
        toasts,
        showToast,
        dismissToast,
        toggleDark,
        toggleDemoMode,
        resetDemoData,
        markAllNotificationsRead,
        markNotificationRead,
        createOrder,
        updateOrderStatus,
        addProduct,
        updateProduct,
        adjustStock,
        addCustomer,
        updateCustomer,
        addSupplier,
        updateSupplier,
        recordSupplyPurchase,
        recordSupplierReturn,
        recordPayment,
        addExpense,
        updateRecurringRule,
        toggleRecurringRule,
        runDueRecurringExpenses,
        transferFunds,
        adjustTreasuryBalance,
        addUser,
        updateUser,
        toggleUserStatus,
        updateSettings,
        exportJsonBackup,
        importJsonBackup,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};

export function useERP(): ERPContextValue {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}

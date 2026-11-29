import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AppNotification,
  Cheque,
  CompanySettings,
  Customer,
  Expense,
  ExpenseCategory,
  LedgerEntry,
  NavPath,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  Supplier,
  ToastMessage,
  TreasuryAccount,
  TreasuryTransaction,
  UserAccount,
} from '../types/erp';
import {
  INITIAL_CHEQUES,
  INITIAL_CUSTOMERS,
  INITIAL_EXPENSES,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
  INITIAL_TREASURY_ACCOUNTS,
  INITIAL_USERS,
} from '../data/seedData';
import { getCurrentTimeAr, getTodayIsoDate } from '../utils/format';

const STORAGE_KEY = 'aladdin_smart_erp_v1';

interface ERPState {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  suppliers: Supplier[];
  expenses: Expense[];
  treasuryAccounts: TreasuryAccount[];
  transactions: TreasuryTransaction[];
  cheques: Cheque[];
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
  | { type: 'add-customer' }
  | { type: 'add-supplier' }
  | { type: 'supply-order'; supplier?: Supplier | null };

interface CreateOrderInput {
  customerId: string;
  items: OrderItem[];
  discount: number;
  taxRate?: number;
  paymentMethod: PaymentMethod;
  status?: OrderStatus;
  source: 'POS' | 'مبيعات';
  notes?: string;
}

interface RecordPaymentInput {
  mode: 'receipt' | 'disbursement';
  partyId: string;
  amount: number;
  accountId: string;
  date: string;
  reference?: string;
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
  addSupplier: (supplier: Omit<Supplier, 'id' | 'code' | 'totalSupplied' | 'lastSupplyDate'>) => Supplier;
  recordSupplyPurchase: (supplierId: string, amount: number, paidNow: number, accountId: string, notes: string) => void;
  recordPayment: (input: RecordPaymentInput) => void;
  addExpense: (input: AddExpenseInput) => void;
  transferFunds: (input: TransferFundsInput) => void;
  addUser: (user: Omit<UserAccount, 'id' | 'lastActive'>) => void;
  updateUser: (user: UserAccount) => void;
  toggleUserStatus: (userId: string) => void;
  updateSettings: (partial: Partial<CompanySettings>) => void;
  collectCheque: (chequeId: string) => void;
}

const DEFAULT_STATE: ERPState = {
  products: INITIAL_PRODUCTS,
  orders: INITIAL_ORDERS,
  customers: INITIAL_CUSTOMERS,
  suppliers: INITIAL_SUPPLIERS,
  expenses: INITIAL_EXPENSES,
  treasuryAccounts: INITIAL_TREASURY_ACCOUNTS,
  transactions: INITIAL_TRANSACTIONS,
  cheques: INITIAL_CHEQUES,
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
      settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const ERPContext = createContext<ERPContextValue | null>(null);

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ERPState>(loadInitialState);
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

  // Global Ctrl+K shortcut for unified search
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
    setState((prev) => {
      const next = !prev.isDemoMode;
      return { ...prev, isDemoMode: next };
    });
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
      case 'فودافون كاش':
        return 'acc-instapay';
      case 'بطاقة بنكية':
        return 'acc-cib';
      case 'كاش':
      default:
        return 'acc-cash';
    }
  };

  const createOrder = useCallback(
    (input: CreateOrderInput): Order => {
      const subtotal = input.items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
      const taxRate = input.taxRate ?? state.settings.vatRate / 100;
      const tax = Math.round(subtotal * taxRate);
      const total = Math.max(0, subtotal + tax - input.discount);
      const orderNum =
        input.source === 'POS'
          ? `#INV-${Math.floor(98215 + Math.random() * 900)}`
          : `#ORD-2025-${Math.floor(892 + Math.random() * 100)}`;

      const cust = state.customers.find((c) => c.id === input.customerId);
      const customerName = cust ? cust.name : 'عميل نقدي عام (Cash Walk-in)';
      const customerPhone = cust ? cust.phone : '—';
      const today = getTodayIsoDate();
      const time = getCurrentTimeAr();

      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: orderNum,
        date: today,
        time,
        customerId: input.customerId,
        customerName,
        customerPhone,
        items: input.items,
        subtotal,
        tax,
        discount: input.discount,
        total,
        paymentMethod: input.paymentMethod,
        status: input.status ?? (input.paymentMethod === 'آجل' ? 'آجل' : 'مكتمل'),
        source: input.source,
        notes: input.notes,
      };

      setState((prev) => {
        // Deduct inventory
        const updatedProducts = prev.products.map((p) => {
          const ordered = input.items.find((it) => it.productId === p.id);
          if (!ordered) return p;
          return { ...p, stock: Math.max(0, p.stock - ordered.qty) };
        });

        // Update customer totals / balance if deferred
        const updatedCustomers = prev.customers.map((c) => {
          if (c.id !== input.customerId) return c;
          return {
            ...c,
            totalPurchases: c.totalPurchases + total,
            lastOrderDate: today,
            balance: input.paymentMethod === 'آجل' ? c.balance + total : c.balance,
          };
        });

        // Update treasury if paid (not آجل)
        let updatedAccounts = prev.treasuryAccounts;
        let updatedTransactions = prev.transactions;
        if (input.paymentMethod !== 'آجل' && newOrder.status !== 'ملغي') {
          const targetAccId = mapPaymentToAccountId(input.paymentMethod);
          let newAccBalance = 0;
          let accName = 'الخزينة الرئيسية';
          updatedAccounts = prev.treasuryAccounts.map((acc) => {
            if (acc.id !== targetAccId) return acc;
            newAccBalance = acc.balance + total;
            accName = acc.shortName;
            return { ...acc, balance: newAccBalance };
          });

          const newTx: TreasuryTransaction = {
            id: `tr-${Date.now()}`,
            voucherNumber: `#RCV-${Math.floor(1000 + Math.random() * 8999)}`,
            date: today,
            time,
            type: 'in',
            category: input.source === 'POS' ? 'مبيعات POS' : 'مبيعات فواتير',
            description: `تحصيل فاتورة ${orderNum} (${input.paymentMethod})`,
            partyName: customerName,
            accountId: targetAccId,
            accountName: accName,
            amount: total,
            balanceAfter: newAccBalance,
            reference: orderNum,
          };
          updatedTransactions = [newTx, ...prev.transactions];
        }

        // Add ledger entry if customer exists
        const updatedLedger =
          cust
            ? [
                ...prev.ledgerEntries,
                {
                  id: `led-${Date.now()}`,
                  partyId: cust.id,
                  partyType: 'customer' as const,
                  date: today,
                  voucher: orderNum.replace('#', ''),
                  type: 'invoice' as const,
                  description: `فاتورة مبيعات (${input.paymentMethod})`,
                  debit: total,
                  credit: input.paymentMethod === 'آجل' ? 0 : total,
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
        `الإجمالي ${total.toLocaleString('en-US')} ج.م — تم تحديث المخزون والخزينة`
      );
      return newOrder;
    },
    [state.customers, state.settings.vatRate, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
      showToast('تم تحديث حالة الطلب', `الحالة الجديدة: ${status}`, 'info');
    },
    [showToast]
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
        'تم اعتماد تسوية الجرد المخزني',
        `${delta >= 0 ? `+${delta}` : delta} وحدة — ${reason || 'تعديل جرد فوري'}`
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

        let accName = 'الخزينة';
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

        let accName = 'الخزينة';
        let newBalance = 0;
        const updatedAccounts = prev.treasuryAccounts.map((acc) => {
          if (acc.id !== input.accountId) return acc;
          accName = acc.shortName;
          newBalance = isReceipt ? acc.balance + input.amount : Math.max(0, acc.balance - input.amount);
          return { ...acc, balance: newBalance };
        });

        const newTx: TreasuryTransaction = {
          id: `tr-${Date.now()}`,
          voucherNumber: `#${voucher}`,
          date: input.date || getTodayIsoDate(),
          time,
          type: isReceipt ? 'in' : 'out',
          category: isReceipt ? 'سند قبض وتحصيل' : 'سند صرف لمورد',
          description: input.notes || (isReceipt ? `تحصيل دفعة من ${partyName}` : `سداد مستحقات ${partyName}`),
          partyName,
          accountId: input.accountId,
          accountName: accName,
          amount: input.amount,
          balanceAfter: newBalance,
          reference: input.reference || voucher,
        };

        const newLedger: LedgerEntry = {
          id: `led-${Date.now()}`,
          partyId: input.partyId,
          partyType: isReceipt ? 'customer' : 'supplier',
          date: input.date || getTodayIsoDate(),
          voucher,
          type: 'payment',
          description: input.notes || (isReceipt ? `سند قبض (${accName})` : `سند صرف (${accName})`),
          debit: isReceipt ? 0 : input.amount,
          credit: isReceipt ? input.amount : 0,
        };

        return {
          ...prev,
          customers: updatedCustomers,
          suppliers: updatedSuppliers,
          treasuryAccounts: updatedAccounts,
          transactions: [newTx, ...prev.transactions],
          ledgerEntries: [...prev.ledgerEntries, newLedger],
        };
      });

      showToast(
        input.mode === 'receipt' ? 'تم تسجيل سند القبض وتحديث الرصيد' : 'تم تسجيل سند الصرف بنجاح',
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
      const sourceLabel = account ? account.shortName : (input.paymentSourceLabel ?? 'الخزينة الرئيسية');

      const created: Expense = {
        ...input,
        id: `exp-${Date.now()}`,
        voucherNumber: voucher,
        paymentSourceLabel: sourceLabel,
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
          category: 'مصروفات تشغيلية',
          description: input.title,
          partyName: input.beneficiary,
          accountId: input.paymentSourceId,
          accountName: sourceLabel,
          amount: input.amount,
          balanceAfter: newBalance,
          reference: voucher,
        };

        return {
          ...prev,
          expenses: [created, ...prev.expenses],
          treasuryAccounts: updatedAccounts,
          transactions: [newTx, ...prev.transactions],
        };
      });

      showToast('تم تسجيل سند الصرف بنجاح!', `تم خصم ${input.amount.toLocaleString('en-US')} ج.م من ${sourceLabel}`);
    },
    [state.treasuryAccounts, showToast]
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
        `تم الترحيل بنجاح (${voucher})`,
        `تم تحويل ${input.amount.toLocaleString('en-US')} ج.م وترحيل الأرصدة فوراً`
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
        settings: { ...prev.settings, ...partial },
      }));
      showToast('تم حفظ إعدادات النظام', 'تم تطبيق التغييرات على كافة الفروع');
    },
    [showToast]
  );

  const collectCheque = useCallback(
    (chequeId: string) => {
      setState((prev) => {
        const chq = prev.cheques.find((c) => c.id === chequeId);
        if (!chq || chq.status === 'محصل') return prev;
        const delta = chq.type === 'receivable' ? chq.amount : -chq.amount;
        let newBal = 0;
        const updatedAccounts = prev.treasuryAccounts.map((acc) => {
          if (acc.id !== 'acc-cib') return acc;
          newBal = Math.max(0, acc.balance + delta);
          return { ...acc, balance: newBal };
        });
        const newTx: TreasuryTransaction = {
          id: `tr-${Date.now()}`,
          voucherNumber: `#${chq.number}`,
          date: getTodayIsoDate(),
          time: getCurrentTimeAr(),
          type: chq.type === 'receivable' ? 'in' : 'out',
          category: 'تحصيل/صرف شيك بنكي',
          description: `تسوية شيك رقم ${chq.number} (${chq.bank})`,
          partyName: chq.partyName,
          accountId: 'acc-cib',
          accountName: 'حساب بنك CIB',
          amount: chq.amount,
          balanceAfter: newBal,
          reference: chq.number,
        };
        return {
          ...prev,
          cheques: prev.cheques.map((c) => (c.id === chequeId ? { ...c, status: 'محصل' } : c)),
          treasuryAccounts: updatedAccounts,
          transactions: [newTx, ...prev.transactions],
        };
      });
      showToast('تمت تسوية الشيك البنكي', 'تم ترحيل قيمة الشيك إلى حساب بنك CIB');
    },
    [showToast]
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
        addSupplier,
        recordSupplyPurchase,
        recordPayment,
        addExpense,
        transferFunds,
        addUser,
        updateUser,
        toggleUserStatus,
        updateSettings,
        collectCheque,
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

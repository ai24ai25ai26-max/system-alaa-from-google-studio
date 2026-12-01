export type NavPath =
  | 'dashboard'
  | 'orders-sales'
  | 'pos-cashier'
  | 'inventory'
  | 'customers'
  | 'suppliers'
  | 'expenses'
  | 'treasury'
  | 'reports'
  | 'user-management'
  | 'settings';

export type OrderStatus =
  | 'مكتمل'
  | 'قيد التجهيز'
  | 'قيد الانتظار'
  | 'قيد الشحن'
  | 'مستلم'
  | 'مرتجع شحن'
  | 'آجل'
  | 'ملغي';

export type PaymentMethod =
  | 'كاش'
  | 'إنستاباي'
  | 'فودافون كاش'
  | 'تحويل بنكي'
  | 'آجل';

export type ShippingCompany =
  | 'بدون شحن'
  | 'أرجنت'
  | 'عربية ربع نقل'
  | 'عربية نص نقل'
  | 'عربية جامبو'
  | 'أخرى';

export type ShippingPayer = 'customer' | 'merchant';

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  wholesalePrice: number;
  sellPrice: number;
  originalPrice?: number;
  stock: number;
  minStock: number;
  supplierId: string;
  supplierName: string;
  image: string;
  specLabel?: string;
  discountTag?: string;
  isPosFeatured?: boolean;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  governorate?: string;
  address?: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  unitPrice: number;
  costPrice: number;
  qty: number;
  image?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  time: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerInfo?: CustomerInfo;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  source: 'POS' | 'مبيعات';
  shippingCompany?: ShippingCompany;
  trackingNumber?: string;
  shippingCost?: number;
  shippingPayer?: ShippingPayer;
  extraExpenses?: number;
  extraExpensesPayer?: ShippingPayer;
  depositAmount?: number;
  paidAmount?: number;
  notes?: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  company?: string;
  phone: string;
  email: string;
  type: 'VIP' | 'نقدي' | 'آجل';
  balance: number; // positive = customer owes us
  creditLimit?: number;
  totalPurchases: number;
  lastOrderDate: string;
  governorate?: string;
  address: string;
  avatar?: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson?: string;
  category: string;
  phone: string;
  secondaryPhone?: string;
  email: string;
  totalSupplied: number;
  balance: number; // positive = we owe supplier
  creditLimit?: number;
  paymentTerms: string;
  lastSupplyDate: string;
  status: 'نشط' | 'مراجعة';
  governorate?: string;
  address?: string;
  notes?: string;
}

export type ExpenseCategory =
  | 'rent'
  | 'salaries'
  | 'facilities'
  | 'shipping'
  | 'marketing'
  | 'petty_cash';

export interface Expense {
  id: string;
  voucherNumber: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentSourceId: string;
  paymentSourceLabel: string;
  beneficiary: string;
  beneficiaryPhone?: string;
  isRecurring: boolean;
  recurringDay?: string;
  recurringRuleId?: string;
  attachmentName?: string;
  notes?: string;
}

export interface RecurringExpenseRule {
  id: string;
  title: string;
  category: ExpenseCategory;
  baseAmount: number;
  deductionDay: number; // 1..28 or 30 for last day
  startDate: string; // YYYY-MM-DD
  paymentSourceId: string;
  paymentSourceLabel: string;
  beneficiary: string;
  beneficiaryPhone?: string;
  isActive: boolean;
  lastGeneratedMonth?: string; // YYYY-MM
  notes?: string;
}

export interface TreasuryAccount {
  id: string;
  name: string;
  shortName: string;
  type: 'cash' | 'bank' | 'wallet';
  balance: number;
  accountNumber: string;
  icon: string;
  todayChange: string;
}

export interface TreasuryTransaction {
  id: string;
  voucherNumber: string;
  date: string;
  time: string;
  type: 'in' | 'out' | 'transfer';
  category: string;
  description: string;
  partyName: string;
  accountId: string;
  accountName: string;
  toAccountId?: string;
  toAccountName?: string;
  amount: number;
  fees?: number;
  balanceAfter: number;
  reference?: string;
}

export interface LedgerEntry {
  id: string;
  partyId: string;
  partyType: 'customer' | 'supplier';
  date: string;
  voucher: string;
  type: 'invoice' | 'payment' | 'return' | 'opening';
  description: string;
  debit: number;
  credit: number;
}

export type RoleId =
  | 'admin'
  | 'accountant'
  | 'warehouse'
  | 'cashier'
  | 'sales'
  | 'auditor';

export interface UserPermissions {
  pos_access: boolean;
  pos_discount: boolean;
  pos_delete_invoice: boolean;
  treasury_view: boolean;
  treasury_transfer: boolean;
  expenses_approve: boolean;
  inventory_edit: boolean;
  inventory_audit: boolean;
  reports_net_profit: boolean;
  customers_credit: boolean;
  suppliers_pay: boolean;
  settings_manage: boolean;
  ai_assistant: boolean;
}

export interface OrderPrefillItem {
  productId?: string;
  productName?: string;
  qty: number;
  unitPrice?: number;
}

export interface OrderPrefill {
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  governorate?: string;
  address?: string;
  saveAsNewCustomer?: boolean;
  items?: OrderPrefillItem[];
  discount?: number;
  paymentMethod?: PaymentMethod;
  shippingCompany?: ShippingCompany;
  trackingNumber?: string;
  shippingCost?: number;
  shippingPayer?: ShippingPayer;
  extraExpenses?: number;
  extraExpensesPayer?: ShippingPayer;
  depositAmount?: number;
  status?: OrderStatus;
  notes?: string;
}

export interface ExpensePrefill {
  title?: string;
  category?: ExpenseCategory;
  amount?: number;
  date?: string;
  paymentSourceId?: string;
  beneficiary?: string;
  beneficiaryPhone?: string;
  isRecurring?: boolean;
  recurringDay?: string;
  notes?: string;
}

export interface PaymentPrefill {
  mode?: 'receipt' | 'disbursement';
  partyId?: string;
  partyName?: string;
  orderId?: string;
  amount?: number;
  accountId?: string;
  date?: string;
  reference?: string;
  notes?: string;
}

export interface CustomerPrefill {
  name?: string;
  company?: string;
  phone?: string;
  email?: string;
  type?: 'VIP' | 'نقدي' | 'آجل';
  balance?: number;
  governorate?: string;
  address?: string;
}

export interface SupplierPrefill {
  name?: string;
  contactPerson?: string;
  phone?: string;
  secondaryPhone?: string;
  governorate?: string;
  address?: string;
  balance?: number;
  notes?: string;
}

export interface SupplyOrderPrefill {
  supplierId?: string;
  supplierName?: string;
  amount?: number;
  paidNow?: number;
  accountId?: string;
  notes?: string;
}

export interface SupplierReturnPrefill {
  supplierId?: string;
  supplierName?: string;
  productId?: string;
  productName?: string;
  qty?: number;
  unitPrice?: number;
  refundType?: 'cash' | 'credit_deduction';
  accountId?: string;
  notes?: string;
}

export interface ProductPrefill {
  name?: string;
  category?: string;
  unit?: string;
  costPrice?: number;
  sellPrice?: number;
  wholesalePrice?: number;
  stock?: number;
  minStock?: number;
  supplierId?: string;
  supplierName?: string;
  barcode?: string;
  sku?: string;
}

export interface StockAuditPrefill {
  productId?: string;
  productName?: string;
  adjustType?: 'add' | 'deduct';
  qty?: number;
  actualStock?: number;
  reason?: string;
}

export interface UserPrefill {
  name?: string;
  email?: string;
  phone?: string;
  roleId?: RoleId;
  branch?: string;
  treasuryAccess?: string;
  aiAssistant?: boolean;
}

export type AIPrefillAction =
  | { type: 'prepare_sales_order'; args: OrderPrefill }
  | { type: 'prepare_expense'; args: ExpensePrefill }
  | { type: 'prepare_payment'; args: PaymentPrefill }
  | { type: 'prepare_customer'; args: CustomerPrefill }
  | { type: 'prepare_supplier'; args: SupplierPrefill }
  | { type: 'prepare_supply_order'; args: SupplyOrderPrefill }
  | { type: 'prepare_supplier_return'; args: SupplierReturnPrefill }
  | { type: 'prepare_product'; args: ProductPrefill }
  | { type: 'prepare_stock_audit'; args: StockAuditPrefill }
  | { type: 'prepare_user'; args: UserPrefill }
  | { type: 'navigate_to_view'; args: { targetView: NavPath } };

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleId: RoleId;
  roleLabel: string;
  branch: string;
  treasuryAccess: string;
  status: 'active' | 'suspended';
  lastActive: string;
  permissions: UserPermissions;
  require2FA: boolean;
  allowMobile: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'success' | 'info';
  time: string;
  read: boolean;
  targetView?: NavPath;
}

export interface CompanySettings {
  companyName: string;
  commercialRegister: string;
  currency: 'ج.م (EGP)';
  address: string;
  phone: string;
  whatsappNotifications: boolean;
  autoDailyBackup: boolean;
  backupTime: string;
  receiptFooter: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

-- ============================================================================
-- Aladdin Smart ERP (علاء الدين ERP) — Supabase PostgreSQL Schema & RLS
-- Target Platform: https://supabase.com (PostgreSQL 15+)
-- Pricing Mode: Net EGP (ج.م) — No VAT / No Cheques
-- ============================================================================

-- 1) Updated-at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 2) Core ERP Tables

-- Products / Inventory (الأصناف والمخزون)
CREATE TABLE IF NOT EXISTS public.erp_products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  barcode TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'عام',
  unit TEXT NOT NULL DEFAULT 'قطعة',
  cost_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  wholesale_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  sell_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  original_price NUMERIC(14, 2),
  stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 5,
  supplier_id TEXT NOT NULL DEFAULT '',
  supplier_name TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  spec_label TEXT,
  discount_tag TEXT,
  is_pos_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Customers (العملاء)
CREATE TABLE IF NOT EXISTS public.erp_customers (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  company TEXT,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'نقدي' CHECK (type IN ('VIP', 'نقدي', 'آجل')),
  balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  credit_limit NUMERIC(14, 2),
  total_purchases NUMERIC(14, 2) NOT NULL DEFAULT 0,
  last_order_date TEXT NOT NULL DEFAULT '',
  governorate TEXT,
  address TEXT NOT NULL DEFAULT '',
  avatar TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Suppliers (الموردون والمصانع والورش)
CREATE TABLE IF NOT EXISTS public.erp_suppliers (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  contact_person TEXT,
  category TEXT NOT NULL DEFAULT 'توريد عام',
  phone TEXT NOT NULL DEFAULT '',
  secondary_phone TEXT,
  email TEXT NOT NULL DEFAULT '',
  total_supplied NUMERIC(14, 2) NOT NULL DEFAULT 0,
  balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  credit_limit NUMERIC(14, 2),
  payment_terms TEXT NOT NULL DEFAULT 'نقدي / آجل',
  last_supply_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'نشط' CHECK (status IN ('نشط', 'مراجعة')),
  governorate TEXT,
  address TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orders & Sales Invoices (الطلبات وفواتير المبيعات والكاشير)
CREATE TABLE IF NOT EXISTS public.erp_orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  customer_id TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL DEFAULT 'عميل نقدي عام',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_info JSONB,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'كاش'
    CHECK (payment_method IN ('كاش', 'إنستاباي', 'فودافون كاش', 'تحويل بنكي', 'آجل')),
  status TEXT NOT NULL DEFAULT 'مكتمل'
    CHECK (status IN ('مكتمل', 'قيد التجهيز', 'قيد الانتظار', 'قيد الشحن', 'مستلم', 'مرتجع شحن', 'آجل', 'ملغي')),
  source TEXT NOT NULL DEFAULT 'مبيعات' CHECK (source IN ('POS', 'مبيعات')),
  shipping_company TEXT DEFAULT 'بدون شحن',
  tracking_number TEXT,
  shipping_cost NUMERIC(14, 2) DEFAULT 0,
  shipping_payer TEXT DEFAULT 'customer' CHECK (shipping_payer IN ('customer', 'merchant')),
  extra_expenses NUMERIC(14, 2) DEFAULT 0,
  extra_expenses_payer TEXT DEFAULT 'customer' CHECK (extra_expenses_payer IN ('customer', 'merchant')),
  deposit_amount NUMERIC(14, 2) DEFAULT 0,
  paid_amount NUMERIC(14, 2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Operating Expenses (المصروفات التشغيلية)
CREATE TABLE IF NOT EXISTS public.erp_expenses (
  id TEXT PRIMARY KEY,
  voucher_number TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('rent', 'salaries', 'facilities', 'shipping', 'marketing', 'petty_cash')),
  amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  date TEXT NOT NULL,
  payment_source_id TEXT NOT NULL,
  payment_source_label TEXT NOT NULL DEFAULT '',
  beneficiary TEXT NOT NULL DEFAULT '',
  beneficiary_phone TEXT,
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  recurring_day TEXT,
  recurring_rule_id TEXT,
  attachment_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Recurring Expense Rules (قواعد المصروفات الشهرية المتكررة)
CREATE TABLE IF NOT EXISTS public.erp_recurring_rules (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('rent', 'salaries', 'facilities', 'shipping', 'marketing', 'petty_cash')),
  base_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  deduction_day INTEGER NOT NULL DEFAULT 1,
  start_date TEXT NOT NULL,
  payment_source_id TEXT NOT NULL,
  payment_source_label TEXT NOT NULL DEFAULT '',
  beneficiary TEXT NOT NULL DEFAULT '',
  beneficiary_phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_generated_month TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Treasury Accounts (حسابات الخزينة والسيولة)
CREATE TABLE IF NOT EXISTS public.erp_treasury_accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('cash', 'bank', 'wallet')),
  balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  account_number TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'account_balance_wallet',
  today_change TEXT NOT NULL DEFAULT '0 ج.م',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Treasury Transactions (حركات الخزينة)
CREATE TABLE IF NOT EXISTS public.erp_transactions (
  id TEXT PRIMARY KEY,
  voucher_number TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('in', 'out', 'transfer')),
  category TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  party_name TEXT NOT NULL DEFAULT '',
  account_id TEXT NOT NULL,
  account_name TEXT NOT NULL DEFAULT '',
  to_account_id TEXT,
  to_account_name TEXT,
  amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  fees NUMERIC(14, 2) DEFAULT 0,
  balance_after NUMERIC(14, 2) NOT NULL DEFAULT 0,
  reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Party Ledger Entries (كشوفات حسابات العملاء والموردين)
CREATE TABLE IF NOT EXISTS public.erp_ledger_entries (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL,
  party_type TEXT NOT NULL CHECK (party_type IN ('customer', 'supplier')),
  date TEXT NOT NULL,
  voucher TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('invoice', 'payment', 'return', 'opening')),
  description TEXT NOT NULL DEFAULT '',
  debit NUMERIC(14, 2) NOT NULL DEFAULT 0,
  credit NUMERIC(14, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Staff Users & RBAC Permissions (الموظفون وصلاحيات الوصول)
CREATE TABLE IF NOT EXISTS public.erp_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  role_id TEXT NOT NULL CHECK (role_id IN ('admin', 'accountant', 'warehouse', 'cashier', 'sales', 'auditor')),
  role_label TEXT NOT NULL DEFAULT '',
  branch TEXT NOT NULL DEFAULT 'الفرع الرئيسي',
  treasury_access TEXT NOT NULL DEFAULT 'محدود',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  last_active TEXT NOT NULL DEFAULT '',
  permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  require_2fa BOOLEAN NOT NULL DEFAULT FALSE,
  allow_mobile BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- System Notifications (إشعارات النظام)
CREATE TABLE IF NOT EXISTS public.erp_notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('warning', 'success', 'info')),
  time TEXT NOT NULL DEFAULT '',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  target_view TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Company Settings (إعدادات المنشأة — صف واحد بمعرف default)
CREATE TABLE IF NOT EXISTS public.erp_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  company_name TEXT NOT NULL DEFAULT 'شركة علاء الدين للتجارة والتوريدات',
  commercial_register TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'ج.م (EGP)',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  auto_daily_backup BOOLEAN NOT NULL DEFAULT TRUE,
  backup_time TEXT NOT NULL DEFAULT '23:30',
  receipt_footer TEXT NOT NULL DEFAULT 'شكراً لتعاملكم معنا',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3) Performance Indexes
CREATE INDEX IF NOT EXISTS idx_erp_products_sku ON public.erp_products (sku);
CREATE INDEX IF NOT EXISTS idx_erp_products_category ON public.erp_products (category);
CREATE INDEX IF NOT EXISTS idx_erp_customers_phone ON public.erp_customers (phone);
CREATE INDEX IF NOT EXISTS idx_erp_suppliers_phone ON public.erp_suppliers (phone);
CREATE INDEX IF NOT EXISTS idx_erp_orders_date ON public.erp_orders (date DESC);
CREATE INDEX IF NOT EXISTS idx_erp_orders_status ON public.erp_orders (status);
CREATE INDEX IF NOT EXISTS idx_erp_orders_customer ON public.erp_orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_erp_expenses_date ON public.erp_expenses (date DESC);
CREATE INDEX IF NOT EXISTS idx_erp_transactions_date ON public.erp_transactions (date DESC);
CREATE INDEX IF NOT EXISTS idx_erp_ledger_party ON public.erp_ledger_entries (party_type, party_id);
CREATE INDEX IF NOT EXISTS idx_erp_users_email ON public.erp_users (email);

-- 4) Attach updated_at Triggers
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'erp_products',
    'erp_customers',
    'erp_suppliers',
    'erp_orders',
    'erp_expenses',
    'erp_recurring_rules',
    'erp_treasury_accounts',
    'erp_transactions',
    'erp_ledger_entries',
    'erp_users',
    'erp_notifications',
    'erp_settings'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- 5) Enable Row Level Security (RLS) on all tables
-- Default Policy: Authenticated Supabase users only (auth.uid() IS NOT NULL).
-- Tip: To restrict access to specific staff emails listed in erp_users,
-- replace `auth.uid() IS NOT NULL` with:
-- `EXISTS (SELECT 1 FROM public.erp_users u WHERE lower(u.email) = lower(auth.jwt()->>'email') AND u.status = 'active')`
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'erp_products',
    'erp_customers',
    'erp_suppliers',
    'erp_orders',
    'erp_expenses',
    'erp_recurring_rules',
    'erp_treasury_accounts',
    'erp_transactions',
    'erp_ledger_entries',
    'erp_users',
    'erp_notifications',
    'erp_settings'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "authenticated_erp_access" ON public.%I;', tbl);
    EXECUTE format(
      'CREATE POLICY "authenticated_erp_access" ON public.%I FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);',
      tbl
    );
  END LOOP;
END $$;

-- 6) Enable Supabase Realtime publication for live sync across tabs/devices
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'erp_products',
    'erp_customers',
    'erp_suppliers',
    'erp_orders',
    'erp_expenses',
    'erp_recurring_rules',
    'erp_treasury_accounts',
    'erp_transactions',
    'erp_ledger_entries',
    'erp_users',
    'erp_notifications',
    'erp_settings'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
    EXCEPTION
      WHEN duplicate_object THEN NULL;
      WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;

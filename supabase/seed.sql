-- ============================================================================
-- Aladdin Smart ERP (علاء الدين ERP) — Starter Seed Data for Supabase
-- Run this AFTER running schema.sql in Supabase SQL Editor.
-- All inserts use ON CONFLICT DO NOTHING so it is safe to re-run.
-- ============================================================================

INSERT INTO public.erp_settings (
  id,
  company_name,
  commercial_register,
  currency,
  address,
  phone,
  whatsapp_notifications,
  auto_daily_backup,
  backup_time,
  receipt_footer
) VALUES (
  'default',
  'مجموعة علاء الدين للتجارة والتوزيع',
  'CR-2025-88412',
  'ج.م (EGP)',
  '١٥ شارع النصر، مدينة نصر، القاهرة',
  '01098765432',
  TRUE,
  TRUE,
  '23:30',
  'شكراً لتعاملكم مع علاء الدين ERP — البضاعة المباعة ترد وتستبدل خلال 14 يوماً بحالتها الأصلية'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.erp_treasury_accounts (
  id, name, short_name, type, balance, account_number, icon, today_change
) VALUES
  ('acc-cash', 'الخزينة النقدية الرئيسية (الدرج)', 'كاش / الدرج النقدي', 'cash', 0, 'CASH-01', 'payments', '0 ج.م'),
  ('acc-instapay', 'إنستاباي (InstaPay)', 'إنستاباي', 'bank', 0, 'aladdin@instapay', 'bolt', '0 ج.م'),
  ('acc-wallet', 'فودافون كاش', 'فودافون كاش', 'wallet', 0, '01000000000', 'smartphone', '0 ج.م'),
  ('acc-bank', 'الحساب البنكي التجاري', 'تحويل بنكي', 'bank', 0, 'EG-BANK-001', 'account_balance', '0 ج.م')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.erp_users (
  id,
  name,
  email,
  phone,
  role_id,
  role_label,
  branch,
  treasury_access,
  status,
  last_active,
  permissions,
  require_2fa,
  allow_mobile
) VALUES (
  'usr-1',
  'أ. علاء الدين (المدير العام)',
  'ai.23.ai.24.ai.250@gmail.com',
  '01098765432',
  'admin',
  'المدير العام (Admin)',
  'الفرع الرئيسي - القاهرة',
  'كامل الصلاحيات',
  'active',
  'الآن',
  '{
    "pos_access": true,
    "pos_discount": true,
    "pos_delete_invoice": true,
    "treasury_view": true,
    "treasury_transfer": true,
    "expenses_approve": true,
    "inventory_edit": true,
    "inventory_audit": true,
    "reports_net_profit": true,
    "customers_credit": true,
    "suppliers_pay": true,
    "settings_manage": true,
    "ai_assistant": true
  }'::jsonb,
  TRUE,
  TRUE
) ON CONFLICT (id) DO NOTHING;

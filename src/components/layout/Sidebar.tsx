import React from 'react';
import { BRAND_LOGO_URL } from '../../data/seedData';
import { NavPath } from '../../types/erp';
import { useERP } from '../../context/ERPContext';
import { SmartImage } from '../common/SmartImage';

interface NavItem {
  path: NavPath;
  label: string;
  icon: string;
  badge?: string;
}

export const Sidebar: React.FC<{ mobileOpen: boolean; onCloseMobile: () => void }> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const { activePath, setActivePath, products, orders, showToast, currentUser } = useERP();

  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'قيد التجهيز' || o.status === 'آجل').length;

  const navItems: NavItem[] = [
    { path: 'dashboard', label: 'لوحة التحكم', icon: 'dashboard' },
    {
      path: 'orders-sales',
      label: 'سجل الطلبات والمبيعات',
      icon: 'receipt_long',
      badge: pendingOrdersCount > 0 ? String(pendingOrdersCount) : undefined,
    },
    { path: 'pos-cashier', label: 'نقطة البيع السريعة (POS)', icon: 'point_of_sale' },
    {
      path: 'inventory',
      label: 'إدارة المنتجات والمخزون',
      icon: 'inventory_2',
      badge: lowStockCount > 0 ? String(lowStockCount) : undefined,
    },
    { path: 'customers', label: 'إدارة العملاء', icon: 'groups' },
    { path: 'suppliers', label: 'إدارة الموردين', icon: 'local_shipping' },
    { path: 'expenses', label: 'المصروفات التشغيلية', icon: 'account_balance_wallet' },
    { path: 'treasury', label: 'حركة الخزينة والمدفوعات', icon: 'payments' },
    { path: 'reports', label: 'التقارير وصافي الأرباح', icon: 'analytics' },
    { path: 'user-management', label: 'إدارة المستخدمين', icon: 'manage_accounts' },
    { path: 'settings', label: 'إعدادات النظام', icon: 'settings' },
  ];

  const handleSelect = (path: NavPath) => {
    setActivePath(path);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-inverse-surface/40 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`fixed right-0 top-0 h-screen w-72 bg-surface-container-lowest/85 backdrop-blur-2xl shadow-[0_1px_8px_rgba(0,0,0,0.06)] z-50 flex flex-col justify-between overflow-y-auto no-scrollbar transition-transform duration-300 border-l border-outline-variant/25 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-space-md">
          <div className="flex items-center justify-between gap-space-sm pb-space-md mb-space-sm border-b border-outline-variant/20">
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="flex items-center gap-space-sm text-right group"
            >
              <div className="w-10 h-10 rounded-xl bg-primary-container/20 flex items-center justify-center p-1 shrink-0 group-hover:scale-105 transition-transform">
                <SmartImage
                  src={BRAND_LOGO_URL}
                  alt="شعار علاء الدين"
                  className="w-full h-full object-contain rounded-lg"
                  fallbackIcon="auto_awesome"
                />
              </div>
              <div>
                <span className="font-headline-sm text-on-surface block leading-tight font-extrabold">
                  علاء الدين
                </span>
                <span className="font-label-sm text-outline block">نظام الإدارة اليومية الذكي</span>
              </div>
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-outline hover:bg-surface-container"
              aria-label="إغلاق القائمة"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          <nav className="flex flex-col gap-space-xs">
            {navItems.map((item) => {
              const isActive = activePath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleSelect(item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-space-sm px-space-sm py-2.5 rounded-xl transition-all text-right ${
                    isActive
                      ? 'bg-primary-container text-on-primary font-bold shadow-[0_4px_14px_rgba(255,107,87,0.35)]'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-space-sm min-w-0">
                    <span className="material-symbols-outlined text-xl shrink-0">{item.icon}</span>
                    <span className="font-label-lg truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : item.path === 'inventory'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-primary-container/15 text-primary'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-space-md m-space-sm rounded-xl bg-surface-container/75 backdrop-blur-md flex items-center justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)] border border-outline-variant/20">
          <div className="flex items-center gap-space-sm min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-surface-container-high flex items-center justify-center">
                <SmartImage
                  src={BRAND_LOGO_URL}
                  alt={currentUser.name}
                  className="w-full h-full object-cover"
                  fallbackIcon="account_circle"
                />
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-surface-container-lowest" />
            </div>
            <div className="overflow-hidden">
              <span className="font-label-md text-on-surface font-bold block truncate">{currentUser.name}</span>
              <span className="font-label-sm text-outline block truncate">{currentUser.roleLabel}</span>
            </div>
          </div>
          <button
            type="button"
            title="تسجيل الخروج / تبديل الحساب"
            onClick={() => {
              setActivePath('user-management');
              showToast('تم الانتقال إلى إدارة الجلسة والحسابات', 'يمكنك تبديل المستخدم أو إدارة الصلاحيات', 'info');
            }}
            className="text-outline hover:text-primary transition-colors p-1 rounded-lg hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-xl">logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

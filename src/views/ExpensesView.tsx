import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { ExpenseCategory } from '../types/erp';
import { downloadCsv, formatCurrency } from '../utils/format';

const CATEGORY_LABELS: Record<ExpenseCategory, { label: string; icon: string }> = {
  rent: { label: 'إيجارات ومستودعات', icon: 'warehouse' },
  salaries: { label: 'رواتب وكوادر تشغيلية', icon: 'badge' },
  facilities: { label: 'مرافق وكهرباء وإنترنت', icon: 'bolt' },
  shipping: { label: 'شحن ودعم لوجستي', icon: 'local_shipping' },
  marketing: { label: 'تسويق وإعلانات', icon: 'campaign' },
  petty_cash: { label: 'نثرية وصيانة وتجهيزات', icon: 'build_circle' },
};

export const ExpensesView: React.FC = () => {
  const { expenses, openModal, showToast } = useERP();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [onlyRecurring, setOnlyRecurring] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (onlyRecurring && !e.isRecurring) return false;
      if (
        q &&
        !e.title.toLowerCase().includes(q) &&
        !e.beneficiary.toLowerCase().includes(q) &&
        !e.voucherNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [expenses, search, categoryFilter, onlyRecurring]);

  const totalExpenses = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const rentTotal = expenses.filter((e) => e.category === 'rent').reduce((s, e) => s + e.amount, 0);
  const salariesTotal = expenses.filter((e) => e.category === 'salaries').reduce((s, e) => s + e.amount, 0);
  const shippingTotal = expenses.filter((e) => e.category === 'shipping').reduce((s, e) => s + e.amount, 0);
  const recurringExpenses = expenses.filter((e) => e.isRecurring);

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container/15 text-primary font-label-sm font-bold">
              السجلات المالية لعام 2025
            </span>
            <span className="text-outline font-body-sm">الربع الثاني (Q2)</span>
          </div>
          <h1 className="font-headline-lg text-on-surface">إدارة المصروفات التشغيلية والإدارية</h1>
          <p className="font-body-md text-on-surface-variant">
            متابعة دقيقة لمسارات التدفق النقدي ومصاريف التوريد والتشغيل والالتزامات الدورية
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                'expenses-ledger.csv',
                ['رقم السند', 'التاريخ', 'البند', 'التصنيف', 'المستفيد', 'حساب الصرف', 'المبلغ'],
                filtered.map((e) => [
                  e.voucherNumber,
                  e.date,
                  e.title,
                  CATEGORY_LABELS[e.category].label,
                  e.beneficiary,
                  e.paymentSourceLabel,
                  e.amount,
                ])
              );
              showToast('تم تصدير كشف المصروفات', `${filtered.length} سند صرف`);
            }}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">download</span>
            <span>تصدير كشف</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'expense' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-2 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            <span>إضافة سند مصروف جديد</span>
          </button>
        </div>
      </div>

      {/* 4 Category KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-outline block mb-1">إجمالي المنصرف الشهري</span>
            <span className="font-headline-md font-extrabold text-on-surface block">
              {formatCurrency(totalExpenses)}
            </span>
            <span className="font-label-sm text-primary flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-xs">trending_up</span> +8.2% عن الشهر الماضي
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">account_balance_wallet</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-outline block mb-1">إيجارات ومستودعات</span>
            <span className="font-headline-md font-extrabold text-on-surface block">
              {formatCurrency(rentTotal)}
            </span>
            <span className="font-label-sm text-emerald-600 block mt-1">تم سداد 100%</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">warehouse</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-outline block mb-1">رواتب وكوادر تشغيلية</span>
            <span className="font-headline-md font-extrabold text-on-surface block">
              {formatCurrency(salariesTotal)}
            </span>
            <span className="font-label-sm text-outline block mt-1">24 موظف وعامل</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">badge</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-outline block mb-1">شحن ودعم لوجستي</span>
            <span className="font-headline-md font-extrabold text-on-surface block">
              {formatCurrency(shippingTotal)}
            </span>
            <span className="font-label-sm text-tertiary block mt-1">420 بوليصة شحن</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">local_shipping</span>
          </div>
        </div>
      </div>

      {/* Recurring Fixed Expenses Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-l from-surface-container-lowest/90 to-surface-container-low/90 shadow-sm border border-outline-variant/20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">event_repeat</span>
          </div>
          <div>
            <h3 className="font-headline-sm text-on-surface font-bold">
              المصروفات الدورية الثابتة (خصم مجدول تلقائياً)
            </h3>
            <p className="font-body-sm text-outline">
              يوجد {recurringExpenses.length} التزامات ثابتة مجدولة شهرياً بإجمالي{' '}
              <strong className="text-on-surface tabular-nums">
                {formatCurrency(recurringExpenses.reduce((s, e) => s + e.amount, 0))}
              </strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOnlyRecurring(!onlyRecurring)}
          className={`h-10 px-4 rounded-xl font-label-md font-bold transition-all ${
            onlyRecurring
              ? 'bg-primary-container text-on-primary shadow-sm'
              : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
          }`}
        >
          {onlyRecurring ? 'عرض كل المصروفات' : 'تصفية المصروفات الدورية فقط'}
        </button>
      </div>

      {/* Filter Bar & Ledger */}
      <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[230px] flex-1 max-w-sm">
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-lg">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في بنود الصرف، رقم السند، أو المستفيد..."
              className="w-full h-[42px] pr-10 pl-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
            className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-label-md"
          >
            <option value="all">جميع الأقسام والتصنيفات</option>
            {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((k) => (
              <option key={k} value={k}>
                {CATEGORY_LABELS[k].label}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low text-outline font-label-sm">
              <tr>
                <th className="p-3.5">رقم السند</th>
                <th className="p-3.5">بند المصروف</th>
                <th className="p-3.5">التصنيف</th>
                <th className="p-3.5">الجهة المستفيدة</th>
                <th className="p-3.5">منفذ الصرف</th>
                <th className="p-3.5">التاريخ</th>
                <th className="p-3.5">المبلغ</th>
                <th className="p-3.5 text-center">الدورية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {filtered.map((exp) => (
                <tr key={exp.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-3.5 font-mono font-bold text-xs text-primary">{exp.voucherNumber}</td>
                  <td className="p-3.5">
                    <span className="font-label-md font-bold text-on-surface block">{exp.title}</span>
                    {exp.attachmentName && (
                      <span className="text-[11px] text-tertiary flex items-center gap-1 mt-0.5">
                        <span className="material-symbols-outlined text-xs">attach_file</span>
                        {exp.attachmentName}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm">
                      <span className="material-symbols-outlined text-sm">
                        {CATEGORY_LABELS[exp.category].icon}
                      </span>
                      {CATEGORY_LABELS[exp.category].label}
                    </span>
                  </td>
                  <td className="p-3.5 text-xs text-on-surface-variant">{exp.beneficiary}</td>
                  <td className="p-3.5 text-xs font-semibold text-on-surface">{exp.paymentSourceLabel}</td>
                  <td className="p-3.5 text-xs text-outline">{exp.date}</td>
                  <td className="p-3.5 font-extrabold text-error">{formatCurrency(exp.amount)}</td>
                  <td className="p-3.5 text-center">
                    {exp.isRecurring ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-label-sm font-bold">
                        دوري شهرياً
                      </span>
                    ) : (
                      <span className="text-xs text-outline">مرة واحدة</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

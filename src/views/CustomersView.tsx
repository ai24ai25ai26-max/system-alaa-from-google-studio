import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { downloadCsv, formatCurrency } from '../utils/format';

export const CustomersView: React.FC = () => {
  const { customers, openModal, showToast } = useERP();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'VIP' | 'نقدي' | 'آجل'>('all');
  const [onlyDebtors, setOnlyDebtors] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (onlyDebtors && c.balance <= 0) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.phone.includes(q) &&
        !c.code.toLowerCase().includes(q) &&
        !(c.governorate ?? '').toLowerCase().includes(q) &&
        !(c.address ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [customers, search, typeFilter, onlyDebtors]);

  const totalReceivables = customers.reduce((s, c) => s + c.balance, 0);
  const vipCount = customers.filter((c) => c.type === 'VIP').length;
  const totalSalesAll = customers.reduce((s, c) => s + c.totalPurchases, 0);

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">إدارة العملاء وقاعدة البيانات</h1>
          <p className="font-body-md text-on-surface-variant">
            متابعة أرصدة العملاء، حدود الائتمان، كشوفات الحساب، والتحصيل السريع
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                'customers-list.csv',
                ['الكود', 'الاسم', 'الهاتف', 'التصنيف', 'إجمالي المشتريات', 'الرصيد المستحق'],
                filtered.map((c) => [c.code, c.name, c.phone, c.type, c.totalPurchases, c.balance])
              );
              showToast('تم تصدير قائمة العملاء', `${filtered.length} عميل`);
            }}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">download</span>
            <span>تصدير CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'payment', mode: 'receipt' })}
            className="h-[42px] px-4 rounded-xl bg-surface-container-high text-on-surface font-label-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg text-emerald-600">payments</span>
            <span>تحصيل دفعة عميل</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'add-customer' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">person_add</span>
            <span>إضافة عميل جديد</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">إجمالي العملاء المسجلين</span>
          <span className="font-headline-md font-extrabold text-on-surface mt-1 block">
            {customers.length} عميل
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">مديونيات مستحقة لنا (آجل)</span>
          <span className="font-headline-md font-extrabold text-primary mt-1 block">
            {formatCurrency(totalReceivables)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">عملاء النخبة (VIP)</span>
          <span className="font-headline-md font-extrabold text-amber-700 dark:text-amber-300 mt-1 block">
            {vipCount} عملاء
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">تراكمي مشتريات العملاء</span>
          <span className="font-headline-md font-extrabold text-emerald-600 mt-1 block">
            {formatCurrency(totalSalesAll)}
          </span>
        </div>
      </div>

      {/* Filters & Chips */}
      <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[230px] flex-1 max-w-sm">
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-lg">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم العميل، الكود، أو رقم الموبايل..."
              className="w-full h-[42px] pr-10 pl-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(['all', 'VIP', 'آجل', 'نقدي'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-xl font-label-sm transition-all ${
                  typeFilter === t
                    ? 'bg-primary-container text-on-primary font-bold'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {t === 'all' ? 'الكل' : t}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOnlyDebtors(!onlyDebtors)}
              className={`px-3 py-1.5 rounded-xl font-label-sm transition-all ${
                onlyDebtors
                  ? 'bg-amber-500 text-white font-bold'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              عليهم مستحقات فقط
            </button>
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low text-outline font-label-sm">
              <tr>
                <th className="p-3.5">العميل</th>
                <th className="p-3.5">التصنيف</th>
                <th className="p-3.5">التواصل</th>
                <th className="p-3.5">إجمالي المشتريات</th>
                <th className="p-3.5">الرصيد المستحق</th>
                <th className="p-3.5">حد الائتمان</th>
                <th className="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {filtered.map((c) => {
                const usagePct = c.creditLimit > 0 ? Math.min(100, Math.round((c.balance / c.creditLimit) * 100)) : 0;
                return (
                  <tr key={c.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center font-bold shrink-0">
                          {c.name.slice(0, 2)}
                        </div>
                        <div>
                          <span className="font-label-md font-bold text-on-surface block">{c.name}</span>
                          <span className="font-mono text-xs text-outline">
                            {c.code} • {[c.governorate, c.address].filter(Boolean).join(' — ')}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label-sm font-bold ${
                          c.type === 'VIP'
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : c.type === 'آجل'
                            ? 'bg-tertiary-fixed text-tertiary'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {c.type}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs">
                      <span className="font-mono font-bold text-on-surface block">{c.phone}</span>
                      <span className="text-outline">{c.email}</span>
                    </td>
                    <td className="p-3.5 font-bold text-on-surface">{formatCurrency(c.totalPurchases)}</td>
                    <td className="p-3.5 font-extrabold text-primary">
                      {c.balance > 0 ? formatCurrency(c.balance) : 'خالص (0 ج.م)'}
                    </td>
                    <td className="p-3.5 w-40">
                      <div className="text-xs text-outline mb-1 flex justify-between">
                        <span>{usagePct}%</span>
                        <span>{formatCurrency(c.creditLimit)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-surface-container overflow-hidden">
                        <div
                          className="h-full bg-primary-container rounded-full"
                          style={{ width: `${usagePct}%` }}
                        />
                      </div>
                    </td>
                    <td className="p-3.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'statement', partyType: 'customer', partyId: c.id })}
                          className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm font-bold"
                        >
                          كشف حساب
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'payment', mode: 'receipt', partyId: c.id })}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 hover:text-white text-emerald-700 dark:text-emerald-300 font-label-sm font-bold transition-colors"
                        >
                          تحصيل
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'add-customer', editCustomer: c })}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-outline hover:text-on-surface"
                          title="تعديل بيانات العميل"
                        >
                          <span className="material-symbols-outlined text-lg">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            showToast(`تم تجهيز رسالة واتساب إلى ${c.name}`, `الرقم: ${c.phone}`, 'info')
                          }
                          className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-600"
                          title="مراسلة واتساب"
                        >
                          <span className="material-symbols-outlined text-lg">chat</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

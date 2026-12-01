import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { downloadCsv, formatCurrency } from '../utils/format';
import { buildWhatsAppHref } from '../utils/egypt';

export const SuppliersView: React.FC = () => {
  const { suppliers, openModal, showToast } = useERP();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'نشط' | 'مراجعة' | 'creditors'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (statusFilter === 'نشط' && s.status !== 'نشط') return false;
      if (statusFilter === 'مراجعة' && s.status !== 'مراجعة') return false;
      if (statusFilter === 'creditors' && s.balance <= 0) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.category.toLowerCase().includes(q) &&
        !s.code.toLowerCase().includes(q) &&
        !(s.contactPerson ?? '').toLowerCase().includes(q) &&
        !(s.governorate ?? '').toLowerCase().includes(q) &&
        !s.phone.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [suppliers, search, statusFilter]);

  const totalSupplied = suppliers.reduce((s, x) => s + x.totalSupplied, 0);
  const totalPayables = suppliers.reduce((s, x) => s + x.balance, 0);
  const activeCount = suppliers.filter((s) => s.status === 'نشط').length;

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">إدارة الموردين والمصانع</h1>
          <p className="font-body-md text-on-surface-variant">
            متابعة المشتريات، الفلوس المستحقة للموردين، والمرتجعات
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                'suppliers-report.csv',
                ['الكود', 'المورد', 'النشاط', 'إجمالي المشتريات', 'فلوس ليه علينا', 'شروط الدفع'],
                filtered.map((s) => [s.code, s.name, s.category, s.totalSupplied, s.balance, s.paymentTerms])
              );
              showToast('تم تصدير سجل الموردين', `${filtered.length} مورد`);
            }}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">download</span>
            <span>تصدير CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'supplier-return' })}
            className="h-[42px] px-4 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 font-label-md font-bold flex items-center gap-1.5 hover:bg-amber-500/25"
          >
            <span className="material-symbols-outlined text-lg">assignment_return</span>
            <span>مرتجع لمورد</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'supply-order' })}
            className="h-[42px] px-4 rounded-xl bg-surface-container-high text-on-surface font-label-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg text-tertiary">local_shipping</span>
            <span>تسجيل فاتورة شراء</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'add-supplier' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            <span>إضافة مورد جديد</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">إجمالي الموردين والمصانع</span>
          <span className="font-headline-md font-extrabold text-on-surface mt-1 block">
            {suppliers.length} مورد ({activeCount} نشط)
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">إجمالي المشتريات والتوريدات</span>
          <span className="font-headline-md font-extrabold text-tertiary mt-1 block">
            {formatCurrency(totalSupplied)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">فلوس للموردين علينا</span>
          <span className="font-headline-md font-extrabold text-primary mt-1 block">
            {formatCurrency(totalPayables)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">متوسط مهلة الدفع</span>
          <span className="font-headline-md font-extrabold text-emerald-600 mt-1 block">30 يوم آجل</span>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[230px] flex-1 max-w-sm">
          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-lg">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم المورد، الكود، أو النشاط..."
            className="w-full h-[42px] pr-10 pl-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: 'الكل' },
            { id: 'نشط', label: 'موردون نشطون' },
            { id: 'creditors', label: 'ليهم فلوس علينا' },
            { id: 'مراجعة', label: 'قيد المراجعة' },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setStatusFilter(chip.id as typeof statusFilter)}
              className={`px-3 py-1.5 rounded-xl font-label-sm transition-all ${
                statusFilter === chip.id
                  ? 'bg-primary-container text-on-primary font-bold'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low text-outline font-label-sm">
              <tr>
                <th className="p-3.5">المورد / المصنع</th>
                <th className="p-3.5">نوع البضاعة والعنوان</th>
                <th className="p-3.5">إجمالي التوريدات</th>
                <th className="p-3.5">فلوس ليه علينا</th>
                <th className="p-3.5">نظام الدفع</th>
                <th className="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {filtered.map((s) => {
                const waHref = buildWhatsAppHref(s.phone, `أهلاً بك ${s.name}`);
                return (
                  <tr key={s.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="p-3.5">
                      <div>
                        <span className="font-label-md font-bold text-on-surface block">{s.name}</span>
                        <span className="font-mono text-xs text-outline block">
                          {s.code} • {s.phone}
                          {s.secondaryPhone ? ` / ${s.secondaryPhone}` : ''}
                        </span>
                        {(s.contactPerson || s.governorate) && (
                          <span className="text-[11px] text-on-surface-variant block mt-0.5">
                            {[s.contactPerson ? `المسؤول: ${s.contactPerson}` : '', s.governorate]
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-xs text-on-surface-variant">
                      <span className="block">{s.notes || s.category}</span>
                      {s.address && <span className="text-[11px] text-outline block">{s.address}</span>}
                    </td>
                    <td className="p-3.5 font-bold text-on-surface">{formatCurrency(s.totalSupplied)}</td>
                    <td className="p-3.5 font-extrabold text-primary">
                      {s.balance > 0 ? formatCurrency(s.balance) : 'خالص (0 ج.م)'}
                    </td>
                    <td className="p-3.5 font-label-sm text-on-surface-variant">{s.paymentTerms}</td>
                    <td className="p-3.5 text-center">
                      <div className="inline-flex items-center gap-1 flex-wrap justify-center">
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'supply-order', supplier: s })}
                          className="px-2.5 py-1 rounded-lg bg-tertiary-fixed hover:bg-tertiary hover:text-white text-tertiary font-label-sm font-bold transition-colors"
                        >
                          شراء بضاعة
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'supplier-return', supplier: s })}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500 hover:text-white text-amber-800 dark:text-amber-300 font-label-sm font-bold transition-colors"
                        >
                          مرتجع
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'payment', mode: 'disbursement', partyId: s.id })}
                          className="px-2.5 py-1 rounded-lg bg-primary-container/15 hover:bg-primary-container hover:text-on-primary text-primary font-label-sm font-bold transition-colors"
                        >
                          دفع فلوس
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'statement', partyType: 'supplier', partyId: s.id })}
                          className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm font-bold"
                        >
                          سجل التعاملات
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'add-supplier', editSupplier: s })}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-outline hover:text-on-surface"
                          title="تعديل بيانات المورد"
                        >
                          <span className="material-symbols-outlined text-lg">edit</span>
                        </button>
                        {waHref ? (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-600 inline-flex items-center justify-center"
                            title="فتح محادثة واتساب مباشرة"
                          >
                            <span className="material-symbols-outlined text-lg">chat</span>
                          </a>
                        ) : (
                          <span
                            className="p-1.5 rounded-lg text-outline/40 inline-flex items-center justify-center"
                            title="لا يوجد رقم هاتف صالح"
                          >
                            <span className="material-symbols-outlined text-lg">chat</span>
                          </span>
                        )}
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

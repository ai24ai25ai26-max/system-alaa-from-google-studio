import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { OrderStatus } from '../types/erp';
import { buildWhatsAppHref } from '../utils/egypt';
import { downloadCsv, formatCurrency, getOrderPaidAmount, getOrderRemainingDebt } from '../utils/format';

export const SalesOrdersView: React.FC = () => {
  const { orders, openModal, updateOrderStatus, showToast, setActivePath } = useERP();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.customerName.toLowerCase().includes(q) &&
        !o.customerPhone.includes(q) &&
        !(o.customerInfo?.governorate || '').toLowerCase().includes(q) &&
        !(o.customerInfo?.address || '').toLowerCase().includes(q) &&
        !(o.trackingNumber || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const totalValue = useMemo(
    () => orders.filter((o) => o.status !== 'ملغي' && o.status !== 'مرتجع شحن').reduce((s, o) => s + o.total, 0),
    [orders]
  );
  const completedCount = orders.filter((o) => o.status === 'مكتمل' || o.status === 'مستلم').length;
  const shippingCount = orders.filter((o) => o.status === 'قيد الشحن').length;
  const deferredTotal = orders.reduce((s, o) => s + getOrderRemainingDebt(o), 0);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((o) => o.id));
  };

  const handleExport = () => {
    const rowsToExport =
      selectedIds.length > 0 ? filtered.filter((o) => selectedIds.includes(o.id)) : filtered;
    downloadCsv(
      'orders-sales-report.csv',
      ['رقم الفاتورة', 'التاريخ', 'العميل', 'الهاتف', 'طريقة الدفع', 'الشحن / النقل', 'رقم الشحنة', 'العربون', 'الإجمالي', 'الحالة'],
      rowsToExport.map((o) => [
        o.orderNumber,
        o.date,
        o.customerName,
        o.customerPhone,
        o.paymentMethod,
        o.shippingCompany ?? 'بدون شحن',
        o.trackingNumber ?? '-',
        o.depositAmount ?? 0,
        o.total,
        o.status,
      ])
    );
    showToast('تم تصدير سجل الطلبات', `تم تصدير ${rowsToExport.length} فاتورة بصيغة CSV`);
  };

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">سجل الطلبات وفواتير المبيعات</h1>
          <p className="font-body-md text-on-surface-variant">
            متابعة كافة فواتير الكاشير والطلبات الخارجية وحالات التحصيل والشحن
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-2 hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-lg">download</span>
            <span>تصدير CSV ({selectedIds.length || filtered.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActivePath('pos-cashier')}
            className="h-[42px] px-4 rounded-xl bg-surface-container-high text-on-surface font-label-md flex items-center gap-2 hover:bg-surface-container-highest"
          >
            <span className="material-symbols-outlined text-lg text-primary">bolt</span>
            <span>كاشير POS</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'order' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-2 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            <span>إنشاء طلب جديد</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">إجمالي قيمة المبيعات</span>
          <span className="font-headline-md font-extrabold text-on-surface mt-1 block">
            {formatCurrency(totalValue)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">طلبات قيد الشحن</span>
          <span className="font-headline-md font-extrabold text-tertiary mt-1 block">
            {shippingCount} شحنة نشطة
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">الفواتير المكتملة والمستلمة</span>
          <span className="font-headline-md font-extrabold text-emerald-600 mt-1 block">
            {completedCount} مكتملة
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">متبقي للتحصيل (آجل / عند الاستلام)</span>
          <span className="font-headline-md font-extrabold text-primary mt-1 block">
            {formatCurrency(deferredTotal)}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-lg">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث برقم الفاتورة، رقم الشحنة، العميل، أو الهاتف..."
              className="w-full h-[42px] pr-10 pl-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm focus:outline-none focus:ring-2 focus:ring-primary-container/40"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-label-md focus:outline-none"
          >
            <option value="all">جميع الحالات</option>
            <option value="مكتمل">مكتمل</option>
            <option value="قيد التجهيز">قيد التجهيز</option>
            <option value="قيد الانتظار">قيد الانتظار</option>
            <option value="قيد الشحن">قيد الشحن</option>
            <option value="مستلم">مستلم</option>
            <option value="مرتجع شحن">مرتجع شحن</option>
            <option value="آجل">آجل</option>
            <option value="ملغي">ملغي</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-label-md focus:outline-none"
          >
            <option value="all">جميع طرق الدفع</option>
            <option value="كاش">كاش</option>
            <option value="إنستاباي">إنستاباي</option>
            <option value="فودافون كاش">فودافون كاش</option>
            <option value="تحويل بنكي">تحويل بنكي</option>
            <option value="آجل">آجل</option>
          </select>
        </div>

        {(search || statusFilter !== 'all' || paymentFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setPaymentFilter('all');
            }}
            className="text-primary font-label-sm font-bold hover:underline"
          >
            مسح الفلاتر
          </button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low text-outline font-label-sm">
              <tr>
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 accent-primary-container"
                  />
                </th>
                <th className="p-3.5">رقم الطلب</th>
                <th className="p-3.5">العميل</th>
                <th className="p-3.5">الشحن ورقم التتبع</th>
                <th className="p-3.5">التاريخ</th>
                <th className="p-3.5">طريقة الدفع</th>
                <th className="p-3.5">الإجمالي</th>
                <th className="p-3.5">الحالة</th>
                <th className="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {filtered.map((ord) => {
                const customerName = ord.customerInfo?.name || ord.customerName;
                const customerPhone = ord.customerInfo?.phone || ord.customerPhone;
                const waHref = buildWhatsAppHref(
                  customerPhone,
                  `أهلاً ${customerName}، بخصوص طلب رقم ${ord.orderNumber} بقيمة ${formatCurrency(ord.total)}.`
                );
                return (
                  <tr key={ord.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(ord.id)}
                        onChange={() => toggleSelect(ord.id)}
                        className="w-4 h-4 accent-primary-container"
                      />
                    </td>
                    <td className="p-3.5">
                      <span className="font-mono font-bold text-primary block">{ord.orderNumber}</span>
                      <span className="text-[11px] text-outline">
                        {ord.source} • {ord.items.reduce((s, i) => s + i.qty, 0)} قطعة
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className="font-label-md font-bold text-on-surface block">{customerName}</span>
                      <span className="font-mono text-xs text-outline block">{customerPhone}</span>
                      {ord.customerInfo?.governorate && (
                        <span className="text-[11px] text-on-surface-variant block">
                          {ord.customerInfo.governorate}
                          {ord.customerInfo.address ? ` — ${ord.customerInfo.address}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-xs">
                      {ord.shippingCompany && ord.shippingCompany !== 'بدون شحن' ? (
                        <div>
                          <span className="font-bold text-tertiary block">{ord.shippingCompany}</span>
                          <span className="font-mono text-[11px] text-outline block">
                            {ord.trackingNumber || 'بدون رقم تتبع'}
                          </span>
                          {getOrderPaidAmount(ord) > 0 && getOrderRemainingDebt(ord) > 0 && (
                            <span className="text-[11px] text-emerald-600 font-semibold block">
                              مدفوع: {formatCurrency(getOrderPaidAmount(ord))} • متبقي:{' '}
                              {formatCurrency(getOrderRemainingDebt(ord))}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-outline">استلام مباشر</span>
                      )}
                      {(ord.extraExpenses ?? 0) > 0 && (
                        <span className="text-[11px] text-amber-700 dark:text-amber-300 block">
                          مصاريف إضافية: {formatCurrency(ord.extraExpenses ?? 0)}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-xs text-outline">
                      {ord.date} • {ord.time}
                    </td>
                    <td className="p-3.5 font-label-sm">{ord.paymentMethod}</td>
                    <td className="p-3.5 font-extrabold text-on-surface">{formatCurrency(ord.total)}</td>
                    <td className="p-3.5">
                      <select
                        value={ord.status}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        className="h-8 px-2 rounded-lg bg-surface-container-low text-on-surface font-label-sm border border-outline-variant/30"
                      >
                        <option value="مكتمل">مكتمل</option>
                        <option value="قيد التجهيز">قيد التجهيز</option>
                        <option value="قيد الانتظار">قيد الانتظار</option>
                        <option value="قيد الشحن">قيد الشحن</option>
                        <option value="مستلم">مستلم</option>
                        <option value="مرتجع شحن">مرتجع شحن</option>
                        <option value="آجل">آجل</option>
                        <option value="ملغي">ملغي</option>
                      </select>
                    </td>
                    <td className="p-3.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-600"
                            title="فتح واتساب العميل"
                          >
                            <span className="material-symbols-outlined text-lg">chat</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'order-detail', order: ord })}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-tertiary"
                          title="عرض الفاتورة"
                        >
                          <span className="material-symbols-outlined text-lg">visibility</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            openModal({ type: 'order-detail', order: ord });
                            setTimeout(() => window.print(), 250);
                          }}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-outline hover:text-on-surface"
                          title="طباعة"
                        >
                          <span className="material-symbols-outlined text-lg">print</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-outline">
                    لا توجد فواتير مطابقة لخيارات البحث والتصفية.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


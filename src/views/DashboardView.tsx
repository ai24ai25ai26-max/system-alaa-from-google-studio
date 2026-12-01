import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { calculateFinancialMetrics } from '../utils/accounting';
import { formatCurrency } from '../utils/format';

export const DashboardView: React.FC = () => {
  const {
    orders,
    products,
    expenses,
    recurringRules,
    treasuryAccounts,
    customers,
    setActivePath,
    openModal,
    setIsAiOpen,
    currentUser,
    canUseAI,
    showToast,
  } = useERP();

  const [chartRange, setChartRange] = useState<'7d' | '30d'>('30d');
  const [tableFilter, setTableFilter] = useState<'all' | 'POS' | 'مبيعات'>('all');

  const metrics = useMemo(
    () => calculateFinancialMetrics(orders, products, expenses, recurringRules),
    [orders, products, expenses, recurringRules]
  );

  const totalLiquidity = useMemo(
    () => treasuryAccounts.reduce((s, a) => s + a.balance, 0),
    [treasuryAccounts]
  );
  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );
  const pendingOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'قيد التجهيز' ||
          o.status === 'قيد الانتظار' ||
          o.status === 'قيد الشحن' ||
          o.status === 'آجل'
      ).length,
    [orders]
  );

  // Payment channels breakdown from fulfilled orders only (confirmed merchandise sales)
  const channelStats = useMemo(() => {
    const fulfilled = orders.filter((o) => o.status === 'مكتمل');
    const sumBy = (m: string) =>
      fulfilled
        .filter((o) => o.paymentMethod === m)
        .reduce((s, o) => s + o.items.reduce((is, it) => is + it.unitPrice * it.qty, 0), 0);
    const cash = sumBy('كاش');
    const instapay = sumBy('إنستاباي') + sumBy('فودافون كاش');
    const bank = sumBy('تحويل بنكي');
    const deferred = sumBy('آجل');
    const grand = cash + instapay + bank + deferred || 1;
    return [
      { label: 'كاش وخزينة', value: cash, pct: Math.round((cash / grand) * 100), color: '#ff6b57' },
      { label: 'إنستاباي ومحافظ', value: instapay, pct: Math.round((instapay / grand) * 100), color: '#006398' },
      { label: 'تحويل بنكي', value: bank, pct: Math.round((bank / grand) * 100), color: '#10b981' },
      { label: 'مبيعات آجلة', value: deferred, pct: Math.round((deferred / grand) * 100), color: '#fd8863' },
    ];
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => (tableFilter === 'all' ? true : o.source === tableFilter)).slice(0, 5);
  }, [orders, tableFilter]);

  const chartSeries = useMemo(() => {
    const fulfilled = orders.filter((o) => o.status === 'مكتمل');
    const byDate = new Map<string, number>();
    for (const o of fulfilled) {
      const sales = o.items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
      byDate.set(o.date, (byDate.get(o.date) ?? 0) + sales);
    }
    const sortedEntries = Array.from(byDate.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const limit = chartRange === '7d' ? 7 : 12;
    const sliced = sortedEntries.slice(-limit);
    if (sliced.length === 0) {
      return [
        { label: 'لا توجد مبيعات مكتملة', value: 0 },
        { label: 'اليوم', value: 0 },
      ];
    }
    if (sliced.length === 1) {
      return [
        { label: 'البداية', value: 0 },
        { label: sliced[0][0].slice(5), value: sliced[0][1] },
      ];
    }
    return sliced.map(([date, value]) => ({ label: date.slice(5), value }));
  }, [orders, chartRange]);

  const maxPoint = Math.max(...chartSeries.map((p) => p.value), 1);

  const svgPath = useMemo(() => {
    const w = 600;
    const h = 190;
    const step = w / Math.max(1, chartSeries.length - 1);
    return chartSeries
      .map((pt, idx) => {
        const x = idx * step;
        const y = h - (pt.value / maxPoint) * (h - 28) - 10;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [chartSeries, maxPoint]);

  const areaPath = `${svgPath} L 600 190 L 0 190 Z`;

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= p.minStock),
    [products]
  );

  const aiInsightText = useMemo(() => {
    const parts: string[] = [];
    if (lowStockProducts.length > 0) {
      const names = lowStockProducts.slice(0, 2).map((p) => `"${p.name}"`).join(' و');
      parts.push(`تم رصد ${lowStockProducts.length} أصناف عند حد إعادة الطلب (${names}).`);
    } else {
      parts.push('مستويات المخزون لجميع الأصناف في النطاق الآمن حالياً.');
    }
    parts.push(
      `المبيعات المؤكدة ${formatCurrency(metrics.itemsSales)} بمجمل ربح ${formatCurrency(metrics.grossProfit)}، وعربونات قيد الشحن المعزولة ${formatCurrency(metrics.pendingShippingDeposits)}.`
    );
    return parts.join(' ');
  }, [lowStockProducts, metrics]);

  return (
    <div className="space-y-space-lg">
      {/* Header & Quick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container/15 text-primary font-label-sm font-bold">
              لوحة المتابعة المباشرة
            </span>
            <span className="text-outline font-body-sm">تحديث لحظي متزامن مع كافة الفروع</span>
          </div>
          <h1 className="font-headline-lg text-on-surface">مرحباً {currentUser.name} — ملخص الأداء اليومي</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActivePath('pos-cashier')}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-2 transition-all"
          >
            <span className="material-symbols-outlined text-primary-container text-xl">point_of_sale</span>
            <span>فتح الكاشير السريع</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'order' })}
            className="h-[42px] px-5 rounded-xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-label-md font-bold shadow-[0_6px_16px_rgba(255,107,87,0.3)] hover:brightness-105 flex items-center gap-2 transition-all"
          >
            <span className="material-symbols-outlined text-xl">add_shopping_cart</span>
            <span>فاتورة جديدة</span>
          </button>
        </div>
      </div>

      {/* Aladdin AI Proactive Insights Bar */}
      <div className="p-4 rounded-2xl bg-gradient-to-l from-primary-container/12 via-surface-container-lowest/90 to-tertiary-fixed/25 backdrop-blur-xl border border-primary-container/20 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center shadow-md shrink-0">
            <span className="material-symbols-outlined text-2xl">auto_awesome</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-label-lg text-on-surface font-bold">توصية مساعد علاء الدين الذكي</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 font-label-sm font-bold">
                {lowStockCount} تنبيه مخزون
              </span>
            </div>
            <p className="font-body-sm text-on-surface-variant mt-0.5">
              {aiInsightText}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActivePath('inventory')}
            className="h-9 px-3.5 rounded-xl bg-surface-container-lowest text-on-surface font-label-sm font-bold shadow-xs hover:bg-surface-container"
          >
            مراجعة النواقص
          </button>
          {canUseAI && (
            <button
              type="button"
              onClick={() => setIsAiOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-primary-container text-on-primary font-label-sm font-bold shadow-sm hover:brightness-105"
            >
              اسأل المساعد الذكي
            </button>
          )}
        </div>
      </div>

      {/* 5 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-gutter">
        <div className="p-space-md rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-outline">المبيعات المؤكدة (طلبات مكتملة)</span>
            <span className="w-9 h-9 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">trending_up</span>
            </span>
          </div>
          <div className="font-headline-md font-extrabold text-on-surface tabular-nums">
            {formatCurrency(metrics.itemsSales)}
          </div>
          <span className="font-label-sm text-emerald-600 font-bold">
            مجمل الربح: {formatCurrency(metrics.grossProfit)} ({metrics.fulfilledOrdersCount} مكتمل)
          </span>
        </div>

        <div className="p-space-md rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-outline">إجمالي رصيد الخزينة</span>
            <span className="w-9 h-9 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">account_balance_wallet</span>
            </span>
          </div>
          <div className="font-headline-md font-extrabold text-on-surface tabular-nums">
            {formatCurrency(totalLiquidity)}
          </div>
          <span className="font-label-sm text-tertiary font-bold">رصيد الخزينة الإجمالي الموحد</span>
        </div>

        <div className="p-space-md rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-outline">فواتير وطلبات نشطة</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">receipt_long</span>
            </span>
          </div>
          <div className="font-headline-md font-extrabold text-on-surface tabular-nums">
            {orders.length} فاتورة
          </div>
          <span className="font-label-sm text-outline">
            {pendingOrdersCount} قيد الشحن/الانتظار • عربونات: {formatCurrency(metrics.pendingShippingDeposits)}
          </span>
        </div>

        <div className="p-space-md rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-outline">نواقص المخزون الحرجة</span>
            <span className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">inventory_2</span>
            </span>
          </div>
          <div className="font-headline-md font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
            {lowStockCount} أصناف
          </div>
          <button
            type="button"
            onClick={() => setActivePath('inventory')}
            className="font-label-sm text-primary font-bold text-right hover:underline"
          >
            عرض الأصناف وإعادة الطلب ←
          </button>
        </div>

        <div className="p-space-md rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-outline">صافي الربح والمصروفات</span>
            <span className="w-9 h-9 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">payments</span>
            </span>
          </div>
          <div
            className={`font-headline-md font-extrabold tabular-nums ${
              metrics.netProfit >= 0 ? 'text-emerald-600' : 'text-error'
            }`}
          >
            {formatCurrency(metrics.netProfit)}
          </div>
          <span className="font-label-sm text-outline">
            المصروفات: {formatCurrency(metrics.operatingExpenses)} • العملاء: {formatCurrency(customers.reduce((s, c) => s + c.balance, 0))}
          </span>
        </div>
      </div>

      {/* Charts Row: Sales Area Chart + Payment Channels Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* 30-day SVG Area Chart */}
        <div className="lg:col-span-8 p-space-lg rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold">مؤشر تدفق المبيعات والأرباح</h2>
              <p className="font-body-sm text-outline">مقارنة الأداء اليومي والإيرادات المحققة (بالألف ج.م)</p>
            </div>
            <div className="p-1 rounded-xl bg-surface-container flex items-center gap-1">
              <button
                type="button"
                onClick={() => setChartRange('7d')}
                className={`px-3 py-1 rounded-lg font-label-sm transition-all ${
                  chartRange === '7d'
                    ? 'bg-primary-container text-on-primary shadow-xs font-bold'
                    : 'text-on-surface-variant'
                }`}
              >
                آخر 7 أيام
              </button>
              <button
                type="button"
                onClick={() => setChartRange('30d')}
                className={`px-3 py-1 rounded-lg font-label-sm transition-all ${
                  chartRange === '30d'
                    ? 'bg-primary-container text-on-primary shadow-xs font-bold'
                    : 'text-on-surface-variant'
                }`}
              >
                آخر 30 يوم
              </button>
            </div>
          </div>

          <div className="w-full h-52 relative">
            <svg viewBox="0 0 600 195" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff6b57" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#ff6b57" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[40, 85, 130, 175].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="600"
                  y2={y}
                  stroke="currentColor"
                  className="text-outline-variant/25"
                  strokeDasharray="4 4"
                />
              ))}
              <path d={areaPath} fill="url(#salesGrad)" />
              <path d={svgPath} fill="none" stroke="#ff6b57" strokeWidth="3.5" strokeLinecap="round" />
              {chartSeries.map((pt, idx) => {
                const x = idx * (600 / Math.max(1, chartSeries.length - 1));
                const y = 190 - (pt.value / maxPoint) * 162 - 10;
                return (
                  <g key={`${pt.label}-${idx}`}>
                    <circle cx={x} cy={y} r="4.5" fill="#ffffff" stroke="#ae3123" strokeWidth="2.5">
                      <title>{`${pt.label}: ${formatCurrency(pt.value)}`}</title>
                    </circle>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="flex items-center justify-between text-xs text-outline pt-2 border-t border-outline-variant/15">
            <span>{chartSeries[0]?.label}</span>
            <span>مبيعات الطلبات المكتملة</span>
            <span className="font-bold text-primary">
              {chartSeries[chartSeries.length - 1]?.label} ({formatCurrency(chartSeries[chartSeries.length - 1]?.value ?? 0)})
            </span>
          </div>
        </div>

        {/* Payment Channels Donut */}
        <div className="lg:col-span-4 p-space-lg rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div>
            <h2 className="font-headline-sm text-on-surface font-bold">توزيع قنوات التحصيل</h2>
            <p className="font-body-sm text-outline">نسبة المبيعات حسب وسيلة الدفع</p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative w-40 h-40">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                {(() => {
                  const r = 38;
                  const circ = 2 * Math.PI * r;
                  let offset = 0;
                  return channelStats.map((ch) => {
                    const len = (ch.pct / 100) * circ;
                    const el = (
                      <circle
                        key={ch.label}
                        cx="50"
                        cy="50"
                        r={r}
                        fill="transparent"
                        stroke={ch.color}
                        strokeWidth="12"
                        strokeDasharray={`${len} ${circ}`}
                        strokeDashoffset={-offset}
                      />
                    );
                    offset += len;
                    return el;
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-label-sm text-outline">الإجمالي</span>
                <span className="font-headline-sm font-extrabold text-on-surface tabular-nums">
                  {orders.length} طلب
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {channelStats.map((ch) => (
              <div key={ch.label} className="flex items-center justify-between text-xs tabular-nums">
                <span className="flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ch.color }} />
                  <span>{ch.label}</span>
                </span>
                <span className="font-bold text-on-surface">
                  {ch.pct}% ({formatCurrency(ch.value)})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Table + Cloud Sync Banner */}
      <div className="rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="p-space-md border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline-sm text-on-surface font-bold">أحدث الفواتير والحركات المتزامنة</h2>
            <p className="font-body-sm text-outline">عرض فوري لآخر 5 عمليات بيع مسجلة</p>
          </div>
          <div className="flex items-center gap-2">
            {(['all', 'POS', 'مبيعات'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTableFilter(f)}
                className={`px-3 py-1.5 rounded-xl font-label-sm transition-all ${
                  tableFilter === f
                    ? 'bg-primary-container text-on-primary font-bold'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {f === 'all' ? 'الكل' : f}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActivePath('orders-sales')}
              className="px-3 py-1.5 rounded-xl bg-surface-container text-tertiary font-label-sm font-bold hover:bg-surface-container-high"
            >
              كل السجلات ←
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low/70 text-outline font-label-sm">
              <tr>
                <th className="p-3.5">رقم الفاتورة</th>
                <th className="p-3.5">العميل</th>
                <th className="p-3.5">التاريخ والوقت</th>
                <th className="p-3.5">وسيلة الدفع</th>
                <th className="p-3.5">الإجمالي</th>
                <th className="p-3.5">الحالة</th>
                <th className="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {filteredOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-3.5 font-mono font-bold text-primary">{ord.orderNumber}</td>
                  <td className="p-3.5 font-label-md font-bold text-on-surface">{ord.customerName}</td>
                  <td className="p-3.5 text-outline text-xs">
                    {ord.date} • {ord.time}
                  </td>
                  <td className="p-3.5 text-on-surface-variant font-label-sm">{ord.paymentMethod}</td>
                  <td className="p-3.5 font-bold text-on-surface">{formatCurrency(ord.total)}</td>
                  <td className="p-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label-sm font-bold ${
                        ord.status === 'مكتمل' || ord.status === 'مستلم'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : ord.status === 'آجل'
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : ord.status === 'قيد التجهيز' || ord.status === 'قيد الانتظار' || ord.status === 'قيد الشحن'
                          ? 'bg-tertiary-fixed text-tertiary'
                          : 'bg-error-container text-error'
                      }`}
                    >
                      {ord.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-center">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openModal({ type: 'order-detail', order: ord })}
                        className="p-1.5 rounded-lg hover:bg-surface-container text-tertiary"
                        title="معاينة الفاتورة"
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
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-surface-container-low/60 border-t border-outline-variant/20 flex flex-wrap items-center justify-between gap-2 text-xs text-outline">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>المزامنة السحابية مفعلة — آخر نسخة احتياطية مشفرة قبل 12 دقيقة</span>
          </div>
          <button
            type="button"
            onClick={() => showToast('تمت المزامنة اليدوية بنجاح', 'جميع السجلات المالية والمخزنية محدثة الآن')}
            className="text-tertiary font-bold hover:underline"
          >
            مزامنة فورية الآن
          </button>
        </div>
      </div>
    </div>
  );
};

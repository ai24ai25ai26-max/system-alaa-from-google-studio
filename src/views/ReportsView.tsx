import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { ExpenseCategory } from '../types/erp';
import { calculateFinancialMetrics } from '../utils/accounting';
import { downloadCsv, formatCurrency, getProfitMarginPct, getTodayIsoDate } from '../utils/format';

const EXPENSE_CHART_META: Record<ExpenseCategory, { label: string; color: string }> = {
  rent: { label: 'إيجارات ومخازن', color: '#ff6b57' },
  salaries: { label: 'رواتب وأجور', color: '#006398' },
  facilities: { label: 'مرافق وفواتير', color: '#10b981' },
  shipping: { label: 'شحن ونقل', color: '#f59e0b' },
  marketing: { label: 'تسويق وإعلانات', color: '#8b5cf6' },
  petty_cash: { label: 'نثرية وصيانة', color: '#64748b' },
};

export const ReportsView: React.FC = () => {
  const { orders, products, expenses, recurringRules, setIsAiOpen, canUseAI, showToast } = useERP();
  const [period, setPeriod] = useState<'all' | 'this_month' | 'may_2025'>('all');
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  const currentMonth = getTodayIsoDate().slice(0, 7);

  const scopedOrders = useMemo(() => {
    if (period === 'all') return orders;
    const prefix = period === 'this_month' ? currentMonth : '2025-05';
    return orders.filter((o) => o.date.startsWith(prefix));
  }, [orders, period, currentMonth]);

  const scopedExpenses = useMemo(() => {
    if (period === 'all') return expenses;
    const prefix = period === 'this_month' ? currentMonth : '2025-05';
    return expenses.filter((e) => e.date.startsWith(prefix));
  }, [expenses, period, currentMonth]);

  const scopedRules = useMemo(() => {
    if (period === 'all' || period === 'this_month') return recurringRules;
    return recurringRules.filter((r) => !r.startDate || r.startDate <= '2025-05-31');
  }, [recurringRules, period]);

  const metrics = useMemo(
    () => calculateFinancialMetrics(scopedOrders, products, scopedExpenses, scopedRules),
    [scopedOrders, products, scopedExpenses, scopedRules]
  );

  const cogsPct =
    metrics.itemsSales > 0 ? ((metrics.realCogs / metrics.itemsSales) * 100).toFixed(1) : '0';
  const netMarginPct =
    metrics.itemsSales > 0 ? ((metrics.netProfit / metrics.itemsSales) * 100).toFixed(1) : '0';

  const series = useMemo(() => {
    const fulfilled = scopedOrders.filter((o) => o.status === 'مكتمل');
    const orderGross = (o: (typeof fulfilled)[number]) => {
      const sales = o.items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
      const cost = o.items.reduce((s, it) => s + (it.costPrice ?? 0) * it.qty, 0);
      const mShip =
        (o.shippingPayer === 'merchant' ? o.shippingCost ?? 0 : 0) +
        (o.extraExpensesPayer === 'merchant' ? o.extraExpenses ?? 0 : 0);
      return { sales, gross: sales - cost - mShip };
    };

    const buckets = new Map<string, { label: string; rev: number; exp: number; profit: number }>();

    if (granularity === 'daily') {
      const days = new Set<string>([
        ...fulfilled.map((o) => o.date),
        ...scopedExpenses.map((e) => e.date),
      ]);
      const sortedDays = Array.from(days).sort().slice(-7);
      for (const d of sortedDays) {
        buckets.set(d, { label: d.slice(5), rev: 0, exp: 0, profit: 0 });
      }
      for (const o of fulfilled) {
        const b = buckets.get(o.date);
        if (!b) continue;
        const { sales, gross } = orderGross(o);
        b.rev += sales;
        b.profit += gross;
      }
      for (const e of scopedExpenses) {
        const b = buckets.get(e.date);
        if (b) {
          b.exp += e.amount;
          b.profit -= e.amount;
        }
      }
    } else if (granularity === 'weekly') {
      const weeks = ['الأسبوع 1', 'الأسبوع 2', 'الأسبوع 3', 'الأسبوع 4'];
      weeks.forEach((w) => buckets.set(w, { label: w, rev: 0, exp: 0, profit: 0 }));
      const weekKey = (dateStr: string) => {
        const day = Number(dateStr.slice(8, 10)) || 1;
        if (day <= 7) return 'الأسبوع 1';
        if (day <= 14) return 'الأسبوع 2';
        if (day <= 21) return 'الأسبوع 3';
        return 'الأسبوع 4';
      };
      for (const o of fulfilled) {
        const b = buckets.get(weekKey(o.date));
        if (!b) continue;
        const { sales, gross } = orderGross(o);
        b.rev += sales;
        b.profit += gross;
      }
      for (const e of scopedExpenses) {
        const b = buckets.get(weekKey(e.date));
        if (b) {
          b.exp += e.amount;
          b.profit -= e.amount;
        }
      }
    } else {
      const months = new Set<string>([
        ...fulfilled.map((o) => o.date.slice(0, 7)),
        ...scopedExpenses.map((e) => e.date.slice(0, 7)),
      ]);
      const sortedMonths = Array.from(months).sort().slice(-6);
      for (const m of sortedMonths) {
        buckets.set(m, { label: m, rev: 0, exp: 0, profit: 0 });
      }
      for (const o of fulfilled) {
        const b = buckets.get(o.date.slice(0, 7));
        if (!b) continue;
        const { sales, gross } = orderGross(o);
        b.rev += sales;
        b.profit += gross;
      }
      for (const e of scopedExpenses) {
        const b = buckets.get(e.date.slice(0, 7));
        if (b) {
          b.exp += e.amount;
          b.profit -= e.amount;
        }
      }
    }

    const list = Array.from(buckets.values());
    return list.length > 0 ? list : [{ label: 'لا توجد بيانات', rev: 0, exp: 0, profit: 0 }];
  }, [scopedOrders, scopedExpenses, granularity]);

  const maxVal = Math.max(
    ...series.map((s) => Math.max(s.rev, s.exp, Math.abs(s.profit))),
    1
  );

  // Expense Breakdown for SVG Donut
  const expenseBreakdown = useMemo(() => {
    const sums = new Map<ExpenseCategory, number>();
    for (const e of scopedExpenses) {
      sums.set(e.category, (sums.get(e.category) ?? 0) + e.amount);
    }
    const total = Array.from(sums.values()).reduce((s, v) => s + v, 0);
    const items = (Object.keys(EXPENSE_CHART_META) as ExpenseCategory[])
      .map((cat) => {
        const value = sums.get(cat) ?? 0;
        return {
          category: cat,
          label: EXPENSE_CHART_META[cat].label,
          color: EXPENSE_CHART_META[cat].color,
          value,
          pct: total > 0 ? Math.round((value / total) * 100) : 0,
        };
      })
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
    return { total, items };
  }, [scopedExpenses]);

  // Top Profitable Products for Horizontal Bar Chart
  const topProfitableProducts = useMemo(() => {
    const sorted = [...products]
      .map((p) => ({
        ...p,
        unitProfit: p.sellPrice - p.costPrice,
        margin: getProfitMarginPct(p.costPrice, p.sellPrice),
      }))
      .sort((a, b) => b.unitProfit - a.unitProfit)
      .slice(0, 6);
    const maxProfit = Math.max(...sorted.map((p) => p.unitProfit), 1);
    return { sorted, maxProfit };
  }, [products]);

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">التقارير المالية وتحليل صافي الأرباح</h1>
          <p className="font-body-md text-on-surface-variant">
            ملخص الأرباح الحقيقية من الطلبات المكتملة فقط، تكلفة البضاعة الفعلية، والمصروفات بالرسوم البيانية
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            className="h-[42px] px-3.5 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25"
          >
            <option value="all">كل الفترات (البيانات الحية)</option>
            <option value="this_month">الشهر الحالي ({currentMonth})</option>
            <option value="may_2025">مايو 2025 (بيانات الأساس)</option>
          </select>
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                'profitability-report.csv',
                ['الصنف', 'SKU', 'التكلفة', 'سعر البيع', 'هامش الربح %', 'المخزون المتاح'],
                products.map((p) => [
                  p.name,
                  p.sku,
                  p.costPrice,
                  p.sellPrice,
                  `${getProfitMarginPct(p.costPrice, p.sellPrice)}%`,
                  p.stock,
                ])
              );
              showToast('تم تصدير تقرير الربحية', 'تم تحميل ملف CSV');
            }}
            className="h-[42px] px-4 rounded-xl bg-surface-container-high text-on-surface font-label-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">download</span>
            <span>تصدير التقرير</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-[42px] px-4 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">print</span>
            <span>طباعة PDF</span>
          </button>
        </div>
      </div>

      {/* 5 Executive Financial KPIs (Real Accounting Engine + Isolated Deposits KPI) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-gutter tabular-nums">
        <div
          className={`p-5 rounded-2xl text-white shadow-lg ${
            metrics.netProfit >= 0
              ? 'bg-gradient-to-bl from-emerald-600 to-emerald-700'
              : 'bg-gradient-to-bl from-rose-600 to-rose-700'
          }`}
        >
          <span className="font-label-sm text-white/85 block">صافي الربح المحقق</span>
          <span className="font-headline-md font-extrabold mt-1 block">
            {formatCurrency(metrics.netProfit)}
          </span>
          <span className="font-label-sm text-white/90 mt-1 block">
            هامش صافي: {netMarginPct}% • مجمل الربح: {formatCurrency(metrics.grossProfit)}
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">مبيعات البضاعة المؤكدة (مكتمل)</span>
          <span className="font-headline-md font-extrabold text-on-surface mt-1 block">
            {formatCurrency(metrics.itemsSales)}
          </span>
          <span className="font-label-sm text-emerald-600 mt-1 block">
            من {metrics.fulfilledOrdersCount} طلب مكتمل ومُسلّم
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">التكلفة الفعلية للبضاعة</span>
          <span className="font-headline-md font-extrabold text-tertiary mt-1 block">
            {formatCurrency(metrics.realCogs)}
          </span>
          <span className="font-label-sm text-outline mt-1 block">
            {cogsPct}% من المبيعات • شحن تاجر: {formatCurrency(metrics.merchantShippingExpenses)}
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">المصروفات والمصاريف الثابتة</span>
          <span className="font-headline-md font-extrabold text-primary mt-1 block">
            {formatCurrency(metrics.operatingExpenses)}
          </span>
          <span className="font-label-sm text-outline mt-1 block">
            رواتب، إيجارات، مرافق، ومصروفات يومية
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-amber-500/10 shadow-sm border border-amber-500/30">
          <span className="font-label-sm text-amber-800 dark:text-amber-300 font-bold block">
            عربونات طلبات قيد الشحن
          </span>
          <span className="font-headline-md font-extrabold text-amber-800 dark:text-amber-300 mt-1 block">
            {formatCurrency(metrics.pendingShippingDeposits)}
          </span>
          <span className="font-label-sm text-amber-700 dark:text-amber-200 mt-1 block">
            {metrics.pendingDepositsOrdersCount} طلب معلّق — بالخزينة ومعزولة عن المبيعات
          </span>
        </div>
      </div>

      {/* Main Comparison Chart (Sales vs Expenses vs Profit) + Live Income Statement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        <div className="lg:col-span-7 p-space-lg rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold">
                مقارنة المبيعات بالمصروفات وصافي الربح
              </h2>
              <p className="font-body-sm text-outline">أرقام فعلية من الطلبات المكتملة والمصروفات المسجلة (ج.م)</p>
            </div>
            <div className="p-1 rounded-xl bg-surface-container flex items-center gap-1">
              {[
                { id: 'daily', label: 'يومي' },
                { id: 'weekly', label: 'أسبوعي' },
                { id: 'monthly', label: 'شهري' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGranularity(g.id as typeof granularity)}
                  className={`px-3 py-1 rounded-lg font-label-sm ${
                    granularity === g.id
                      ? 'bg-primary-container text-on-primary font-bold'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-56 flex items-end justify-around gap-3 pt-4 border-b border-outline-variant/25 pb-2">
            {series.map((bar) => (
              <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <div className="w-full max-w-[74px] flex items-end justify-center gap-1 h-full">
                  <div
                    className="w-1/3 rounded-t-lg bg-primary-container/90 transition-all duration-300"
                    style={{ height: `${Math.max(4, Math.round((bar.rev / maxVal) * 100))}%` }}
                    title={`المبيعات المؤكدة: ${formatCurrency(bar.rev)}`}
                  />
                  <div
                    className="w-1/3 rounded-t-lg bg-amber-500/85 transition-all duration-300"
                    style={{ height: `${Math.max(4, Math.round((bar.exp / maxVal) * 100))}%` }}
                    title={`المصروفات: ${formatCurrency(bar.exp)}`}
                  />
                  <div
                    className={`w-1/3 rounded-t-lg transition-all duration-300 ${
                      bar.profit >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                    style={{ height: `${Math.max(4, Math.round((Math.abs(bar.profit) / maxVal) * 100))}%` }}
                    title={`صافي الفترة: ${formatCurrency(bar.profit)}`}
                  />
                </div>
                <span className="font-label-sm text-outline whitespace-nowrap">{bar.label}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 pt-3 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-primary-container" /> المبيعات المؤكدة
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-500" /> المصروفات
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500" /> صافي الربح
            </span>
          </div>
        </div>

        {/* Live Income Statement & Aladdin Financial AI */}
        <div className="lg:col-span-5 p-space-lg rounded-2xl bg-gradient-to-b from-surface-container-lowest to-primary-container/10 shadow-sm border border-primary-container/25 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined">calculate</span>
                </span>
                <div>
                  <h3 className="font-headline-sm text-on-surface font-bold">ملخص الأرباح والخسائر الحقيقي</h3>
                  <span className="font-label-sm text-primary">أرقام فعلية بدون تقديرات ثابتة</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-lowest/95 space-y-2 text-xs tabular-nums border border-outline-variant/15">
              <div className="flex justify-between">
                <span className="text-outline">مبيعات البضاعة المؤكدة (مكتمل):</span>
                <span className="font-bold text-on-surface">{formatCurrency(metrics.itemsSales)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">(-) تكلفة البضاعة المباعة الفعلية:</span>
                <span className="font-bold text-tertiary">-{formatCurrency(metrics.realCogs)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">(-) مصاريف شحن وتغليف على التاجر:</span>
                <span className="font-bold text-tertiary">-{formatCurrency(metrics.merchantShippingExpenses)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-outline-variant/20 font-bold">
                <span className="text-on-surface">(=) مجمل الربح:</span>
                <span className="text-emerald-600">{formatCurrency(metrics.grossProfit)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">(-) المصروفات والمصاريف الثابتة:</span>
                <span className="font-bold text-primary">-{formatCurrency(metrics.operatingExpenses)}</span>
              </div>
              {metrics.retainedDeposits > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>(+) عربونات محتجزة (ملغي / مرتجع):</span>
                  <span className="font-bold">+{formatCurrency(metrics.retainedDeposits)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-outline-variant/30 text-sm font-extrabold">
                <span className="text-on-surface">(=) صافي الربح النهائي:</span>
                <span className={metrics.netProfit >= 0 ? 'text-emerald-600' : 'text-error'}>
                  {formatCurrency(metrics.netProfit)}
                </span>
              </div>
            </div>
          </div>

          {canUseAI && (
            <button
              type="button"
              onClick={() => setIsAiOpen(true)}
              className="w-full h-[42px] rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md hover:brightness-105 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-lg">auto_awesome</span>
              <span>تحليل الأرباح بالذكاء الاصطناعي</span>
            </button>
          )}
        </div>
      </div>

      {/* Visual Charts Row 2: Expense Breakdown Donut + Top Profitable Products Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Expense Breakdown Donut */}
        <div className="lg:col-span-5 p-space-lg rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline-sm text-on-surface font-bold">توزيع المصروفات حسب النوع</h2>
            <p className="font-body-sm text-outline">نسبة كل بند من إجمالي المصروفات المسجلة</p>
          </div>

          {expenseBreakdown.items.length > 0 ? (
            <>
              <div className="flex items-center justify-center my-2">
                <div className="relative w-44 h-44">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    {(() => {
                      const r = 37;
                      const circ = 2 * Math.PI * r;
                      let offset = 0;
                      return expenseBreakdown.items.map((item) => {
                        const len = (item.value / expenseBreakdown.total) * circ;
                        const el = (
                          <circle
                            key={item.category}
                            cx="50"
                            cy="50"
                            r={r}
                            fill="transparent"
                            stroke={item.color}
                            strokeWidth="13"
                            strokeDasharray={`${len} ${circ}`}
                            strokeDashoffset={-offset}
                          >
                            <title>{`${item.label}: ${formatCurrency(item.value)} (${item.pct}%)`}</title>
                          </circle>
                        );
                        offset += len;
                        return el;
                      });
                    })()}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                    <span className="font-label-sm text-outline text-[11px]">إجمالي المصروفات</span>
                    <span className="font-label-lg font-extrabold text-on-surface tabular-nums">
                      {formatCurrency(expenseBreakdown.total)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 tabular-nums">
                {expenseBreakdown.items.map((item) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-on-surface font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="font-bold text-on-surface">
                      {item.pct}% ({formatCurrency(item.value)})
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-outline text-sm">
              لا توجد مصروفات مسجلة في هذه الفترة لعرض الرسم البياني.
            </div>
          )}
        </div>

        {/* Top Profitable Products Horizontal Bar Chart */}
        <div className="lg:col-span-7 p-space-lg rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold">أعلى الأصناف ربحية (ربح الوحدة)</h2>
              <p className="font-body-sm text-outline">مقارنة سريعة لصافي ربح القطعة الواحدة ونسبة الهامش</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-label-sm font-bold">
              أعلى {topProfitableProducts.sorted.length} أصناف
            </span>
          </div>

          <div className="space-y-3.5 tabular-nums">
            {topProfitableProducts.sorted.map((p) => {
              const barPct = Math.max(8, Math.round((p.unitProfit / topProfitableProducts.maxProfit) * 100));
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-label-md font-bold text-on-surface truncate">{p.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-extrabold text-emerald-600">
                        +{formatCurrency(p.unitProfit)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] font-bold">
                        +{p.margin}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-primary-container transition-all duration-300"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {topProfitableProducts.sorted.length === 0 && (
              <div className="py-10 text-center text-outline text-sm">لا توجد أصناف مسجلة بعد.</div>
            )}
          </div>
        </div>
      </div>

      {/* Product Profitability Table */}
      <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/20">
          <h2 className="font-headline-sm text-on-surface font-bold">تحليل ربحية الأصناف والهوامش</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low text-outline font-label-sm">
              <tr>
                <th className="p-3.5">الصنف</th>
                <th className="p-3.5">التصنيف</th>
                <th className="p-3.5">سعر التكلفة</th>
                <th className="p-3.5">سعر البيع</th>
                <th className="p-3.5">ربح الوحدة</th>
                <th className="p-3.5">نسبة الهامش</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {products.slice(0, 7).map((p) => {
                const margin = getProfitMarginPct(p.costPrice, p.sellPrice);
                return (
                  <tr key={p.id} className="hover:bg-surface-container-low/50">
                    <td className="p-3.5 font-label-md font-bold text-on-surface">{p.name}</td>
                    <td className="p-3.5 text-xs text-outline">{p.category}</td>
                    <td className="p-3.5 text-outline">{formatCurrency(p.costPrice)}</td>
                    <td className="p-3.5 font-bold text-on-surface">{formatCurrency(p.sellPrice)}</td>
                    <td className="p-3.5 font-bold text-emerald-600">
                      +{formatCurrency(p.sellPrice - p.costPrice)}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-bold">
                        +{margin}%
                      </span>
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


import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { downloadCsv, formatCurrency, getProfitMarginPct } from '../utils/format';

export const ReportsView: React.FC = () => {
  const { orders, products, expenses, setIsAiOpen, showToast } = useERP();
  const [period, setPeriod] = useState<'this_month' | 'q2_2025' | 'year_2025'>('this_month');
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  const multiplier = period === 'this_month' ? 1 : period === 'q2_2025' ? 3 : 12;

  const revenueBase = useMemo(
    () => orders.filter((o) => o.status !== 'ملغي').reduce((s, o) => s + o.total, 0) + 215000,
    [orders]
  );
  const cogsBase = Math.round(revenueBase * 0.62);
  const opexBase = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);

  const revenue = revenueBase * multiplier;
  const cogs = cogsBase * multiplier;
  const opex = opexBase * multiplier;
  const netProfit = revenue - cogs - opex;
  const netMarginPct = revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1) : '0';

  const series = useMemo(() => {
    if (granularity === 'daily') {
      return [
        { label: 'السبت', rev: 32, profit: 9 },
        { label: 'الأحد', rev: 38, profit: 11 },
        { label: 'الإثنين', rev: 35, profit: 10 },
        { label: 'الثلاثاء', rev: 44, profit: 14 },
        { label: 'الأربعاء', rev: 49, profit: 16 },
        { label: 'الخميس', rev: 56, profit: 19 },
        { label: 'الجمعة', rev: 42, profit: 13 },
      ];
    }
    if (granularity === 'weekly') {
      return [
        { label: 'الأسبوع 1', rev: 185, profit: 52 },
        { label: 'الأسبوع 2', rev: 210, profit: 61 },
        { label: 'الأسبوع 3', rev: 245, profit: 74 },
        { label: 'الأسبوع 4', rev: 268, profit: 84 },
      ];
    }
    return [
      { label: 'يناير', rev: 420, profit: 112 },
      { label: 'فبراير', rev: 465, profit: 128 },
      { label: 'مارس', rev: 510, profit: 146 },
      { label: 'أبريل', rev: 540, profit: 158 },
      { label: 'مايو', rev: 590, profit: 179 },
    ];
  }, [granularity]);

  const maxVal = Math.max(...series.map((s) => s.rev), 100);

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">التقارير المالية وتحليل صافي الأرباح</h1>
          <p className="font-body-md text-on-surface-variant">
            قائمة الدخل التقديرية، هوامش ربحية الأصناف، وتحليلات علاء الدين المالية الذكية
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            className="h-[42px] px-3.5 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25"
          >
            <option value="this_month">الشهر الحالي (مايو 2025)</option>
            <option value="q2_2025">الربع الثاني (Q2 2025)</option>
            <option value="year_2025">السنة المالية الكاملة (2025)</option>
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

      {/* 4 Executive Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter tabular-nums">
        <div className="p-5 rounded-2xl bg-gradient-to-bl from-emerald-600 to-emerald-700 text-white shadow-lg">
          <span className="font-label-sm text-white/85 block">صافي الربح المحقق</span>
          <span className="font-headline-md font-extrabold mt-1 block">{formatCurrency(netProfit)}</span>
          <span className="font-label-sm text-emerald-100 mt-1 block">هامش ربح صافي: {netMarginPct}%</span>
        </div>
        <div className="p-5 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">إجمالي الإيرادات والمبيعات</span>
          <span className="font-headline-md font-extrabold text-on-surface mt-1 block">
            {formatCurrency(revenue)}
          </span>
          <span className="font-label-sm text-emerald-600 mt-1 block">+14.6% نمو قياسي</span>
        </div>
        <div className="p-5 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">تكلفة البضاعة المباعة (COGS)</span>
          <span className="font-headline-md font-extrabold text-tertiary mt-1 block">
            {formatCurrency(cogs)}
          </span>
          <span className="font-label-sm text-outline mt-1 block">62% من إجمالي المبيعات</span>
        </div>
        <div className="p-5 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">المصروفات التشغيلية (OpEx)</span>
          <span className="font-headline-md font-extrabold text-primary mt-1 block">
            {formatCurrency(opex)}
          </span>
          <span className="font-label-sm text-outline mt-1 block">رواتب، إيجارات، وشحن</span>
        </div>
      </div>

      {/* Chart + Aladdin Financial AI Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        <div className="lg:col-span-8 p-space-lg rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold">مقارنة الإيرادات بصافي الأرباح</h2>
              <p className="font-body-sm text-outline">القيم بالألف جنيه مصري (ج.م)</p>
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
                <div className="w-full max-w-[54px] flex items-end justify-center gap-1.5 h-full">
                  <div
                    className="w-1/2 rounded-t-lg bg-primary-container/85 transition-all duration-300"
                    style={{ height: `${Math.round((bar.rev / maxVal) * 100)}%` }}
                    title={`الإيرادات: ${bar.rev} ألف`}
                  />
                  <div
                    className="w-1/2 rounded-t-lg bg-emerald-500 transition-all duration-300"
                    style={{ height: `${Math.round((bar.profit / maxVal) * 100)}%` }}
                    title={`صافي الربح: ${bar.profit} ألف`}
                  />
                </div>
                <span className="font-label-sm text-outline whitespace-nowrap">{bar.label}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-6 pt-3 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-primary-container" /> الإيرادات الإجمالية
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500" /> صافي الربح المحقق
            </span>
          </div>
        </div>

        {/* Aladdin Financial AI Insights */}
        <div className="lg:col-span-4 p-space-lg rounded-2xl bg-gradient-to-b from-surface-container-lowest to-primary-container/10 shadow-sm border border-primary-container/25 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined">auto_awesome</span>
              </span>
              <div>
                <h3 className="font-headline-sm text-on-surface font-bold">تحليل علاء الدين المالي</h3>
                <span className="font-label-sm text-primary">توصيات تعظيم الأرباح</span>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="p-3 rounded-xl bg-surface-container-lowest/90 shadow-xs">
                <p className="font-bold text-on-surface">1. أعلى فئة ربحية</p>
                <p className="text-on-surface-variant text-xs mt-0.5">
                  قسم "العطور والإلكترونيات" يحقق هامش ربح يتجاوز 42% مع سرعة دوران مخزون ممتازة.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-lowest/90 shadow-xs">
                <p className="font-bold text-on-surface">2. كفاءة المصروفات</p>
                <p className="text-on-surface-variant text-xs mt-0.5">
                  تبلغ المصروفات التشغيلية 18% فقط من الإيرادات — ضمن النطاق الآمن المستهدف.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAiOpen(true)}
            className="w-full h-[42px] rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md hover:brightness-105"
          >
            فتح محادثة التحليل المالي
          </button>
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

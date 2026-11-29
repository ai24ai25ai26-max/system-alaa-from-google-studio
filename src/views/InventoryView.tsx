import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { downloadCsv, formatCurrency, getProfitMarginPct } from '../utils/format';
import { SmartImage } from '../components/common/SmartImage';

export const InventoryView: React.FC = () => {
  const { products, suppliers, openModal, showToast } = useERP();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const [supplierFilter, setSupplierFilter] = useState('الكل');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  const categories = useMemo(
    () => ['الكل', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'الكل' && p.category !== categoryFilter) return false;
      if (supplierFilter !== 'الكل' && p.supplierId !== supplierFilter) return false;
      if (stockFilter === 'low' && (p.stock === 0 || p.stock > p.minStock)) return false;
      if (stockFilter === 'out' && p.stock !== 0) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.barcode.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, supplierFilter, stockFilter]);

  const totalCostValue = useMemo(
    () => products.reduce((s, p) => s + p.costPrice * p.stock, 0),
    [products]
  );
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outStockCount = products.filter((p) => p.stock === 0).length;

  const handleExport = () => {
    downloadCsv(
      'inventory-catalog.csv',
      ['SKU', 'الباركود', 'اسم الصنف', 'التصنيف', 'سعر الشراء', 'سعر البيع', 'الرصيد', 'المورد'],
      filtered.map((p) => [
        p.sku,
        p.barcode,
        p.name,
        p.category,
        p.costPrice,
        p.sellPrice,
        p.stock,
        p.supplierName,
      ])
    );
    showToast('تم تصدير جرد المخزون', `تم تصدير ${filtered.length} صنف بصيغة CSV`);
  };

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">إدارة المنتجات والمخزون المستودعي</h1>
          <p className="font-body-md text-on-surface-variant">
            متابعة الأرصدة الفعلية، هوامش الربح، تنبيهات النواقص، وطباعة ملصقات الباركود
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">download</span>
            <span>تصدير CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'barcode-batch' })}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg text-tertiary">qr_code_2</span>
            <span>طباعة باركود</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'stock-audit' })}
            className="h-[42px] px-4 rounded-xl bg-surface-container-high text-on-surface font-label-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg text-primary">swap_vert</span>
            <span>تسوية جرد سريع</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'product' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            <span>إضافة صنف جديد</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">قيمة المخزون بالتكلفة</span>
          <span className="font-headline-md font-extrabold text-on-surface mt-1 block">
            {formatCurrency(totalCostValue)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">إجمالي بطاقات الأصناف</span>
          <span className="font-headline-md font-extrabold text-tertiary mt-1 block">
            {products.length} صنف
          </span>
        </div>
        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
          className="text-right p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 hover:ring-2 hover:ring-amber-500/40 transition-all"
        >
          <span className="font-label-sm text-outline block">أصناف تحت حد الأمان</span>
          <span className="font-headline-md font-extrabold text-amber-700 dark:text-amber-300 mt-1 block">
            {lowStockCount} تنبيهات
          </span>
        </button>
        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === 'out' ? 'all' : 'out')}
          className="text-right p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 hover:ring-2 hover:ring-error/40 transition-all"
        >
          <span className="font-label-sm text-outline block">أصناف نفدت تماماً</span>
          <span className="font-headline-md font-extrabold text-error mt-1 block">
            {outStockCount} صنف نافد
          </span>
        </button>
      </div>

      {/* Filter Bar */}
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
              placeholder="بحث بالاسم، الباركود، أو كود SKU..."
              className="w-full h-[42px] pr-10 pl-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-label-md"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'الكل' ? 'كل الأقسام' : c}
              </option>
            ))}
          </select>

          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-label-md"
          >
            <option value="الكل">جميع الموردين</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
            className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-label-md"
          >
            <option value="all">جميع حالات الرصيد</option>
            <option value="low">قارب على النفاد</option>
            <option value="out">نفد من المخزن</option>
          </select>
        </div>
      </div>

      {/* Product Catalog Table */}
      <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low text-outline font-label-sm">
              <tr>
                <th className="p-3.5">المنتج</th>
                <th className="p-3.5">SKU / الباركود</th>
                <th className="p-3.5">التصنيف</th>
                <th className="p-3.5">التكلفة</th>
                <th className="p-3.5">سعر البيع</th>
                <th className="p-3.5">الهامش</th>
                <th className="p-3.5">الرصيد المتاح</th>
                <th className="p-3.5">المورد</th>
                <th className="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {filtered.map((p) => {
                const margin = getProfitMarginPct(p.costPrice, p.sellPrice);
                return (
                  <tr key={p.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0">
                          <SmartImage src={p.image} alt={p.name} />
                        </div>
                        <div className="min-w-0">
                          <span className="font-label-md font-bold text-on-surface block truncate max-w-[200px]">
                            {p.name}
                          </span>
                          <span className="text-xs text-outline">{p.unit}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-xs">
                      <span className="font-bold text-on-surface block">{p.sku}</span>
                      <span className="text-outline">{p.barcode}</span>
                    </td>
                    <td className="p-3.5 font-label-sm text-on-surface-variant">{p.category}</td>
                    <td className="p-3.5 text-outline">{formatCurrency(p.costPrice)}</td>
                    <td className="p-3.5 font-bold text-primary">{formatCurrency(p.sellPrice)}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-bold">
                        +{margin}%
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full font-label-sm font-bold inline-flex items-center gap-1 ${
                          p.stock === 0
                            ? 'bg-error-container text-error'
                            : p.stock <= p.minStock
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {p.stock} {p.unit}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs text-on-surface-variant max-w-[160px] truncate">
                      {p.supplierName}
                    </td>
                    <td className="p-3.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'stock-audit', product: p })}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-tertiary"
                          title="جرد وتعديل الكمية"
                        >
                          <span className="material-symbols-outlined text-lg">swap_vert</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'product', editProduct: p })}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-outline hover:text-on-surface"
                          title="تعديل الصنف"
                        >
                          <span className="material-symbols-outlined text-lg">edit</span>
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

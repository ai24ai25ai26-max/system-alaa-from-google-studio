import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { formatCurrency, getProfitMarginPct } from '../../utils/format';
import { SmartImage } from '../common/SmartImage';
import { INITIAL_PRODUCTS } from '../../data/seedData';
import { PhoneField } from '../common/PhoneField';
import { AIPrefillBanner } from '../common/AIPrefillBanner';
import { isValidPhone, normalizeEgyptPhone } from '../../utils/egypt';

const PRODUCT_CATEGORIES = ['مشروبات ومأكولات', 'إلكترونيات', 'إكسسوارات', 'عطور', 'ملابس', 'مستلزمات'];
const PRODUCT_UNITS = ['قطعة', 'علبة', 'كيلوجرام', 'زجاجة'];

export const AddProductModal: React.FC = () => {
  const { modal, closeModal, suppliers, addProduct, updateProduct, addSupplier, showToast } = useERP();
  const editing = modal.type === 'product' ? modal.editProduct ?? null : null;
  const prefill = modal.type === 'product' ? modal.prefill : undefined;

  const matchedSup =
    (prefill?.supplierId ? suppliers.find((s) => s.id === prefill.supplierId) : undefined) ??
    (prefill?.supplierName
      ? suppliers.find(
          (s) =>
            s.name.toLowerCase().includes(prefill.supplierName!.trim().toLowerCase()) ||
            prefill.supplierName!.trim().toLowerCase().includes(s.name.toLowerCase())
        )
      : undefined);

  const [name, setName] = useState(editing?.name ?? prefill?.name ?? '');
  const [category, setCategory] = useState(
    editing?.category ??
      (prefill?.category && PRODUCT_CATEGORIES.includes(prefill.category) ? prefill.category : 'مشروبات ومأكولات')
  );
  const [barcode, setBarcode] = useState(editing?.barcode ?? prefill?.barcode ?? '6221004901234');
  const [sku, setSku] = useState(
    editing?.sku ?? prefill?.sku ?? `SKU-${Math.floor(90000 + Math.random() * 9000)}`
  );
  const [unit, setUnit] = useState(
    editing?.unit ?? (prefill?.unit && PRODUCT_UNITS.includes(prefill.unit) ? prefill.unit : 'قطعة')
  );
  const [costPrice, setCostPrice] = useState(
    editing?.costPrice ?? (prefill?.costPrice !== undefined ? Math.max(0, prefill.costPrice) : 50)
  );
  const [sellPrice, setSellPrice] = useState(
    editing?.sellPrice ?? (prefill?.sellPrice !== undefined ? Math.max(0, prefill.sellPrice) : 70)
  );
  const [wholesalePrice, setWholesalePrice] = useState(
    editing?.wholesalePrice ??
      (prefill?.wholesalePrice !== undefined
        ? Math.max(0, prefill.wholesalePrice)
        : prefill?.sellPrice !== undefined
        ? Math.max(0, prefill.sellPrice)
        : 62)
  );
  const [stock, setStock] = useState(
    editing?.stock ?? (prefill?.stock !== undefined ? Math.max(0, prefill.stock) : 50)
  );
  const [minStock, setMinStock] = useState(
    editing?.minStock ?? (prefill?.minStock !== undefined ? Math.max(0, prefill.minStock) : 10)
  );
  const [supplierId, setSupplierId] = useState(
    editing?.supplierId ?? matchedSup?.id ?? suppliers[0]?.id ?? 'sup-1'
  );

  // Inline quick add supplier state
  const [showNewSupplier, setShowNewSupplier] = useState(false);
  const [newSupName, setNewSupName] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupInternational, setNewSupInternational] = useState(false);
  const [newSupContact, setNewSupContact] = useState('');

  if (modal.type !== 'product') return null;

  const marginPct = getProfitMarginPct(costPrice, sellPrice);

  const handleGenerateBarcode = () => {
    const rand = Math.floor(100000000 + Math.random() * 899999999);
    setBarcode(`6221${rand}`);
  };

  const handleCreateInlineSupplier = () => {
    if (!newSupName.trim() || !newSupPhone.trim()) {
      showToast('بيانات المورد ناقصة', 'اكتب اسم المورد ورقم هاتفه على الأقل', 'warning');
      return;
    }
    if (!isValidPhone(newSupPhone, newSupInternational)) {
      showToast(
        'رقم الهاتف غير صحيح',
        newSupInternational ? 'أدخل رقم هاتف صحيح' : 'الرقم المصري يجب أن يتكون من 11 رقماً',
        'warning'
      );
      return;
    }
    const cleanPhone = newSupInternational
      ? newSupPhone.trim()
      : normalizeEgyptPhone(newSupPhone) || newSupPhone.trim();

    const created = addSupplier({
      name: newSupName.trim(),
      contactPerson: newSupContact.trim() || undefined,
      category: category || 'توريدات تجارية عامة',
      phone: cleanPhone,
      email: 'supply@company.eg',
      paymentTerms: 'كاش / آجل',
      balance: 0,
      status: 'نشط',
    });
    setSupplierId(created.id);
    setShowNewSupplier(false);
    setNewSupName('');
    setNewSupPhone('');
    setNewSupContact('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const sup = suppliers.find((s) => s.id === supplierId);
    const payload = {
      sku: sku.trim(),
      barcode: barcode.trim(),
      name: name.trim(),
      category,
      unit,
      costPrice,
      wholesalePrice,
      sellPrice,
      stock,
      minStock,
      supplierId,
      supplierName: sup?.name ?? 'مورد عام',
      image: editing?.image ?? INITIAL_PRODUCTS[6].image,
      specLabel: editing?.specLabel ?? unit,
      isPosFeatured: editing?.isPosFeatured ?? true,
    };
    if (editing) {
      updateProduct({ ...editing, ...payload });
    } else {
      addProduct(payload);
    }
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-3xl my-auto rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined">inventory_2</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-on-surface font-bold">
                {editing ? `تعديل الصنف: ${editing.name}` : 'إضافة منتج جديد للمخزن'}
              </h3>
              <span className="font-body-sm text-outline">حساب نسبة الربح تلقائياً وتجهيز الباركود</span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="w-8 h-8 rounded-xl bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-outline"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <AIPrefillBanner visible={Boolean(prefill)} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="font-label-md text-on-surface font-semibold">اسم المنتج *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: شاي سيلاني فاخر كلاسيك 250 جم"
                className="h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold">القسم *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              >
                <option>مشروبات ومأكولات</option>
                <option>إلكترونيات</option>
                <option>إكسسوارات</option>
                <option>عطور</option>
                <option>ملابس</option>
                <option>مستلزمات</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-surface-container-low/50">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold flex items-center justify-between">
                <span>باركود الصنف</span>
                <button
                  type="button"
                  onClick={handleGenerateBarcode}
                  className="text-primary font-label-sm hover:underline flex items-center gap-0.5"
                >
                  <span className="material-symbols-outlined text-xs">autorenew</span> توليد تلقائي
                </button>
              </label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold">كود الصنف (SKU)</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="h-[42px] px-3.5 rounded-xl bg-surface-container-lowest text-on-surface font-mono font-semibold focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold">الوحدة</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-md focus:outline-none"
              >
                <option value="قطعة">قطعة / حبة (Pcs)</option>
                <option value="علبة">علبة / كرتونة (Box)</option>
                <option value="كيلوجرام">كيلوجرام (Kg)</option>
                <option value="زجاجة">زجاجة / لتر</option>
              </select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-on-surface font-bold">الأسعار والتكلفة</span>
              <span className="font-body-sm text-outline">يتم حساب نسبة الربح تلقائياً</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline font-semibold">سعر الشراء (التكلفة)</label>
                <input
                  type="number"
                  step="0.5"
                  value={costPrice}
                  onChange={(e) => setCostPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono font-bold tabular-nums focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-primary font-semibold">سعر البيع</label>
                <input
                  type="number"
                  step="0.5"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-primary font-mono font-bold tabular-nums focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline font-semibold">سعر الجملة</label>
                <input
                  type="number"
                  step="0.5"
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(Math.max(0, Number(e.target.value) || 0))}
                  className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono font-bold tabular-nums focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1 justify-end">
                <div className="h-[42px] px-3 rounded-xl bg-emerald-500/15 flex items-center justify-between tabular-nums">
                  <span className="font-label-sm text-emerald-800 dark:text-emerald-300 font-bold">نسبة الربح:</span>
                  <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
                    +{marginPct}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold">الكمية المتاحة بالمخزن</label>
              <input
                type="number"
                value={stock}
                onChange={(e) => setStock(Math.max(0, Number(e.target.value) || 0))}
                className="h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-amber-700 dark:text-amber-300 font-semibold">
                تنبيه نقص المخزون عند
              </label>
              <input
                type="number"
                value={minStock}
                onChange={(e) => setMinStock(Math.max(0, Number(e.target.value) || 0))}
                className="h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="font-label-md text-on-surface font-semibold">المورد الرئيسي</label>
                <button
                  type="button"
                  onClick={() => setShowNewSupplier((prev) => !prev)}
                  className="text-primary font-label-sm font-bold hover:underline flex items-center gap-0.5"
                >
                  <span className="material-symbols-outlined text-sm">
                    {showNewSupplier ? 'close' : 'add'}
                  </span>
                  <span>{showNewSupplier ? 'إغلاق' : 'إضافة مورد جديد'}</span>
                </button>
              </div>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {showNewSupplier && (
            <div className="p-4 rounded-xl bg-tertiary-fixed/20 border border-tertiary/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-label-md font-bold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-lg text-tertiary">local_shipping</span>
                  <span>إضافة مورد جديد سريعاً</span>
                </span>
                <span className="text-xs text-outline">يُحفظ في دليل الموردين ويُختار تلقائياً للصنف</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-on-surface font-semibold">اسم المورد / المصنع *</label>
                  <input
                    type="text"
                    value={newSupName}
                    onChange={(e) => setNewSupName(e.target.value)}
                    placeholder="مثال: مصنع الفتح"
                    className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                  />
                </div>
                <PhoneField
                  compact
                  label="رقم الموبايل / واتساب"
                  required
                  value={newSupPhone}
                  onChange={setNewSupPhone}
                  isInternational={newSupInternational}
                  onToggleInternational={setNewSupInternational}
                  inputClassName="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono text-xs focus:outline-none"
                />
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-on-surface font-semibold">اسم المسؤول (اختياري)</label>
                  <input
                    type="text"
                    value={newSupContact}
                    onChange={(e) => setNewSupContact(e.target.value)}
                    placeholder="اختياري"
                    className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCreateInlineSupplier}
                  className="h-9 px-4 rounded-xl bg-tertiary text-white font-label-sm font-bold shadow-sm hover:brightness-105 flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-base">check</span>
                  <span>حفظ واختيار المورد</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/20">
            <button
              type="button"
              onClick={closeModal}
              className="h-[42px] px-5 rounded-xl bg-surface-container text-on-surface font-label-md"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-[42px] px-6 rounded-xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-label-md font-bold shadow-lg flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-lg">save</span>
              <span>{editing ? 'حفظ التعديلات' : 'حفظ الصنف بالمخزن'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const StockAuditModal: React.FC = () => {
  const { modal, closeModal, products, adjustStock } = useERP();
  const prefill = modal.type === 'stock-audit' ? modal.prefill : undefined;
  const matchedProd =
    (prefill?.productId ? products.find((p) => p.id === prefill.productId) : undefined) ??
    (prefill?.productName
      ? products.find(
          (p) =>
            p.name.toLowerCase().includes(prefill.productName!.trim().toLowerCase()) ||
            prefill.productName!.trim().toLowerCase().includes(p.name.toLowerCase())
        )
      : undefined);
  const initialProd =
    matchedProd ?? (modal.type === 'stock-audit' && modal.product ? modal.product : products[7] ?? products[0]);

  const derivedFromActual = (() => {
    if (prefill?.actualStock !== undefined && initialProd) {
      const delta = prefill.actualStock - initialProd.stock;
      return {
        adjustType: (delta >= 0 ? 'add' : 'deduct') as 'add' | 'deduct',
        qty: Math.max(1, Math.abs(delta)),
      };
    }
    return {
      adjustType: (prefill?.adjustType === 'deduct' ? 'deduct' : 'add') as 'add' | 'deduct',
      qty: prefill?.qty && prefill.qty > 0 ? prefill.qty : 10,
    };
  })();

  const [selectedId, setSelectedId] = useState(initialProd?.id ?? '');
  const [adjustType, setAdjustType] = useState<'add' | 'deduct'>(derivedFromActual.adjustType);
  const [qty, setQty] = useState(derivedFromActual.qty);
  const [reason, setReason] = useState(prefill?.reason ?? 'استلام بضاعة جديدة للمخزن');

  if (modal.type !== 'stock-audit') return null;

  const activeProd = products.find((p) => p.id === selectedId) ?? initialProd;
  if (!activeProd) return null;

  const handleConfirm = () => {
    const delta = adjustType === 'add' ? Math.abs(qty) : -Math.abs(qty);
    adjustStock(activeProd.id, delta, reason);
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-lg rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl p-6 space-y-5 border border-outline-variant/30">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">swap_vert</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-on-surface font-bold">تعديل كمية المخزون</h3>
              <span className="font-body-sm text-outline">زيادة أو خصم كمية الصنف المتاحة بالمخزن</span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="w-8 h-8 rounded-xl bg-surface-container-low hover:bg-surface-container text-outline flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <AIPrefillBanner visible={Boolean(prefill)} />

        <select
          value={activeProd.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-label-md"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku}) — المتاح: {p.stock}
            </option>
          ))}
        </select>

        <div className="p-3.5 rounded-xl bg-surface-container-low/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
              <SmartImage src={activeProd.image} alt={activeProd.name} />
            </div>
            <div className="min-w-0">
              <span className="font-label-md text-on-surface font-bold block truncate">{activeProd.name}</span>
              <span className="font-body-sm text-outline text-xs block">
                {activeProd.sku} • التكلفة: {formatCurrency(activeProd.costPrice)}
              </span>
            </div>
          </div>
          <div className="text-left shrink-0">
            <span className="text-outline text-xs block">الكمية الحالية</span>
            <span className="font-mono text-headline-sm font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
              {activeProd.stock} {activeProd.unit}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAdjustType('add')}
              className={`p-3 rounded-xl font-label-md font-bold flex items-center justify-center gap-2 ${
                adjustType === 'add'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500'
                  : 'bg-surface-container-low text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-lg">add_circle</span>
              <span>زيادة الكمية (وارد)</span>
            </button>
            <button
              type="button"
              onClick={() => setAdjustType('deduct')}
              className={`p-3 rounded-xl font-label-md font-bold flex items-center justify-center gap-2 ${
                adjustType === 'deduct'
                  ? 'bg-error-container text-error ring-2 ring-error'
                  : 'bg-surface-container-low text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-lg">remove_circle</span>
              <span>خصم كمية (عجز / تالف)</span>
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label-md text-on-surface font-semibold">الكمية</label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              className="h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-mono font-extrabold text-lg tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label-md text-on-surface font-semibold">سبب التعديل (اختياري)</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-body-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={closeModal}
            className="h-10 px-4 rounded-xl bg-surface-container text-on-surface font-label-md"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="h-10 px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md"
          >
            حفظ تعديل الكمية
          </button>
        </div>
      </div>
    </div>
  );
};

export const BarcodeBatchModal: React.FC = () => {
  const { modal, closeModal, products, showToast } = useERP();
  const [selectedProductId, setSelectedProductId] = useState(products[6]?.id ?? products[0]?.id ?? '');
  const [labelSize, setLabelSize] = useState('حراري فردي (38 × 25 مم)');
  const [copies, setCopies] = useState(10);

  if (modal.type !== 'barcode-batch') return null;

  const prod = products.find((p) => p.id === selectedProductId) ?? products[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl p-6 space-y-5 border border-outline-variant/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">print</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-on-surface font-bold">طباعة ملصقات الباركود للمخزن</h3>
              <span className="font-body-sm text-outline">تجهيز قياسات الورق الحراري وعدد الملصقات للأصناف</span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="w-8 h-8 rounded-xl bg-surface-container-low text-outline flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div>
          <label className="font-label-sm text-on-surface font-semibold block mb-1">اختر الصنف للطباعة</label>
          <select
            value={prod?.id ?? ''}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.barcode})
              </option>
            ))}
          </select>
        </div>

        {prod && (
          <div className="p-5 rounded-xl bg-surface-container-low/70 flex flex-col items-center justify-center gap-2 text-center">
            <span className="font-label-sm text-outline">معاينة الملصق ({labelSize})</span>
            <div className="w-60 p-3 rounded-lg bg-white shadow-sm flex flex-col items-center justify-center gap-1 text-gray-900">
              <span className="font-bold text-xs truncate max-w-[210px]">علاء الدين - {prod.name}</span>
              <svg className="w-44 h-12" fill="currentColor" viewBox="0 0 160 50">
                <rect height="38" width="3" x="2" y="0" />
                <rect height="38" width="2" x="8" y="0" />
                <rect height="38" width="4" x="13" y="0" />
                <rect height="38" width="2" x="20" y="0" />
                <rect height="38" width="3" x="25" y="0" />
                <rect height="38" width="5" x="32" y="0" />
                <rect height="38" width="2" x="40" y="0" />
                <rect height="38" width="4" x="45" y="0" />
                <rect height="38" width="3" x="53" y="0" />
                <rect height="38" width="4" x="60" y="0" />
                <rect height="38" width="2" x="68" y="0" />
                <rect height="38" width="4" x="75" y="0" />
                <rect height="38" width="3" x="83" y="0" />
                <rect height="38" width="2" x="90" y="0" />
                <rect height="38" width="5" x="96" y="0" />
                <rect height="38" width="2" x="105" y="0" />
                <rect height="38" width="4" x="111" y="0" />
                <rect height="38" width="3" x="119" y="0" />
                <rect height="38" width="4" x="126" y="0" />
                <rect height="38" width="2" x="134" y="0" />
                <rect height="38" width="4" x="140" y="0" />
                <rect height="38" width="3" x="148" y="0" />
                <text fontFamily="monospace" fontSize="9" textAnchor="middle" x="80" y="48">
                  {prod.barcode}
                </text>
              </svg>
              <div className="w-full flex items-center justify-between text-[11px] font-bold px-1">
                <span>السعر: {formatCurrency(prod.sellPrice)}</span>
                <span>{prod.sku}</span>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-on-surface font-semibold">مقاس الورق والملصق</label>
            <select
              value={labelSize}
              onChange={(e) => setLabelSize(e.target.value)}
              className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface text-sm"
            >
              <option>حراري فردي (38 × 25 مم)</option>
              <option>حراري مزدوج (50 × 30 مم)</option>
              <option>ورق A4 كامل (24 ملصق بالورقة)</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-on-surface font-semibold">عدد النسخ</label>
            <input
              type="number"
              min={1}
              value={copies}
              onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))}
              className="h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={closeModal}
            className="h-10 px-4 rounded-xl bg-surface-container text-on-surface font-label-md"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => {
              showToast('تم إرسال أمر طباعة الملصقات', `عدد ${copies} ملصق مقاس ${labelSize}`);
              window.print();
              closeModal();
            }}
            className="h-10 px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">print</span>
            <span>إرسال للطابعة الآن</span>
          </button>
        </div>
      </div>
    </div>
  );
};

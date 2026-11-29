import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { formatCurrency } from '../../utils/format';
import { EGYPTIAN_GOVERNORATES, isValidEgyptPhone, normalizeEgyptPhone } from '../../utils/egypt';

export const AddCustomerModal: React.FC = () => {
  const { modal, closeModal, addCustomer, updateCustomer } = useERP();
  const editCustomer = modal.type === 'add-customer' ? modal.editCustomer : null;

  const [name, setName] = useState(editCustomer?.name ?? '');
  const [company, setCompany] = useState(editCustomer?.company ?? '');
  const [phone, setPhone] = useState(editCustomer?.phone ?? '');
  const [email, setEmail] = useState(editCustomer?.email ?? '');
  const [type, setType] = useState<'VIP' | 'نقدي' | 'آجل'>(editCustomer?.type ?? 'نقدي');
  const [creditLimit, setCreditLimit] = useState(editCustomer?.creditLimit ?? 25000);
  const [balance, setBalance] = useState(editCustomer?.balance ?? 0);
  const [governorate, setGovernorate] = useState(editCustomer?.governorate ?? 'القاهرة');
  const [address, setAddress] = useState(editCustomer?.address ?? '');

  if (modal.type !== 'add-customer') return null;

  const phoneInvalid = phone.trim().length > 0 && !isValidEgyptPhone(phone);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const cleanPhone = normalizeEgyptPhone(phone) || phone.trim();

    if (editCustomer) {
      updateCustomer({
        ...editCustomer,
        name: name.trim(),
        company: company.trim() || undefined,
        phone: cleanPhone,
        email: email.trim() || 'client@mail.com',
        type,
        creditLimit,
        balance,
        governorate,
        address: address.trim() || governorate,
      });
    } else {
      addCustomer({
        name: name.trim(),
        company: company.trim() || undefined,
        phone: cleanPhone,
        email: email.trim() || 'client@mail.com',
        type,
        creditLimit,
        balance,
        governorate,
        address: address.trim() || governorate,
      });
    }
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden my-auto">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-headline-sm text-on-surface font-bold">
            {editCustomer ? `تعديل بيانات العميل — ${editCustomer.name}` : 'إضافة عميل جديد إلى قاعدة البيانات'}
          </h3>
          <button type="button" onClick={closeModal} className="w-8 h-8 rounded-xl bg-surface-container text-outline flex items-center justify-center">
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">اسم العميل *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أ. محمود الشاذلي"
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">اسم الشركة / النشاط (اختياري)</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رقم الموبايل (11 رقم مصري) *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010xxxxxxxx"
                className={`w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono focus:outline-none ${
                  phoneInvalid ? 'ring-2 ring-amber-500/60' : ''
                }`}
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">تصنيف العميل</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              >
                <option value="VIP">عميل مميز (VIP)</option>
                <option value="نقدي">عميل نقدي</option>
                <option value="آجل">عميل آجل (تسهيلات ائتمانية)</option>
              </select>
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">المحافظة</label>
              <select
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              >
                {EGYPTIAN_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">العنوان بالتفصيل</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="الحي / الشارع"
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">الحد الائتماني (ج.م)</label>
              <input
                type="number"
                value={creditLimit}
                onChange={(e) => setCreditLimit(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">الرصيد المستحق حالياً (ج.م)</label>
              <input
                type="number"
                value={balance}
                onChange={(e) => setBalance(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">البريد الإلكتروني (اختياري)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="h-[42px] px-5 rounded-xl bg-surface-container font-label-md">
              إلغاء
            </button>
            <button type="submit" className="h-[42px] px-6 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md">
              {editCustomer ? 'حفظ التعديلات' : 'حفظ العميل'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AddSupplierModal: React.FC = () => {
  const { modal, closeModal, addSupplier, updateSupplier } = useERP();
  const editSupplier = modal.type === 'add-supplier' ? modal.editSupplier : null;

  const [name, setName] = useState(editSupplier?.name ?? '');
  const [contactPerson, setContactPerson] = useState(editSupplier?.contactPerson ?? '');
  const [phone, setPhone] = useState(editSupplier?.phone ?? '');
  const [secondaryPhone, setSecondaryPhone] = useState(editSupplier?.secondaryPhone ?? '');
  const [governorate, setGovernorate] = useState(editSupplier?.governorate ?? 'القاهرة');
  const [address, setAddress] = useState(editSupplier?.address ?? '');
  const [balance, setBalance] = useState(editSupplier?.balance ?? 0);
  const [notes, setNotes] = useState(editSupplier?.notes ?? '');

  if (modal.type !== 'add-supplier') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const cleanPhone = normalizeEgyptPhone(phone) || phone.trim();
    const cleanSecondary = secondaryPhone.trim()
      ? normalizeEgyptPhone(secondaryPhone) || secondaryPhone.trim()
      : undefined;

    if (editSupplier) {
      updateSupplier({
        ...editSupplier,
        name: name.trim(),
        contactPerson: contactPerson.trim() || undefined,
        phone: cleanPhone,
        secondaryPhone: cleanSecondary,
        governorate,
        address: address.trim() || governorate,
        balance,
        notes: notes.trim() || undefined,
      });
    } else {
      addSupplier({
        name: name.trim(),
        contactPerson: contactPerson.trim() || undefined,
        category: notes.trim() || 'توريدات تجارية عامة',
        phone: cleanPhone,
        secondaryPhone: cleanSecondary,
        email: 'supply@company.eg',
        paymentTerms: 'آجل 30 يوم',
        creditLimit: 100000,
        balance,
        status: 'نشط',
        governorate,
        address: address.trim() || governorate,
        notes: notes.trim() || undefined,
      });
    }
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden my-auto">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-headline-sm text-on-surface font-bold">
            {editSupplier ? `تعديل بيانات المورد — ${editSupplier.name}` : 'تسجيل مورد / مصنع / ورشة جديدة'}
          </h3>
          <button type="button" onClick={closeModal} className="w-8 h-8 rounded-xl bg-surface-container text-outline flex items-center justify-center">
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">اسم المورد / المصنع / الورشة *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: مصنع النيل للملابس الجاهزة"
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">اسم المسؤول أو المندوب</label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="مثال: أ. طارق عبد الحميد"
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رقم الهاتف / واتساب *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010xxxxxxxx"
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رقم هاتف إضافي (اختياري)</label>
              <input
                type="text"
                value={secondaryPhone}
                onChange={(e) => setSecondaryPhone(e.target.value)}
                placeholder="011xxxxxxxx"
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">المحافظة</label>
              <select
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              >
                {EGYPTIAN_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رصيد دائن افتتاحي (مستحقات له)</label>
              <input
                type="number"
                min={0}
                value={balance}
                onChange={(e) => setBalance(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">العنوان بالتفصيل</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="المنطقة الصناعية / العنوان التفصيلي"
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
            />
          </div>

          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">ملاحظات التعامل ونوع البضاعة</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: توريد جملة أسبوعي — أقطان وملابس كاجوال..."
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="h-[42px] px-5 rounded-xl bg-surface-container font-label-md">
              إلغاء
            </button>
            <button type="submit" className="h-[42px] px-6 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md">
              {editSupplier ? 'حفظ التعديلات' : 'حفظ المورد'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const SupplyOrderModal: React.FC = () => {
  const { modal, closeModal, suppliers, treasuryAccounts, recordSupplyPurchase } = useERP();
  const initialSup = modal.type === 'supply-order' && modal.supplier ? modal.supplier : suppliers[0];

  const [supplierId, setSupplierId] = useState(initialSup?.id ?? '');
  const [amount, setAmount] = useState(25000);
  const [paidNow, setPaidNow] = useState(10000);
  const [accountId, setAccountId] = useState(treasuryAccounts[0]?.id ?? 'acc-cash');
  const [notes, setNotes] = useState('فاتورة توريد بضاعة للمخزن الرئيسي');

  if (modal.type !== 'supply-order') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || amount <= 0) return;
    recordSupplyPurchase(supplierId, amount, Math.min(amount, paidNow), accountId, notes);
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-headline-sm text-on-surface font-bold">تسجيل فاتورة توريد ومشتريات من مورد</h3>
          <button type="button" onClick={closeModal} className="w-8 h-8 rounded-xl bg-surface-container text-outline flex items-center justify-center">
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">المورد / المصنع</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (الرصيد الحالي: {formatCurrency(s.balance)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">إجمالي فاتورة التوريد (ج.م)</label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">المدفوع مقدماً الآن (ج.م)</label>
              <input
                type="number"
                min={0}
                value={paidNow}
                onChange={(e) => setPaidNow(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">حساب الصرف</label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              >
                {treasuryAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.shortName} ({formatCurrency(a.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div className="p-3 rounded-xl bg-surface-container-low text-xs tabular-nums">
              <span className="text-outline block">الرصيد المتبقي المضاف لحساب المورد:</span>
              <span className="font-bold text-primary text-sm">{formatCurrency(Math.max(0, amount - paidNow))}</span>
            </div>
          </div>
          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">بيان التوريد</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="h-[42px] px-5 rounded-xl bg-surface-container font-label-md">
              إلغاء
            </button>
            <button type="submit" className="h-[42px] px-6 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md">
              اعتماد فاتورة التوريد
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const SupplierReturnModal: React.FC = () => {
  const { modal, closeModal, suppliers, products, treasuryAccounts, recordSupplierReturn } = useERP();
  const initialSup = modal.type === 'supplier-return' && modal.supplier ? modal.supplier : suppliers[0];
  const firstProd = products[0];

  const [supplierId, setSupplierId] = useState(initialSup?.id ?? '');
  const [productId, setProductId] = useState(firstProd?.id ?? '');
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(firstProd?.costPrice ?? 0);
  const [refundType, setRefundType] = useState<'cash' | 'credit_deduction'>('credit_deduction');
  const [accountId, setAccountId] = useState(treasuryAccounts[0]?.id ?? 'acc-cash');
  const [notes, setNotes] = useState('');

  if (modal.type !== 'supplier-return') return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const selectedSupplier = suppliers.find((s) => s.id === supplierId);
  const totalReturn = Math.max(0, qty * unitPrice);

  const handleProductChange = (nextId: string) => {
    setProductId(nextId);
    const prod = products.find((p) => p.id === nextId);
    if (prod) setUnitPrice(prod.costPrice);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !productId || qty <= 0 || unitPrice <= 0) return;
    recordSupplierReturn({
      supplierId,
      productId,
      qty,
      unitPrice,
      refundType,
      accountId,
      notes: notes.trim() || undefined,
    });
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden my-auto">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">assignment_return</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-on-surface font-bold">تسجيل مرتجع مشتريات لمورد</h3>
              <p className="font-body-sm text-outline">خصم الكمية من المخزون وتسوية الخزينة أو حساب المورد</p>
            </div>
          </div>
          <button type="button" onClick={closeModal} className="w-8 h-8 rounded-xl bg-surface-container text-outline flex items-center justify-center">
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">المورد / المصنع</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (رصيد دائن: {formatCurrency(s.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">الصنف المرتجع</label>
            <select
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — المتاح بالمخزن: {p.stock} {p.unit} (سعر التكلفة: {formatCurrency(p.costPrice)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">
                الكمية المرتجعة {selectedProduct ? `(متاح: ${selectedProduct.stock})` : ''}
              </label>
              <input
                type="number"
                min={1}
                max={selectedProduct ? Math.max(1, selectedProduct.stock) : undefined}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">سعر المرتجع للوحدة (ج.م)</label>
              <input
                type="number"
                min={1}
                step="any"
                value={unitPrice}
                onChange={(e) => setUnitPrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="font-label-sm text-on-surface font-semibold block">طريقة تسوية قيمة المرتجع</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRefundType('credit_deduction')}
                className={`p-3 rounded-xl text-right transition-all border ${
                  refundType === 'credit_deduction'
                    ? 'bg-primary-container/10 border-primary-container ring-1 ring-primary-container'
                    : 'bg-surface-container-low border-transparent hover:bg-surface-container'
                }`}
              >
                <span className="font-label-md font-bold text-on-surface block">خصم من رصيد المورد الدائن</span>
                <span className="text-xs text-outline">
                  يقلل المديونية الحالية ({formatCurrency(selectedSupplier?.balance ?? 0)})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRefundType('cash')}
                className={`p-3 rounded-xl text-right transition-all border ${
                  refundType === 'cash'
                    ? 'bg-emerald-500/10 border-emerald-600 ring-1 ring-emerald-600'
                    : 'bg-surface-container-low border-transparent hover:bg-surface-container'
                }`}
              >
                <span className="font-label-md font-bold text-on-surface block">استرداد نقدي بالخزينة</span>
                <span className="text-xs text-outline">يضيف قيمة المرتجع إلى حساب الخزينة المختار</span>
              </button>
            </div>
          </div>

          {refundType === 'cash' && (
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">حساب الإيداع بالخزينة</label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              >
                {treasuryAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.shortName} ({formatCurrency(a.balance)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">سبب المرتجع / ملاحظات</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: بضاعة غير مطابقة للمواصفات أو تالف مصنع..."
              className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-surface-container flex items-center justify-between tabular-nums">
            <span className="font-label-md text-outline">إجمالي قيمة المرتجع:</span>
            <span className="font-headline-sm font-extrabold text-primary">{formatCurrency(totalReturn)}</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="h-[42px] px-5 rounded-xl bg-surface-container font-label-md">
              إلغاء
            </button>
            <button
              type="submit"
              disabled={!supplierId || !productId || qty <= 0 || unitPrice <= 0}
              className="h-[42px] px-6 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md disabled:opacity-50"
            >
              اعتماد المرتجع
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

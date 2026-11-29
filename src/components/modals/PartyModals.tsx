import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { formatCurrency } from '../../utils/format';

export const AddCustomerModal: React.FC = () => {
  const { modal, closeModal, addCustomer } = useERP();
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState<'VIP' | 'نقدي' | 'آجل'>('نقدي');
  const [creditLimit, setCreditLimit] = useState(25000);
  const [balance, setBalance] = useState(0);
  const [address, setAddress] = useState('');

  if (modal.type !== 'add-customer') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    addCustomer({
      name: name.trim(),
      company: company.trim() || undefined,
      phone: phone.trim(),
      email: email.trim() || 'client@mail.com',
      type,
      creditLimit,
      balance,
      address: address.trim() || 'القاهرة',
    });
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-headline-sm text-on-surface font-bold">إضافة عميل جديد إلى قاعدة البيانات</h3>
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
              <label className="font-label-sm text-on-surface font-semibold block mb-1">اسم الشركة (اختياري)</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رقم الموبايل / واتساب *</label>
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
              <label className="font-label-sm text-on-surface font-semibold block mb-1">الحد الائتماني (ج.م)</label>
              <input
                type="number"
                value={creditLimit}
                onChange={(e) => setCreditLimit(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">الرصيد الافتتاحي المستحق</label>
              <input
                type="number"
                value={balance}
                onChange={(e) => setBalance(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">البريد الإلكتروني</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">العنوان</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="المنطقة / المحافظة"
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="h-[42px] px-5 rounded-xl bg-surface-container font-label-md">
              إلغاء
            </button>
            <button type="submit" className="h-[42px] px-6 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md">
              حفظ العميل
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AddSupplierModal: React.FC = () => {
  const { modal, closeModal, addSupplier } = useERP();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('مواد غذائية وتموينية');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('آجل 30 يوم');
  const [creditLimit, setCreditLimit] = useState(100000);
  const [balance, setBalance] = useState(0);

  if (modal.type !== 'add-supplier') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    addSupplier({
      name: name.trim(),
      category,
      phone: phone.trim(),
      email: email.trim() || 'supply@company.eg',
      paymentTerms,
      creditLimit,
      balance,
      status: 'نشط',
    });
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-headline-sm text-on-surface font-bold">تسجيل مورد / مصنع جديد</h3>
          <button type="button" onClick={closeModal} className="w-8 h-8 rounded-xl bg-surface-container text-outline flex items-center justify-center">
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">اسم المورد أو المصنع *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">نشاط التوريد</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رقم الهاتف *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">شروط السداد</label>
              <select
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface focus:outline-none"
              >
                <option>آجل 30 يوم</option>
                <option>نقدي / آجل 15 يوم</option>
                <option>تحويل بنكي آجل 45 يوم</option>
                <option>دفع عند الاستلام</option>
              </select>
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">سقف التسهيل الائتماني</label>
              <input
                type="number"
                value={creditLimit}
                onChange={(e) => setCreditLimit(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رصيد دائن افتتاحي</label>
              <input
                type="number"
                value={balance}
                onChange={(e) => setBalance(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">البريد الإلكتروني</label>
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
              حفظ المورد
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

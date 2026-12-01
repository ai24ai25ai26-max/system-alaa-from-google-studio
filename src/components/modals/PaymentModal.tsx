import React, { useMemo, useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { buildWhatsAppHref } from '../../utils/egypt';
import { formatCurrency, getOrderRemainingDebt, getTodayIsoDate } from '../../utils/format';
import { AIPrefillBanner } from '../common/AIPrefillBanner';

const PAYMENT_CHANNELS = [
  { id: 'acc-cash', label: 'كاش', icon: 'payments' },
  { id: 'acc-instapay', label: 'إنستاباي', icon: 'bolt' },
  { id: 'acc-wallet', label: 'فودافون كاش', icon: 'smartphone' },
  { id: 'acc-bank', label: 'تحويل بنكي', icon: 'account_balance' },
];

export const PaymentModal: React.FC = () => {
  const { modal, closeModal, customers, suppliers, orders, recordPayment } = useERP();
  const prefill = modal.type === 'payment' ? modal.prefill : undefined;

  const initialMode: 'receipt' | 'disbursement' =
    prefill?.mode === 'disbursement'
      ? 'disbursement'
      : prefill?.mode === 'receipt'
      ? 'receipt'
      : modal.type === 'payment'
      ? modal.mode
      : 'receipt';

  const initialList = initialMode === 'receipt' ? customers : suppliers;
  const matchedPartyByName = prefill?.partyName
    ? initialList.find(
        (p) =>
          p.name.toLowerCase().includes(prefill.partyName!.trim().toLowerCase()) ||
          prefill.partyName!.trim().toLowerCase().includes(p.name.toLowerCase())
      )
    : undefined;
  const initialPartyId =
    (prefill?.partyId && initialList.some((p) => p.id === prefill.partyId) ? prefill.partyId : '') ||
    matchedPartyByName?.id ||
    (modal.type === 'payment' && modal.partyId ? modal.partyId : '');

  const [mode, setMode] = useState<'receipt' | 'disbursement'>(initialMode);
  const [partyId, setPartyId] = useState<string>(initialPartyId || initialList[0]?.id || '');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(prefill?.orderId ?? '');
  const [amount, setAmount] = useState<number>(
    prefill?.amount !== undefined && prefill.amount > 0 ? prefill.amount : 5000
  );
  const [accountId, setAccountId] = useState<string>(
    prefill?.accountId && PAYMENT_CHANNELS.some((c) => c.id === prefill.accountId) ? prefill.accountId : 'acc-cash'
  );
  const [date, setDate] = useState<string>(prefill?.date || getTodayIsoDate());
  const [reference, setReference] = useState<string>(prefill?.reference ?? '');
  const [notes, setNotes] = useState<string>(prefill?.notes ?? '');
  const [attachmentName, setAttachmentName] = useState<string>('');

  const activeList = mode === 'receipt' ? customers : suppliers;
  const selectedParty = useMemo(
    () => activeList.find((p) => p.id === partyId) ?? activeList[0],
    [activeList, partyId]
  );

  const openCustomerOrders = useMemo(() => {
    if (mode !== 'receipt' || !selectedParty) return [];
    return orders
      .filter((ord) => ord.customerId === selectedParty.id && getOrderRemainingDebt(ord) > 0)
      .map((ord) => ({
        ord,
        remaining: getOrderRemainingDebt(ord),
      }));
  }, [mode, orders, selectedParty]);

  if (modal.type !== 'payment') return null;

  const dueBalance = selectedParty?.balance ?? 0;
  const remainingBalance = Math.max(0, dueBalance - (Number(amount) || 0));

  const waHref = selectedParty?.phone
    ? buildWhatsAppHref(
        selectedParty.phone,
        mode === 'receipt'
          ? `أهلاً ${selectedParty.name}، تم تسجيل دفعة بقيمة ${formatCurrency(amount)}. المتبقي الحالي: ${formatCurrency(remainingBalance)}.`
          : `أهلاً ${selectedParty.name}، تم سداد دفعة بقيمة ${formatCurrency(amount)}. الرصيد المتبقي: ${formatCurrency(remainingBalance)}.`
      )
    : null;

  const handleOrderSelect = (ordId: string) => {
    setSelectedOrderId(ordId);
    if (!ordId) return;
    const match = openCustomerOrders.find((item) => item.ord.id === ordId);
    if (match) {
      setAmount(match.remaining);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty || amount <= 0) return;
    recordPayment({
      mode,
      partyId: selectedParty.id,
      orderId: mode === 'receipt' && selectedOrderId ? selectedOrderId : undefined,
      amount,
      accountId,
      date,
      reference,
      notes,
    });
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-3xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-container to-secondary-container text-on-primary flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-2xl">payments</span>
            </div>
            <div>
              <h2 className="font-headline-md text-on-surface font-bold">
                {mode === 'receipt' ? 'استلام فلوس من عميل' : 'دفع فلوس لمورد'}
              </h2>
              <p className="font-body-sm text-outline">تسجيل الدفعة في الخزينة وتحديث الحساب والفواتير فوراً</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-1 rounded-xl bg-surface-container flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setMode('receipt');
                  setPartyId(customers[0]?.id ?? '');
                  setSelectedOrderId('');
                }}
                className={`px-3 py-1.5 rounded-lg font-label-md transition-all ${
                  mode === 'receipt'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                استلام فلوس (عميل)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('disbursement');
                  setPartyId(suppliers[0]?.id ?? '');
                  setSelectedOrderId('');
                }}
                className={`px-3 py-1.5 rounded-lg font-label-md transition-all ${
                  mode === 'disbursement'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                دفع فلوس (مورد)
              </button>
            </div>
            <button
              type="button"
              onClick={closeModal}
              className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-outline"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <AIPrefillBanner visible={Boolean(prefill)} />
          {/* Party Selection & Live Balance */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            <div className="md:col-span-7 flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold">
                {mode === 'receipt' ? 'اختيار العميل' : 'اختيار المورد'}
              </label>
              <select
                value={selectedParty?.id ?? ''}
                onChange={(e) => {
                  setPartyId(e.target.value);
                  setSelectedOrderId('');
                }}
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
              >
                {activeList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — الرصيد: {formatCurrency(p.balance)}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5 p-3.5 rounded-xl bg-surface-container-low/80 flex items-center justify-between tabular-nums">
              <div>
                <span className="font-label-sm text-outline block">الرصيد الحالي</span>
                <span className="font-headline-sm font-extrabold text-primary">{formatCurrency(dueBalance)}</span>
              </div>
              <div className="text-left">
                <span className="font-label-sm text-outline block">المتبقي بعد الدفعة</span>
                <span className="font-headline-sm font-extrabold text-emerald-600">
                  {formatCurrency(remainingBalance)}
                </span>
              </div>
            </div>
          </div>

          {/* Link Payment to Specific Open Invoice (Customer Receipt Mode) */}
          {mode === 'receipt' && (
            <div className="p-3.5 rounded-xl bg-tertiary-fixed/20 border border-tertiary/20 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="font-label-md text-on-surface font-semibold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-lg text-tertiary">receipt_long</span>
                  <span>ربط الدفعة بفاتورة مفتوحة للعميل (اختياري)</span>
                </label>
                <span className="text-xs text-outline">
                  {openCustomerOrders.length > 0
                    ? `${openCustomerOrders.length} فاتورة عليها متبقي`
                    : 'لا توجد فواتير مفتوحة لهذا العميل'}
                </span>
              </div>
              <select
                value={selectedOrderId}
                onChange={(e) => handleOrderSelect(e.target.value)}
                disabled={openCustomerOrders.length === 0}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none focus:ring-2 focus:ring-tertiary/40 disabled:opacity-60"
              >
                <option value="">— دفعة عامة على حساب العميل (بدون ربط بفاتورة محددة) —</option>
                {openCustomerOrders.map(({ ord, remaining }) => (
                  <option key={ord.id} value={ord.id}>
                    {ord.orderNumber} ({ord.date}) — الإجمالي: {formatCurrency(ord.total)} • المتبقي: {formatCurrency(remaining)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Amount + Quick Half/Full Buttons */}
          <div className="p-4 rounded-xl bg-surface-container-low/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-label-lg text-on-surface font-bold">المبلغ المدفوع (ج.م)</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAmount(Math.round(dueBalance / 2))}
                  className="px-3 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm font-bold"
                >
                  دفع النصف ({formatCurrency(Math.round(dueBalance / 2))})
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(dueBalance)}
                  className="px-3 py-1 rounded-lg bg-primary-container/15 hover:bg-primary-container hover:text-on-primary text-primary font-label-sm font-bold transition-colors"
                >
                  دفع كامل المبلغ ({formatCurrency(dueBalance)})
                </button>
              </div>
            </div>
            <input
              type="number"
              min={1}
              step="any"
              required
              value={amount}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-14 px-4 rounded-xl bg-surface-container-lowest text-on-surface font-headline-lg font-extrabold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container shadow-inner"
            />
          </div>

          {/* 4 Payment Channels (Method Tags Only, No Split Balances) */}
          <div className="space-y-2">
            <label className="font-label-md text-on-surface font-semibold block">طريقة الدفع</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PAYMENT_CHANNELS.map((ch) => {
                const selected = accountId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setAccountId(ch.id)}
                    className={`p-3 rounded-xl text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      selected
                        ? 'bg-primary-container/10 ring-2 ring-primary-container shadow-sm'
                        : 'bg-surface-container-low hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xl text-primary">{ch.icon}</span>
                    <span className="font-label-md text-on-surface font-bold truncate max-w-full">
                      {ch.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date, Reference, Attachment (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold">تاريخ العملية</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold">رقم المرجع / الإيصال (اختياري)</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="مثال: REF-99021"
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold">إرفاق صورة الإيصال (اختياري)</label>
              <div className="flex items-center gap-1.5">
                <label className="flex-1 h-[42px] px-3 rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center gap-2 cursor-pointer text-outline truncate">
                  <span className="material-symbols-outlined text-lg text-primary">attach_file</span>
                  <span className="font-body-sm truncate">{attachmentName || 'اختيار ملف (اختياري)'}</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => setAttachmentName(e.target.files?.[0]?.name ?? '')}
                  />
                </label>
                {attachmentName && (
                  <button
                    type="button"
                    onClick={() => setAttachmentName('')}
                    className="h-[42px] px-2.5 rounded-xl bg-error-container/50 text-error text-xs font-bold"
                    title="إزالة المرفق"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-on-surface font-semibold">ملاحظات (اختياري)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: دفعة من الحساب..."
              className="h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
            />
          </div>

          {waHref && (
            <div className="p-3 rounded-xl bg-emerald-500/10 flex flex-wrap items-center justify-between gap-2">
              <span className="font-body-sm text-emerald-800 dark:text-emerald-300">
                تقدر تفتح واتساب مباشرة لمراسلة <strong>{selectedParty?.name}</strong> وتعديل أو مسح الرسالة قبل الإرسال.
              </span>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-label-sm font-bold inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">chat</span>
                <span>فتح واتساب</span>
              </a>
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
              className="h-[42px] px-6 rounded-xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-label-lg font-bold shadow-lg hover:brightness-105"
            >
              حفظ الدفعة الآن
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


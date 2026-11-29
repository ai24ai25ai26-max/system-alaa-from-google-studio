import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { formatCurrency } from '../../utils/format';

export const TransferModal: React.FC = () => {
  const { modal, closeModal, treasuryAccounts, transferFunds } = useERP();

  const [fromAccountId, setFromAccountId] = useState<string>(
    (modal.type === 'transfer' && modal.fromId) || treasuryAccounts[0]?.id || 'acc-cash'
  );
  const [toAccountId, setToAccountId] = useState<string>(
    (modal.type === 'transfer' && modal.toId) || treasuryAccounts[3]?.id || 'acc-instapay'
  );
  const [amount, setAmount] = useState<number>(25000);
  const [fees, setFees] = useState<number>(15);
  const [feeBearer, setFeeBearer] = useState<'source' | 'destination' | 'company_expense'>('source');
  const [reference, setReference] = useState<string>('REF-BNK-99214');
  const [notes, setNotes] = useState<string>(
    'تغذية رصيد محفظة الدفع الفوري لمقابلة مشتريات بضاعة عاجلة وطلبيات التوريد المسائية.'
  );
  const [notifyManagers, setNotifyManagers] = useState<boolean>(true);

  if (modal.type !== 'transfer') return null;

  const sourceAcc = treasuryAccounts.find((a) => a.id === fromAccountId) ?? treasuryAccounts[0];
  const destAcc = treasuryAccounts.find((a) => a.id === toAccountId) ?? treasuryAccounts[1];

  const projectedSource = Math.max(
    0,
    (sourceAcc?.balance ?? 0) - amount - (feeBearer === 'source' ? fees : 0)
  );
  const projectedDest =
    (destAcc?.balance ?? 0) + amount - (feeBearer === 'destination' ? fees : 0);
  const totalDeducted = amount + (feeBearer === 'source' ? fees : 0);

  const handleSwap = () => {
    setFromAccountId(toAccountId);
    setToAccountId(fromAccountId);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || fromAccountId === toAccountId) return;
    transferFunds({
      fromAccountId,
      toAccountId,
      amount,
      fees,
      feeBearer,
      reference,
      notes,
    });
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-4xl my-auto bg-surface-container-lowest/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-outline-variant/30 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="h-1.5 w-full bg-gradient-to-r from-primary-container via-secondary-container to-tertiary" />

        {/* Header */}
        <div className="px-6 pt-5 pb-4 bg-surface-container-low/60 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-2xl">sync_alt</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-headline-md text-on-surface font-bold">
                  تحويل ومناقلة مالية بين الخزائن والحسابات
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-label-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  قيد التحويل اللحظي
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-outline">
                <span>إذن قيد محاسبي مركزي:</span>
                <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface font-mono font-bold">
                  #TRF-2025-0045
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-outline"
            aria-label="إغلاق"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Source & Destination Cards */}
          <div className="bg-surface-container-low/60 rounded-xl p-4">
            <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center">
              <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-label-md text-on-surface font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                    الطرف المحوّل منه (خصم)
                  </span>
                  <span className="font-label-sm text-outline">المصدر الأساسي</span>
                </div>
                <select
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                  className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
                >
                  {treasuryAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <div className="p-2.5 rounded-lg bg-surface-container-low/70 space-y-1 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-outline">الرصيد الفعلي المتاح:</span>
                    <span className="font-bold text-on-surface">{formatCurrency(sourceAcc?.balance ?? 0, true)}</span>
                  </div>
                  <div className="flex justify-between text-primary font-bold">
                    <span>الرصيد بعد خصم المبلغ:</span>
                    <span>{formatCurrency(projectedSource, true)}</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={handleSwap}
                  title="عكس طرفي التحويل"
                  className="w-11 h-11 rounded-full bg-surface-container-lowest text-primary-container shadow-md hover:scale-110 transition-transform flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-2xl">swap_horiz</span>
                </button>
              </div>

              <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-label-md text-on-surface font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    الطرف المحوّل إليه (إيداع)
                  </span>
                  <span className="font-label-sm text-tertiary">الوجهة المستفيدة</span>
                </div>
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
                >
                  {treasuryAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <div className="p-2.5 rounded-lg bg-surface-container-low/70 space-y-1 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-outline">الرصيد الدفتري الحالي:</span>
                    <span className="font-bold text-on-surface">{formatCurrency(destAcc?.balance ?? 0, true)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>الرصيد المتوقع بعد الاستلام:</span>
                    <span>▲ {formatCurrency(projectedDest, true)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {fromAccountId === toAccountId && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container font-label-md text-center">
              يرجى اختيار حساب وجهة مختلف عن حساب المصدر لإتمام المناقلة.
            </div>
          )}

          {/* Amount & Fees */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 bg-surface-container-low/70 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-label-lg text-on-surface font-bold">المبلغ المراد تحويله</label>
                <span className="font-label-sm text-outline">العملة: الجنيه المصري (EGP)</span>
              </div>
              <input
                type="number"
                min={1}
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-14 px-4 rounded-xl bg-surface-container-lowest text-on-surface font-headline-lg font-bold tabular-nums shadow-inner focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-label-sm text-outline ml-1">تعبئة سريعة:</span>
                {[5000, 10000, 25000, 50000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmount(v)}
                    className={`px-2.5 py-1 rounded-lg font-label-md tabular-nums transition-all ${
                      amount === v
                        ? 'bg-primary-container text-on-primary shadow-sm'
                        : 'bg-surface-container text-on-surface hover:bg-primary-container/20'
                    }`}
                  >
                    {v.toLocaleString('en-US')}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAmount(sourceAcc?.balance ?? 0)}
                  className="px-2.5 py-1 rounded-lg bg-surface-container-high text-primary font-label-md hover:bg-primary-container hover:text-on-primary transition-all tabular-nums"
                >
                  كامل السيولة ({(sourceAcc?.balance ?? 0).toLocaleString('en-US')})
                </button>
              </div>
            </div>

            <div className="md:col-span-5 bg-surface-container-low/70 rounded-xl p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-label-lg text-on-surface font-bold">رسوم التحويل والعمولة</span>
                  <span className="font-label-sm px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-semibold">
                    تحويل رقمي
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-label-sm text-outline mb-1">قيمة الرسوم</label>
                    <input
                      type="number"
                      min={0}
                      value={fees}
                      onChange={(e) => setFees(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-bold tabular-nums focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-label-sm text-outline mb-1">المتحمل للرسوم</label>
                    <select
                      value={feeBearer}
                      onChange={(e) => setFeeBearer(e.target.value as typeof feeBearer)}
                      className="w-full h-[42px] px-2 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                    >
                      <option value="source">الجهة المحولة</option>
                      <option value="destination">المستلم</option>
                      <option value="company_expense">مصروف بنكي</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container tabular-nums">
                <span className="font-label-md text-on-surface-variant">صافي الإجمالي المقتطع:</span>
                <span className="font-label-lg text-primary font-bold">{formatCurrency(totalDeducted, true)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-label-md text-on-surface-variant font-bold mb-1">
                رقم الإيصال / المرجع البنكي
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-label-md text-on-surface-variant font-bold mb-1">
                بيان التحويل والملاحظات
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low/80 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={notifyManagers}
                onChange={(e) => setNotifyManagers(e.target.checked)}
                className="w-4 h-4 accent-primary-container"
              />
              <span className="font-label-md text-on-surface font-bold">
                إرسال إشعار فوري للمدير المالي وتوثيق القيد في دفتر الأستاذ
              </span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-label-sm">
              <span className="material-symbols-outlined text-sm">verified</span>
              ترحيل مباشر
            </span>
          </label>

          <div className="pt-3 border-t border-outline-variant/20 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={closeModal}
              className="w-full sm:w-auto h-[42px] px-5 rounded-xl bg-surface-container text-on-surface font-label-md"
            >
              إلغاء الأمر
            </button>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 sm:flex-initial h-[42px] px-4 rounded-xl bg-surface-container-high text-on-surface font-label-md flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-lg text-tertiary">print</span>
                <span>طباعة إذن التحويل</span>
              </button>
              <button
                type="submit"
                disabled={fromAccountId === toAccountId || amount <= 0}
                className="flex-1 sm:flex-initial h-[42px] px-6 rounded-xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-label-lg font-bold shadow-lg hover:brightness-105 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-xl">account_balance_wallet</span>
                <span>تأكيد التحويل وترحيل الأرصدة</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

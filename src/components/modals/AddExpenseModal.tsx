import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { ExpenseCategory } from '../../types/erp';
import { formatCurrency, getTodayIsoDate } from '../../utils/format';

export const AddExpenseModal: React.FC = () => {
  const { modal, closeModal, treasuryAccounts, addExpense } = useERP();

  const [title, setTitle] = useState('صيانة أجهزة التكييف والتهوية بالمخزن الرئيسي');
  const [category, setCategory] = useState<ExpenseCategory>('petty_cash');
  const [amount, setAmount] = useState<number>(4850);
  const [date, setDate] = useState<string>(getTodayIsoDate());
  const [paymentSourceId, setPaymentSourceId] = useState<string>(treasuryAccounts[0]?.id ?? 'acc-cash');
  const [beneficiary, setBeneficiary] = useState('مؤسسة النور لحلول التبريد وتكييف الهواء');
  const [beneficiaryPhone, setBeneficiaryPhone] = useState('01155443322');
  const [attachmentName, setAttachmentName] = useState('invoice_ref_8992.pdf');
  const [isRecurring, setIsRecurring] = useState(true);
  const [recurringDay, setRecurringDay] = useState('1');
  const [startDate, setStartDate] = useState<string>(getTodayIsoDate());
  const [notes, setNotes] = useState(
    'تم الانتهاء من فحص واستبدال فلاتر وشحن غاز الفريون لـ 6 وحدات تبريد بقسم التخزين المركزي.'
  );

  if (modal.type !== 'expense') return null;

  const submitForm = (shouldPrint = false) => {
    if (!title.trim() || amount <= 0 || !beneficiary.trim()) return;
    const acc = treasuryAccounts.find((a) => a.id === paymentSourceId);
    addExpense({
      title: title.trim(),
      category,
      amount,
      date,
      paymentSourceId,
      paymentSourceLabel: acc?.shortName ?? 'كاش / الدرج النقدي',
      beneficiary: beneficiary.trim(),
      beneficiaryPhone,
      isRecurring,
      recurringDay,
      startDate,
      attachmentName,
      notes,
    });
    if (shouldPrint) {
      setTimeout(() => window.print(), 200);
    }
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div
        className="fixed inset-0 bg-[#131b2e]/45 backdrop-blur-[16px]"
        onClick={closeModal}
      />
      <div className="relative w-full max-w-4xl bg-surface-container-lowest/95 backdrop-blur-2xl rounded-2xl shadow-[0_25px_60px_-15px_rgba(19,27,46,0.28)] border border-outline-variant/30 overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 bg-gradient-to-r from-surface-container-lowest via-surface-container-low/70 to-surface-container-lowest flex items-start justify-between border-b border-outline-variant/20">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-container to-secondary-container text-on-primary flex items-center justify-center shadow-[0_8px_16px_rgba(255,107,87,0.3)] shrink-0">
              <span className="material-symbols-outlined text-2xl">account_balance_wallet</span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-headline-md text-on-surface font-bold">تسجيل سند صرف ومصروف جديد</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container/15 text-primary font-mono font-bold text-xs">
                  #EXP-2025-0142
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-label-sm font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>قيد جديد</span>
                </span>
              </div>
              <p className="font-body-md text-on-surface-variant">
                إدراج مصروف تشغيلي أو إداري جديد في الخزينة واحتسابه فورياً ضمن تقارير الأرباح والخسائر والسيولة.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitForm(false);
          }}
          className="p-6 overflow-y-auto space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold flex items-center justify-between">
                <span>
                  بند ومسمى المصروف بالتفصيل <span className="text-error">*</span>
                </span>
                <span className="font-body-sm text-outline font-normal">مثال: صيانة التكييف المركزي</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-[42px] px-3.5 pr-10 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
                />
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-lg pointer-events-none">
                  build_circle
                </span>
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold">
                القسم والتصنيف المالي <span className="text-error">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40 cursor-pointer"
              >
                <option value="facilities">مرافق وفواتير (كهرباء، مياه، إنترنت)</option>
                <option value="rent">إيجارات ومخازن</option>
                <option value="salaries">رواتب وأجور وعمالة</option>
                <option value="shipping">شحن ونقل وتوصيل</option>
                <option value="marketing">تسويق وإعلانات</option>
                <option value="petty_cash">مصاريف نثرية وتجهيزات وصيانة</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold flex items-center justify-between">
                <span>
                  القيمة والمبلغ المستحق <span className="text-error">*</span>
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-primary-container/10 text-primary font-bold">
                  {isRecurring ? `القيمة الشهرية الأساسية: ${formatCurrency(amount)}` : 'القيمة الصافية'}
                </span>
              </label>
              <div className="relative flex items-center">
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-[42px] px-3.5 pl-24 rounded-xl bg-surface-container-low text-on-surface font-headline-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container/40"
                />
                <span className="absolute left-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface-variant font-label-md font-bold">
                  ج.م (EGP)
                </span>
              </div>
            </div>

            <div className="md:col-span-6 flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold">
                تاريخ الصرف والاستحقاق <span className="text-error">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
              />
            </div>
          </div>

          {/* Payment Source Cards */}
          <div className="flex flex-col gap-2">
            <label className="font-label-md text-on-surface font-semibold">
              طريقة السداد ومنفذ خروج الأموال <span className="text-error">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {treasuryAccounts.map((acc) => {
                const selected = paymentSourceId === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setPaymentSourceId(acc.id)}
                    className={`p-3 rounded-xl flex flex-col items-center justify-center text-center transition-all ${
                      selected
                        ? 'bg-primary-container/10 ring-2 ring-primary-container shadow-sm'
                        : 'bg-surface-container-low hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xl mb-1 text-primary-container">
                      {acc.icon}
                    </span>
                    <span className="font-label-md text-on-surface font-bold">{acc.shortName}</span>
                    <span className="font-label-sm text-outline mt-0.5 tabular-nums">
                      رصيد: {formatCurrency(acc.balance)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Beneficiary & File Dropzone */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 space-y-2">
              <label className="font-label-md text-on-surface font-semibold block">
                الشخص / الجهة المستفيدة <span className="text-error">*</span>
              </label>
              <input
                type="text"
                required
                value={beneficiary}
                onChange={(e) => setBeneficiary(e.target.value)}
                className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              />
              <input
                type="text"
                value={beneficiaryPhone}
                onChange={(e) => setBeneficiaryPhone(e.target.value)}
                placeholder="رقم هاتف المستفيد (اختياري)"
                className="w-full h-[38px] px-3.5 rounded-xl bg-surface-container-low/70 text-on-surface font-body-sm focus:outline-none"
              />
            </div>

            <div className="md:col-span-7 flex flex-col gap-1.5">
              <label className="font-label-md text-on-surface font-semibold flex items-center justify-between">
                <span>إرفاق إيصال التحويل / صورة الفاتورة</span>
                <span className="text-outline text-xs">PDF, PNG, JPG (حتى 5MB)</span>
              </label>
              <label className="w-full h-[88px] rounded-xl bg-surface-container-low/70 hover:bg-surface-container transition-all flex items-center justify-center p-3 cursor-pointer gap-3 border border-dashed border-outline-variant">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachmentName(f.name);
                  }}
                />
                <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center shadow-sm text-primary-container">
                  <span className="material-symbols-outlined text-xl">cloud_upload</span>
                </div>
                <div>
                  <span className="font-label-md text-on-surface block font-bold">
                    انقر لاختيار ملف أو اسحبه إلى هنا
                  </span>
                  <span className="font-body-sm text-outline block">
                    {attachmentName ? `تم إرفاق: ${attachmentName}` : 'لم يتم إرفاق ملف بعد'}
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Recurring Expense Toggle */}
          <div className="p-4 rounded-xl bg-surface-container-low/80 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-surface-container-lowest text-primary-container flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-xl">sync</span>
                </div>
                <div>
                  <span className="font-label-lg text-on-surface font-bold block">
                    تثبيت كمصروف دوري ثابت (خصم متكرر شهرياً)
                  </span>
                  <span className="font-body-sm text-outline block">
                    سيقوم النظام بتذكير الخزينة وتجهيز القيد آلياً في كل دورة محاسبية.
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isRecurring}
                onClick={() => setIsRecurring(!isRecurring)}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  isRecurring ? 'bg-primary-container' : 'bg-surface-container-high'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    isRecurring ? '-translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {isRecurring && (
              <div className="pt-3 border-t border-outline-variant/20 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-outline font-semibold">يوم الخصم الشهري</label>
                  <select
                    value={recurringDay}
                    onChange={(e) => setRecurringDay(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm shadow-sm"
                  >
                    <option value="1">يوم 1 من كل شهر</option>
                    <option value="5">يوم 5 من كل شهر</option>
                    <option value="10">يوم 10 من كل شهر</option>
                    <option value="15">يوم 15 من كل شهر</option>
                    <option value="20">يوم 20 من كل شهر</option>
                    <option value="25">يوم 25 من كل شهر</option>
                    <option value="last">نهاية كل شهر (يوم 28)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-outline font-semibold">تاريخ سريان القاعدة</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-surface-container-lowest text-on-surface font-mono text-xs shadow-sm"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <div className="h-9 px-3 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-label-sm font-bold flex items-center justify-between">
                    <span>القاعدة الشهرية:</span>
                    <span className="tabular-nums">{formatCurrency(amount)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-on-surface font-semibold">البيان والملاحظات الإضافية</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-outline-variant/20 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 no-print">
            <button
              type="button"
              onClick={closeModal}
              className="w-full sm:w-auto h-[42px] px-5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md"
            >
              إلغاء الأمر
            </button>
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => submitForm(true)}
                className="flex-1 sm:flex-initial h-[42px] px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-lg text-outline">print</span>
                <span>حفظ وطباعة إذن صرف (PDF)</span>
              </button>
              <button
                type="submit"
                className="flex-1 sm:flex-initial h-[42px] px-6 rounded-xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-label-lg font-bold shadow-[0_8px_18px_rgba(255,107,87,0.35)] hover:brightness-105 flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-xl">check_circle</span>
                <span>حفظ وتسجيل المصروف</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

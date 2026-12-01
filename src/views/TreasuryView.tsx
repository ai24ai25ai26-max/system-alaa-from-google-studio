import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { calculateFinancialMetrics } from '../utils/accounting';
import { formatCurrency } from '../utils/format';

function getPaymentMethodBadge(accountId: string, accountName: string): string {
  switch (accountId) {
    case 'acc-cash':
      return 'كاش';
    case 'acc-instapay':
      return 'إنستاباي';
    case 'acc-wallet':
      return 'فودافون كاش';
    case 'acc-bank':
      return 'تحويل بنكي';
    default:
      return accountName || 'كاش';
  }
}

export const TreasuryView: React.FC = () => {
  const {
    treasuryAccounts,
    transactions,
    orders,
    products,
    expenses,
    recurringRules,
    openModal,
    adjustTreasuryBalance,
  } = useERP();

  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out'>('all');
  const [search, setSearch] = useState('');

  const totalLiquidity = treasuryAccounts.reduce((s, a) => s + a.balance, 0);

  // Admin inline balance editor
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [editBalanceValue, setEditBalanceValue] = useState<number>(totalLiquidity);
  const [editReason, setEditReason] = useState('');

  const metrics = useMemo(
    () => calculateFinancialMetrics(orders, products, expenses, recurringRules),
    [orders, products, expenses, recurringRules]
  );

  const cashTodayIn = transactions
    .filter((t) => t.type === 'in')
    .reduce((s, t) => s + t.amount, 0);
  const cashTodayOut = transactions
    .filter((t) => t.type === 'out')
    .reduce((s, t) => s + t.amount, 0);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (tx.type === 'transfer') return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (
        q &&
        !tx.description.toLowerCase().includes(q) &&
        !tx.partyName.toLowerCase().includes(q) &&
        !tx.voucherNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [transactions, typeFilter, search]);

  const handleSaveBalance = (e: React.FormEvent) => {
    e.preventDefault();
    adjustTreasuryBalance(Math.max(0, Number(editBalanceValue) || 0), editReason);
    setIsEditingBalance(false);
    setEditReason('');
  };

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">الخزينة والفلوس الداخلة والخارجة</h1>
          <p className="font-body-md text-on-surface-variant">
            متابعة رصيد الخزينة الموحد وكل عمليات التحصيل والدفع والمصاريف في مكان واحد
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openModal({ type: 'payment', mode: 'receipt' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">payments</span>
            <span>استلام / دفع فلوس</span>
          </button>
        </div>
      </div>

      {/* Unified Treasury Hero Card + Admin Balance Editor */}
      <div className="p-6 rounded-2xl bg-gradient-to-bl from-primary-container to-secondary-container text-on-primary shadow-lg tabular-nums">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label-md text-white/85 block">رصيد الخزينة الإجمالي الموحد</span>
            <span className="font-headline-lg text-3xl sm:text-4xl font-extrabold mt-1 block">
              {formatCurrency(totalLiquidity)}
            </span>
            <span className="text-xs text-white/85 mt-1.5 block">
              صافي التدفق المسجل: {cashTodayIn - cashTodayOut >= 0 ? '+' : ''}
              {formatCurrency(cashTodayIn - cashTodayOut)} • يتم التحديث تلقائياً مع كل فاتورة أو مصروف أو دفعة
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditBalanceValue(totalLiquidity);
              setIsEditingBalance((prev) => !prev);
            }}
            className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white font-label-sm font-bold backdrop-blur-md border border-white/25 flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-lg">edit</span>
            <span>تعديل الرصيد (للأدمين)</span>
          </button>
        </div>

        {isEditingBalance && (
          <form
            onSubmit={handleSaveBalance}
            className="mt-4 pt-4 border-t border-white/20 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label className="text-xs text-white/90 block mb-1 font-semibold">رصيد الخزينة الفعلي الجديد (ج.م)</label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={editBalanceValue}
                onChange={(e) => setEditBalanceValue(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-10 px-3 rounded-xl bg-white text-on-surface font-mono font-bold focus:outline-none"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="text-xs text-white/90 block mb-1 font-semibold">سبب التعديل (اختياري)</label>
              <input
                type="text"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="مثال: جرد الدرج أو تسوية رصيد البداية"
                className="w-full h-10 px-3 rounded-xl bg-white/95 text-on-surface text-sm focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-label-sm font-bold shadow-sm"
              >
                حفظ الرصيد
              </button>
              <button
                type="button"
                onClick={() => setIsEditingBalance(false)}
                className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-label-sm font-bold"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 3 Cash Flow & Deposit Isolation Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-emerald-800 dark:text-emerald-300 block">إجمالي الفلوس الداخلة (+)</span>
            <span className="font-headline-md font-extrabold text-emerald-700 dark:text-emerald-300">
              +{formatCurrency(cashTodayIn)}
            </span>
          </div>
          <span className="material-symbols-outlined text-3xl text-emerald-600">arrow_downward</span>
        </div>

        <div className="p-4 rounded-2xl bg-error-container/40 border border-error/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-error block">إجمالي الفلوس الخارجة (-)</span>
            <span className="font-headline-md font-extrabold text-error">-{formatCurrency(cashTodayOut)}</span>
          </div>
          <span className="material-symbols-outlined text-3xl text-error">arrow_upward</span>
        </div>

        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-amber-800 dark:text-amber-300 font-bold block">
              عربونات طلبات قيد الشحن
            </span>
            <span className="font-headline-md font-extrabold text-amber-800 dark:text-amber-300">
              {formatCurrency(metrics.pendingShippingDeposits)}
            </span>
            <span className="text-[11px] text-amber-700 dark:text-amber-200 block">
              محصلة بالخزينة ومعزولة عن المبيعات المؤكدة
            </span>
          </div>
          <span className="material-symbols-outlined text-3xl text-amber-600">local_shipping</span>
        </div>
      </div>

      {/* Full-Width Unified Treasury Ledger Table */}
      <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline-sm text-on-surface font-bold">سجل حركات الخزينة</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px]">
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-base">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث برقم العملية أو الاسم..."
                className="h-9 pr-8 pl-3 rounded-xl bg-surface-container-low text-on-surface text-xs focus:outline-none"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
              className="h-9 px-3 rounded-xl bg-surface-container-low text-on-surface font-label-sm"
            >
              <option value="all">كل الحركات</option>
              <option value="in">فلوس داخلة (+)</option>
              <option value="out">فلوس خارجة (-)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-surface-container-low text-outline font-label-sm">
              <tr>
                <th className="p-3.5">رقم العملية</th>
                <th className="p-3.5">التفاصيل والطرف</th>
                <th className="p-3.5">طريقة الدفع</th>
                <th className="p-3.5">المبلغ</th>
                <th className="p-3.5">الرصيد بعد العملية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 tabular-nums">
              {filteredTx.map((tx) => (
                <tr key={tx.id} className="hover:bg-surface-container-low/50">
                  <td className="p-3.5">
                    <span className="font-mono font-bold text-xs text-tertiary block">{tx.voucherNumber}</span>
                    <span className="text-[11px] text-outline">
                      {tx.date} • {tx.time}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span className="font-label-md font-bold text-on-surface block">{tx.description}</span>
                    <span className="text-xs text-outline">
                      {tx.category} • {tx.partyName}
                    </span>
                  </td>
                  <td className="p-3.5 text-xs font-semibold text-on-surface-variant">
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface font-label-sm">
                      {getPaymentMethodBadge(tx.accountId, tx.accountName)}
                    </span>
                  </td>
                  <td className="p-3.5 font-extrabold">
                    <span className={tx.type === 'in' ? 'text-emerald-600' : 'text-error'}>
                      {tx.type === 'in' ? '+' : '-'} {formatCurrency(tx.amount)}
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-on-surface">{formatCurrency(tx.balanceAfter)}</td>
                </tr>
              ))}
              {filteredTx.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-outline">
                    لا توجد حركات مطابقة للبحث.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


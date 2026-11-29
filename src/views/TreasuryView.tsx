import React, { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { formatCurrency } from '../utils/format';

export const TreasuryView: React.FC = () => {
  const {
    treasuryAccounts,
    transactions,
    cheques,
    openModal,
    transferFunds,
    collectCheque,
  } = useERP();

  const [accountFilter, setAccountFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out' | 'transfer'>('all');

  // Inline Quick Transfer State
  const [quickFrom, setQuickFrom] = useState(treasuryAccounts[0]?.id ?? 'acc-cash');
  const [quickTo, setQuickTo] = useState(treasuryAccounts[1]?.id ?? 'acc-cib');
  const [quickAmount, setQuickAmount] = useState(10000);

  const totalLiquidity = treasuryAccounts.reduce((s, a) => s + a.balance, 0);
  const cashTodayIn = transactions
    .filter((t) => t.type === 'in')
    .reduce((s, t) => s + t.amount, 0);
  const cashTodayOut = transactions
    .filter((t) => t.type === 'out')
    .reduce((s, t) => s + t.amount, 0);

  const filteredTx = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (accountFilter !== 'all' && tx.accountId !== accountFilter && tx.toAccountId !== accountFilter) {
        return false;
      }
      return true;
    });
  }, [transactions, accountFilter, typeFilter]);

  const handleQuickTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickAmount <= 0 || quickFrom === quickTo) return;
    transferFunds({
      fromAccountId: quickFrom,
      toAccountId: quickTo,
      amount: quickAmount,
      fees: 0,
      feeBearer: 'source',
      reference: `QCK-${Math.floor(1000 + Math.random() * 8999)}`,
      notes: 'تحويل سريع مباشر من شاشة الخزينة',
    });
  };

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">حركة الخزينة والمدفوعات النقدية والبنكية</h1>
          <p className="font-body-md text-on-surface-variant">
            مراقبة السيولة الإجمالية، حسابات البنوك، المحافظ الإلكترونية، وأوراق القبض والدفع (الشيكات)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openModal({ type: 'payment', mode: 'receipt' })}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg text-emerald-600">payments</span>
            <span>سند قبض / صرف</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'transfer' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">sync_alt</span>
            <span>تحويل ومناقلة أموال</span>
          </button>
        </div>
      </div>

      {/* Total Liquidity Banner + 4 Account Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-gutter tabular-nums">
        <div className="p-5 rounded-2xl bg-gradient-to-bl from-primary-container to-secondary-container text-on-primary shadow-lg flex flex-col justify-between">
          <div>
            <span className="font-label-sm text-white/85 block">إجمالي السيولة المتاحة الآن</span>
            <span className="font-headline-md font-extrabold mt-1 block">{formatCurrency(totalLiquidity)}</span>
          </div>
          <div className="pt-3 mt-3 border-t border-white/20 flex justify-between text-xs">
            <span>صافي التدفق:</span>
            <span className="font-bold">+{formatCurrency(cashTodayIn - cashTodayOut)}</span>
          </div>
        </div>

        {treasuryAccounts.map((acc) => (
          <div
            key={acc.id}
            className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-label-sm text-outline truncate">{acc.shortName}</span>
              <span className="material-symbols-outlined text-tertiary">{acc.icon}</span>
            </div>
            <div className="font-headline-sm font-extrabold text-on-surface">
              {formatCurrency(acc.balance)}
            </div>
            <div className="flex items-center justify-between mt-2 text-[11px]">
              <span className="font-mono text-outline truncate max-w-[120px]">{acc.accountNumber}</span>
              <span className="text-emerald-600 font-bold">{acc.todayChange}</span>
            </div>
          </div>
        ))}
      </div>

      {/* 3 Today Cash Flow Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-emerald-800 dark:text-emerald-300 block">إجمالي المقبوضات والوارد</span>
            <span className="font-headline-md font-extrabold text-emerald-700 dark:text-emerald-300">
              +{formatCurrency(cashTodayIn)}
            </span>
          </div>
          <span className="material-symbols-outlined text-3xl text-emerald-600">arrow_downward</span>
        </div>

        <div className="p-4 rounded-2xl bg-error-container/40 border border-error/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-error block">إجمالي المدفوعات والمنصرف</span>
            <span className="font-headline-md font-extrabold text-error">-{formatCurrency(cashTodayOut)}</span>
          </div>
          <span className="material-symbols-outlined text-3xl text-error">arrow_upward</span>
        </div>

        <div className="p-4 rounded-2xl bg-tertiary-fixed/40 border border-tertiary/20 flex items-center justify-between">
          <div>
            <span className="font-label-sm text-tertiary block">شيكات قيد التحصيل والاستحقاق</span>
            <span className="font-headline-md font-extrabold text-tertiary">
              {cheques.filter((c) => c.status !== 'محصل').length} شيكات معلقة
            </span>
          </div>
          <span className="material-symbols-outlined text-3xl text-tertiary">contract</span>
        </div>
      </div>

      {/* Main Split: Ledger Table (8 cols) + Quick Transfer & Cheques (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter items-start">
        <div className="xl:col-span-8 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
          <div className="p-4 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-headline-sm text-on-surface font-bold">دفتر حركة الخزائن والحسابات</h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                className="h-9 px-3 rounded-xl bg-surface-container-low text-on-surface font-label-sm"
              >
                <option value="all">جميع الخزائن والحسابات</option>
                {treasuryAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.shortName}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                className="h-9 px-3 rounded-xl bg-surface-container-low text-on-surface font-label-sm"
              >
                <option value="all">كل الحركات</option>
                <option value="in">إيداع / قبض (+)</option>
                <option value="out">سحب / صرف (-)</option>
                <option value="transfer">مناقلات داخلية</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-surface-container-low text-outline font-label-sm">
                <tr>
                  <th className="p-3">السند</th>
                  <th className="p-3">البيان والطرف</th>
                  <th className="p-3">الحساب / الخزينة</th>
                  <th className="p-3">المبلغ</th>
                  <th className="p-3">الرصيد بعد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 tabular-nums">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-surface-container-low/50">
                    <td className="p-3">
                      <span className="font-mono font-bold text-xs text-tertiary block">{tx.voucherNumber}</span>
                      <span className="text-[11px] text-outline">
                        {tx.date} • {tx.time}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="font-label-md font-bold text-on-surface block">{tx.description}</span>
                      <span className="text-xs text-outline">
                        {tx.category} • {tx.partyName}
                      </span>
                    </td>
                    <td className="p-3 text-xs font-semibold text-on-surface-variant">
                      {tx.type === 'transfer' && tx.toAccountName
                        ? `${tx.accountName} ← ${tx.toAccountName}`
                        : tx.accountName}
                    </td>
                    <td className="p-3 font-extrabold">
                      <span
                        className={
                          tx.type === 'in'
                            ? 'text-emerald-600'
                            : tx.type === 'out'
                            ? 'text-error'
                            : 'text-tertiary'
                        }
                      >
                        {tx.type === 'in' ? '+' : tx.type === 'out' ? '-' : '⇄'}{' '}
                        {formatCurrency(tx.amount)}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-on-surface">{formatCurrency(tx.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side Cards: Quick Transfer + Pending Cheques */}
        <div className="xl:col-span-4 space-y-gutter">
          <form
            onSubmit={handleQuickTransfer}
            className="p-5 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline-sm text-on-surface font-bold">تحويل داخلي سريع</h3>
              <button
                type="button"
                onClick={() => openModal({ type: 'transfer', fromId: quickFrom, toId: quickTo })}
                className="font-label-sm text-primary font-bold hover:underline"
              >
                نافذة موسعة
              </button>
            </div>
            <div>
              <label className="font-label-sm text-outline block mb-1">من حساب</label>
              <select
                value={quickFrom}
                onChange={(e) => setQuickFrom(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface text-sm"
              >
                {treasuryAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.shortName} ({formatCurrency(a.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-outline block mb-1">إلى حساب</label>
              <select
                value={quickTo}
                onChange={(e) => setQuickTo(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface text-sm"
              >
                {treasuryAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.shortName} ({formatCurrency(a.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-outline block mb-1">المبلغ (ج.م)</label>
              <input
                type="number"
                min={1}
                value={quickAmount}
                onChange={(e) => setQuickAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface font-mono font-bold tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={quickFrom === quickTo || quickAmount <= 0}
              className="w-full h-10 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-sm hover:brightness-105 disabled:opacity-50"
            >
              تنفيذ التحويل الفوري
            </button>
          </form>

          {/* Pending Cheques Card */}
          <div className="p-5 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-3">
            <h3 className="font-headline-sm text-on-surface font-bold">الشيكات وأوراق القبض/الدفع</h3>
            <div className="space-y-2.5">
              {cheques.map((chq) => (
                <div key={chq.id} className="p-3 rounded-xl bg-surface-container-low/70 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-tertiary">{chq.number}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        chq.status === 'محصل'
                          ? 'bg-emerald-500/15 text-emerald-700'
                          : chq.status === 'مستحق قريباً'
                          ? 'bg-amber-500/15 text-amber-800'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {chq.status}
                    </span>
                  </div>
                  <p className="font-label-md font-bold text-on-surface">{chq.partyName}</p>
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-outline">
                      {chq.bank} • {chq.dueDate}
                    </span>
                    <span className="font-extrabold text-primary">{formatCurrency(chq.amount)}</span>
                  </div>
                  {chq.status !== 'محصل' && (
                    <button
                      type="button"
                      onClick={() => collectCheque(chq.id)}
                      className="w-full mt-1 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 font-label-sm font-bold transition-colors"
                    >
                      {chq.type === 'receivable' ? 'تأكيد تحصيل الشيك للبنك' : 'تأكيد صرف الشيك من البنك'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

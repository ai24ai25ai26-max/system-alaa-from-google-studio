import React, { useMemo, useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { downloadCsv, formatCurrency } from '../../utils/format';

export const StatementModal: React.FC = () => {
  const { modal, closeModal, openModal, customers, suppliers, ledgerEntries, showToast } = useERP();

  const initialType = modal.type === 'statement' ? modal.partyType : 'customer';
  const initialId = modal.type === 'statement' ? modal.partyId : '';

  const [partyType, setPartyType] = useState<'customer' | 'supplier'>(initialType);
  const [selectedId, setSelectedId] = useState<string>(initialId);
  const [filterType, setFilterType] = useState<'all' | 'invoice' | 'payment'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCumulative, setShowCumulative] = useState(true);

  const activeParty = useMemo(() => {
    if (partyType === 'customer') {
      return customers.find((c) => c.id === selectedId) ?? customers[0];
    }
    return suppliers.find((s) => s.id === selectedId) ?? suppliers[0];
  }, [partyType, selectedId, customers, suppliers]);

  const rowsWithBalance = useMemo(() => {
    if (!activeParty) return [];
    const list = ledgerEntries
      .filter((e) => e.partyId === activeParty.id && e.partyType === partyType)
      .sort((a, b) => a.date.localeCompare(b.date));

    let running = 0;
    return list.map((entry) => {
      running += partyType === 'customer' ? entry.debit - entry.credit : entry.credit - entry.debit;
      return { ...entry, runningBalance: running };
    });
  }, [activeParty, partyType, ledgerEntries]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rowsWithBalance.filter((r) => {
      if (filterType !== 'all' && r.type !== filterType) return false;
      if (q && !r.description.toLowerCase().includes(q) && !r.voucher.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rowsWithBalance, filterType, searchQuery]);

  if (modal.type !== 'statement' || !activeParty) return null;

  const totalDebit = rowsWithBalance.reduce((s, r) => s + r.debit, 0);
  const totalCredit = rowsWithBalance.reduce((s, r) => s + r.credit, 0);
  const netBalance = activeParty.balance;

  const handleExportCsv = () => {
    downloadCsv(
      `statement-${activeParty.code}.csv`,
      ['التاريخ', 'السند', 'البيان', 'مدين', 'دائن', 'الرصيد التراكمي'],
      filteredRows.map((r) => [r.date, r.voucher, r.description, r.debit, r.credit, r.runningBalance])
    );
    showToast('تم تصدير كشف الحساب', `تم تحميل ملف statement-${activeParty.code}.csv`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-5xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-l from-surface-container-lowest via-surface-container-low/80 to-surface-container-lowest border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-2xl">description</span>
            </div>
            <div>
              <h2 className="font-headline-md text-on-surface font-bold">كشف حساب مالي تفصيلي</h2>
              <p className="font-body-sm text-outline">حركات الفواتير، سندات القبض والصرف، والرصيد التراكمي المدقق</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Segmented Toggle Customer / Supplier */}
            <div className="p-1 rounded-xl bg-surface-container flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setPartyType('customer');
                  setSelectedId(customers[0]?.id ?? '');
                }}
                className={`px-3 py-1.5 rounded-lg font-label-md transition-all ${
                  partyType === 'customer'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                العملاء
              </button>
              <button
                type="button"
                onClick={() => {
                  setPartyType('supplier');
                  setSelectedId(suppliers[0]?.id ?? '');
                }}
                className={`px-3 py-1.5 rounded-lg font-label-md transition-all ${
                  partyType === 'supplier'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                الموردون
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

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Party Selector & Profile Card */}
          <div className="p-4 rounded-2xl bg-surface-container-low/80 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-primary-container/15 text-primary flex items-center justify-center font-headline-md font-extrabold shrink-0">
                {activeParty.name.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={activeParty.id}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="bg-surface-container-lowest px-3 py-1.5 rounded-xl font-headline-sm text-on-surface font-bold focus:outline-none shadow-sm cursor-pointer"
                  >
                    {(partyType === 'customer' ? customers : suppliers).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.code})
                      </option>
                    ))}
                  </select>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 font-label-sm font-bold">
                    {partyType === 'customer'
                      ? (activeParty as typeof customers[number]).type
                      : (activeParty as typeof suppliers[number]).status}
                  </span>
                </div>
                <p className="font-body-sm text-outline mt-1">
                  {activeParty.phone} • {activeParty.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                openModal({
                  type: 'payment',
                  mode: partyType === 'customer' ? 'receipt' : 'disbursement',
                  partyId: activeParty.id,
                })
              }
              className="h-[42px] px-4 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5 hover:brightness-105 shrink-0"
            >
              <span className="material-symbols-outlined text-lg">payments</span>
              <span>
                {partyType === 'customer' ? 'تسجيل دفعة / سند قبض جديد' : 'تسجيل سداد للمورد'}
              </span>
            </button>
          </div>

          {/* 4 Balance KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
            <div className="p-3.5 rounded-xl bg-surface-container-low">
              <span className="font-label-sm text-outline block">إجمالي المدين</span>
              <span className="font-headline-sm font-bold text-on-surface mt-1 block">
                {formatCurrency(totalDebit)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-container-low">
              <span className="font-label-sm text-outline block">إجمالي الدائن</span>
              <span className="font-headline-sm font-bold text-emerald-600 mt-1 block">
                {formatCurrency(totalCredit)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-container-low">
              <span className="font-label-sm text-outline block">حد الائتمان المسموح</span>
              <span className="font-headline-sm font-bold text-tertiary mt-1 block">
                {formatCurrency(activeParty.creditLimit)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-primary-container/10 border border-primary-container/20">
              <span className="font-label-sm text-primary font-bold block">صافي الرصيد المستحق</span>
              <span className="font-headline-sm font-extrabold text-primary mt-1 block">
                {formatCurrency(netBalance)}
              </span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث برقم السند أو البيان..."
                className="h-9 px-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm focus:outline-none"
              />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as typeof filterType)}
                className="h-9 px-3 rounded-xl bg-surface-container-low text-on-surface font-label-sm focus:outline-none"
              >
                <option value="all">جميع الحركات</option>
                <option value="invoice">الفواتير فقط</option>
                <option value="payment">سندات القبض/الصرف</option>
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-label-sm text-on-surface-variant">
              <input
                type="checkbox"
                checked={showCumulative}
                onChange={(e) => setShowCumulative(e.target.checked)}
                className="accent-primary-container w-4 h-4"
              />
              <span>إظهار عمود الرصيد التراكمي</span>
            </label>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto rounded-xl border border-outline-variant/25">
            <table className="w-full text-right">
              <thead className="bg-surface-container-low text-outline font-label-sm">
                <tr>
                  <th className="p-3">التاريخ</th>
                  <th className="p-3">رقم السند</th>
                  <th className="p-3">البيان المحاسبي</th>
                  <th className="p-3">مدين (+)</th>
                  <th className="p-3">دائن (-)</th>
                  {showCumulative && <th className="p-3">الرصيد التراكمي</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 tabular-nums">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-low/50 font-body-md">
                    <td className="p-3 text-outline">{row.date}</td>
                    <td className="p-3 font-mono font-bold text-xs text-tertiary">{row.voucher}</td>
                    <td className="p-3 text-on-surface">{row.description}</td>
                    <td className="p-3 font-bold text-primary">
                      {row.debit > 0 ? formatCurrency(row.debit) : '—'}
                    </td>
                    <td className="p-3 font-bold text-emerald-600">
                      {row.credit > 0 ? formatCurrency(row.credit) : '—'}
                    </td>
                    {showCumulative && (
                      <td className="p-3 font-extrabold text-on-surface">
                        {formatCurrency(row.runningBalance)}
                      </td>
                    )}
                  </tr>
                ))}
                {filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-outline">
                      لا توجد قيود مسجلة مطابقة للتصفية الحالية.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Audit Footer */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/20 no-print">
            <div className="flex items-center gap-2 text-xs text-outline">
              <span className="material-symbols-outlined text-emerald-600 text-lg">verified</span>
              <span>ختم المراجعة المحاسبية الإلكترونية — علاء الدين ERP</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="h-10 px-4 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-lg">download</span>
                <span>تصدير Excel / CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-lg">print</span>
                <span>طباعة PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

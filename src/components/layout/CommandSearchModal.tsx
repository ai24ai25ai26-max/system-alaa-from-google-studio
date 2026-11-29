import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useERP } from '../../context/ERPContext';
import { formatCurrency } from '../../utils/format';

export const CommandSearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, orders, products, customers, suppliers, setActivePath, openModal } =
    useERP();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedOrders = orders
      .filter(
        (o) =>
          !q ||
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q)
      )
      .slice(0, 4);
    const matchedProducts = products
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.includes(q)
      )
      .slice(0, 4);
    const matchedCustomers = customers
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.code.toLowerCase().includes(q)
      )
      .slice(0, 3);
    const matchedSuppliers = suppliers
      .filter((s) => !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
      .slice(0, 2);

    return { matchedOrders, matchedProducts, matchedCustomers, matchedSuppliers };
  }, [query, orders, products, customers, suppliers]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-inverse-surface/40 backdrop-blur-md">
      <div
        className="fixed inset-0"
        onClick={() => setIsSearchOpen(false)}
      />
      <div className="relative w-full max-w-2xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-outline-variant/20 bg-surface-container-low/50">
          <span className="material-symbols-outlined text-primary-container text-xl">search</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث برقم الفاتورة، اسم الصنف أو الباركود، اسم العميل أو المورد..."
            className="flex-1 bg-transparent text-on-surface placeholder:text-outline font-body-md focus:outline-none h-9"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="px-2 py-1 rounded-lg bg-surface-container text-outline font-label-sm hover:text-on-surface"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {results.matchedOrders.length > 0 && (
            <div>
              <h4 className="px-2 mb-1.5 font-label-sm text-outline font-bold">الفواتير والطلبات</h4>
              <div className="space-y-1">
                {results.matchedOrders.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      openModal({ type: 'order-detail', order: o });
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-container transition-colors text-right"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-primary text-lg">receipt_long</span>
                      <div>
                        <span className="font-mono font-bold text-sm text-on-surface">{o.orderNumber}</span>
                        <span className="text-outline text-xs mr-2">{o.customerName}</span>
                      </div>
                    </div>
                    <span className="font-label-md font-bold text-primary tabular-nums">
                      {formatCurrency(o.total)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedProducts.length > 0 && (
            <div>
              <h4 className="px-2 mb-1.5 font-label-sm text-outline font-bold">الأصناف والمخزون</h4>
              <div className="space-y-1">
                {results.matchedProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      setActivePath('inventory');
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-container transition-colors text-right"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-tertiary text-lg">inventory_2</span>
                      <div>
                        <span className="font-label-md font-bold text-on-surface">{p.name}</span>
                        <span className="font-mono text-xs text-outline mr-2">{p.sku}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs tabular-nums">
                      <span className="text-outline">الرصيد: {p.stock}</span>
                      <span className="font-bold text-on-surface">{formatCurrency(p.sellPrice)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedCustomers.length > 0 && (
            <div>
              <h4 className="px-2 mb-1.5 font-label-sm text-outline font-bold">العملاء</h4>
              <div className="space-y-1">
                {results.matchedCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      openModal({ type: 'statement', partyType: 'customer', partyId: c.id });
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-container transition-colors text-right"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-emerald-600 text-lg">person</span>
                      <div>
                        <span className="font-label-md font-bold text-on-surface">{c.name}</span>
                        <span className="font-mono text-xs text-outline mr-2">{c.phone}</span>
                      </div>
                    </div>
                    <span className="font-label-sm text-tertiary">عرض كشف الحساب</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedSuppliers.length > 0 && (
            <div>
              <h4 className="px-2 mb-1.5 font-label-sm text-outline font-bold">الموردون</h4>
              <div className="space-y-1">
                {results.matchedSuppliers.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      openModal({ type: 'statement', partyType: 'supplier', partyId: s.id });
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-container transition-colors text-right"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-secondary text-lg">local_shipping</span>
                      <span className="font-label-md font-bold text-on-surface">{s.name}</span>
                    </div>
                    <span className="font-label-sm text-tertiary">كشف حساب مورد</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedOrders.length === 0 &&
            results.matchedProducts.length === 0 &&
            results.matchedCustomers.length === 0 &&
            results.matchedSuppliers.length === 0 && (
              <div className="py-10 text-center text-outline">
                <span className="material-symbols-outlined text-3xl mb-1 block">search_off</span>
                <p className="font-body-md">لا توجد نتائج مطابقة لـ "{query}"</p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

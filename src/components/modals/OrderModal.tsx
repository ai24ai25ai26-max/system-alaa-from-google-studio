import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import {
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  ShippingCompany,
  ShippingPayer,
} from '../../types/erp';
import { formatCurrency, getOrderPaidAmount, getOrderRemainingDebt } from '../../utils/format';
import {
  EGYPTIAN_GOVERNORATES,
  buildWhatsAppHref,
  isValidPhone,
  normalizeEgyptPhone,
} from '../../utils/egypt';
import { PhoneField } from '../common/PhoneField';
import { AIPrefillBanner } from '../common/AIPrefillBanner';

const VALID_PAYMENT_METHODS: PaymentMethod[] = ['كاش', 'إنستاباي', 'فودافون كاش', 'تحويل بنكي', 'آجل'];
const VALID_SHIPPING_COMPANIES: ShippingCompany[] = [
  'بدون شحن',
  'أرجنت',
  'عربية ربع نقل',
  'عربية نص نقل',
  'عربية جامبو',
  'أخرى',
];
const VALID_ORDER_STATUSES: OrderStatus[] = [
  'مكتمل',
  'قيد التجهيز',
  'قيد الانتظار',
  'قيد الشحن',
  'مستلم',
  'مرتجع شحن',
  'آجل',
];

function resolveGovernorate(raw?: string): string {
  if (!raw) return 'القاهرة';
  const trimmed = raw.trim();
  const match = EGYPTIAN_GOVERNORATES.find((g) => g === trimmed || trimmed.includes(g) || g.includes(trimmed));
  return match ?? 'القاهرة';
}

export const OrderModal: React.FC = () => {
  const { modal, closeModal, customers, products, createOrder, showToast } = useERP();
  const prefill = modal.type === 'order' ? modal.prefill : undefined;

  const matchedCustomer = prefill?.customerId
    ? customers.find((c) => c.id === prefill.customerId)
    : undefined;
  const useManualFromPrefill = Boolean(
    prefill &&
      (prefill.customerName ||
        prefill.customerPhone ||
        prefill.address ||
        prefill.governorate ||
        !matchedCustomer) &&
      (!matchedCustomer || prefill.customerPhone || prefill.address)
  );

  const initialShippingCompany: ShippingCompany = (() => {
    if (prefill?.shippingCompany && VALID_SHIPPING_COMPANIES.includes(prefill.shippingCompany)) {
      return prefill.shippingCompany;
    }
    if (prefill?.shippingCost && prefill.shippingCost > 0) return 'أخرى';
    return 'بدون شحن';
  })();

  const initialPaymentMethod: PaymentMethod =
    prefill?.paymentMethod && VALID_PAYMENT_METHODS.includes(prefill.paymentMethod)
      ? prefill.paymentMethod
      : 'كاش';

  const initialStatus: OrderStatus = (() => {
    if (prefill?.status && VALID_ORDER_STATUSES.includes(prefill.status)) return prefill.status;
    if (initialShippingCompany !== 'بدون شحن') return 'قيد الشحن';
    if (initialPaymentMethod === 'آجل') return 'آجل';
    return 'مكتمل';
  })();

  const [customerMode, setCustomerMode] = useState<'registered' | 'manual'>(
    useManualFromPrefill ? 'manual' : 'registered'
  );
  const [customerId, setCustomerId] = useState<string>(
    matchedCustomer?.id ?? customers[0]?.id ?? 'walkin'
  );
  const [manualName, setManualName] = useState<string>(prefill?.customerName ?? matchedCustomer?.name ?? '');
  const [manualPhone, setManualPhone] = useState<string>(prefill?.customerPhone ?? matchedCustomer?.phone ?? '');
  const [isInternational, setIsInternational] = useState<boolean>(false);
  const [manualGovernorate, setManualGovernorate] = useState<string>(
    resolveGovernorate(prefill?.governorate ?? matchedCustomer?.governorate)
  );
  const [manualAddress, setManualAddress] = useState<string>(prefill?.address ?? matchedCustomer?.address ?? '');
  const [saveAsNewCustomer, setSaveAsNewCustomer] = useState<boolean>(prefill?.saveAsNewCustomer ?? true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialPaymentMethod);
  const [discount, setDiscount] = useState<number>(Math.max(0, Number(prefill?.discount) || 0));
  const [shippingCompany, setShippingCompany] = useState<ShippingCompany>(initialShippingCompany);
  const [trackingNumber, setTrackingNumber] = useState<string>(prefill?.trackingNumber ?? '');
  const [shippingCost, setShippingCost] = useState<number>(Math.max(0, Number(prefill?.shippingCost) || 0));
  const [shippingPayer, setShippingPayer] = useState<ShippingPayer>(
    prefill?.shippingPayer === 'merchant' ? 'merchant' : 'customer'
  );
  const [extraExpenses, setExtraExpenses] = useState<number>(Math.max(0, Number(prefill?.extraExpenses) || 0));
  const [extraExpensesPayer, setExtraExpensesPayer] = useState<ShippingPayer>(
    prefill?.extraExpensesPayer === 'merchant' ? 'merchant' : 'customer'
  );
  const [depositAmount, setDepositAmount] = useState<number>(Math.max(0, Number(prefill?.depositAmount) || 0));
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [notes, setNotes] = useState<string>(prefill?.notes ?? '');
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id ?? '');
  const [items, setItems] = useState<OrderItem[]>(() => {
    if (prefill?.items && prefill.items.length > 0) {
      return prefill.items.map((pi, idx) => {
        const lowerName = (pi.productName ?? '').trim().toLowerCase();
        const prod =
          (pi.productId ? products.find((p) => p.id === pi.productId) : undefined) ??
          (lowerName
            ? products.find(
                (p) =>
                  p.name.toLowerCase().includes(lowerName) ||
                  lowerName.includes(p.name.toLowerCase()) ||
                  p.sku.toLowerCase() === lowerName
              )
            : undefined);

        if (prod) {
          return {
            productId: prod.id,
            sku: prod.sku,
            name: prod.name,
            unitPrice: pi.unitPrice !== undefined && pi.unitPrice > 0 ? pi.unitPrice : prod.sellPrice,
            costPrice: prod.costPrice,
            qty: Math.max(1, Number(pi.qty) || 1),
          };
        }

        return {
          productId: `custom-ai-${idx}-${Date.now()}`,
          sku: 'CUSTOM',
          name: pi.productName?.trim() || 'صنف بالطلب',
          unitPrice: Math.max(0, Number(pi.unitPrice) || 0),
          costPrice: 0,
          qty: Math.max(1, Number(pi.qty) || 1),
        };
      });
    }

    const first = products[0];
    return first
      ? [
          {
            productId: first.id,
            sku: first.sku,
            name: first.name,
            unitPrice: first.sellPrice,
            costPrice: first.costPrice,
            qty: 1,
          },
        ]
      : [];
  });

  if (modal.type !== 'order') return null;

  const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
  const effectiveShipping = shippingCompany === 'بدون شحن' ? 0 : shippingCost;
  const shippingAddedToCustomer = shippingPayer === 'customer' ? effectiveShipping : 0;
  const extraAddedToCustomer = extraExpensesPayer === 'customer' ? extraExpenses : 0;
  const total = Math.max(0, subtotal - discount + shippingAddedToCustomer + extraAddedToCustomer);
  const appliedDeposit = Math.min(total, Math.max(0, depositAmount));
  const isDeferredOrShipping =
    paymentMethod === 'آجل' ||
    status === 'آجل' ||
    status === 'قيد الشحن' ||
    status === 'قيد الانتظار' ||
    status === 'قيد التجهيز';
  const paidNowDisplay = isDeferredOrShipping ? appliedDeposit : total;
  const remainingCod = Math.max(0, total - paidNowDisplay);

  const handleShippingCompanyChange = (val: ShippingCompany) => {
    setShippingCompany(val);
    if (val === 'بدون شحن') {
      setShippingCost(0);
      setTrackingNumber('');
      if (status === 'قيد الشحن' || status === 'مستلم' || status === 'مرتجع شحن') {
        setStatus(paymentMethod === 'آجل' ? 'آجل' : 'مكتمل');
      }
    } else if (status === 'مكتمل') {
      setStatus('قيد الشحن');
    }
  };

  const handleAddItem = () => {
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return;
    setItems((prev) => {
      const exists = prev.find((i) => i.productId === prod.id);
      if (exists) {
        return prev.map((i) => (i.productId === prod.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          productId: prod.id,
          sku: prod.sku,
          name: prod.name,
          unitPrice: prod.sellPrice,
          costPrice: prod.costPrice,
          qty: 1,
        },
      ];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (customerMode === 'manual') {
      if (!manualName.trim()) {
        showToast('بيانات ناقصة', 'اكتب اسم العميل أولاً', 'warning');
        return;
      }
      if (!manualPhone.trim() || !isValidPhone(manualPhone, isInternational)) {
        showToast(
          'رقم الهاتف غير صحيح',
          isInternational ? 'أدخل رقم هاتف صحيح' : 'الرقم المصري يجب أن يتكون من 11 رقماً',
          'warning'
        );
        return;
      }
    }

    const selectedCust = customers.find((c) => c.id === customerId);
    const formattedPhone = isInternational
      ? manualPhone.trim()
      : normalizeEgyptPhone(manualPhone) || manualPhone.trim();

    const customerInfo =
      customerMode === 'manual'
        ? {
            name: manualName.trim(),
            phone: formattedPhone || '—',
            governorate: manualGovernorate,
            address: manualAddress.trim() || manualGovernorate,
          }
        : selectedCust
        ? {
            name: selectedCust.name,
            phone: selectedCust.phone,
            governorate: selectedCust.governorate,
            address: selectedCust.address,
          }
        : {
            name: 'عميل نقدي عام',
            phone: '—',
          };

    createOrder({
      customerId: customerMode === 'manual' ? 'manual' : customerId,
      customerInfo,
      saveAsNewCustomer: customerMode === 'manual' ? saveAsNewCustomer : false,
      items,
      discount,
      paymentMethod,
      status,
      source: 'مبيعات',
      shippingCompany,
      trackingNumber: shippingCompany === 'بدون شحن' ? undefined : trackingNumber.trim() || undefined,
      shippingCost: effectiveShipping,
      shippingPayer,
      extraExpenses,
      extraExpensesPayer,
      depositAmount: appliedDeposit,
      notes,
    });
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-4xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden my-auto">
        <div className="px-6 py-4 bg-surface-container-low/70 border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-xl">receipt_long</span>
            </div>
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold">إنشاء طلب وفاتورة مبيعات جديدة</h2>
              <p className="font-body-sm text-outline">
                اختيار عميل مسجل أو إدخال بيانات عميل جديد مع حساب المخزون والشحن تلقائياً
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-outline hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[84vh] overflow-y-auto">
          <AIPrefillBanner visible={Boolean(prefill)} />
          {/* Customer Quick Mode Toggle */}
          <div className="p-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-xl">person_pin</span>
                <span className="font-label-lg text-on-surface font-bold">بيانات العميل والدفع</span>
              </div>
              <div className="p-1 rounded-xl bg-surface-container flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCustomerMode('registered')}
                  className={`px-3 py-1.5 rounded-lg font-label-sm font-bold transition-all ${
                    customerMode === 'registered'
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  عميل مسجل مسبقاً
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode('manual')}
                  className={`px-3 py-1.5 rounded-lg font-label-sm font-bold transition-all ${
                    customerMode === 'manual'
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  عميل جديد / بيانات يدوية
                </button>
              </div>
            </div>

            {customerMode === 'registered' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-on-surface font-semibold">اختيار العميل</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
                  >
                    <option value="walkin">عميل نقدي عام (بدون بيانات)</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.type}) — {c.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-on-surface font-semibold">طريقة الدفع</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => {
                      const m = e.target.value as PaymentMethod;
                      setPaymentMethod(m);
                      if (m === 'آجل' && shippingCompany === 'بدون شحن') setStatus('آجل');
                    }}
                    className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
                  >
                    <option value="كاش">كاش (نقدي)</option>
                    <option value="إنستاباي">إنستاباي (InstaPay)</option>
                    <option value="فودافون كاش">فودافون كاش / محفظة</option>
                    <option value="تحويل بنكي">تحويل بنكي</option>
                    <option value="آجل">آجل (الدفع لاحقاً)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-on-surface font-semibold">حالة الطلب</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as OrderStatus)}
                    className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
                  >
                    <option value="مكتمل">مكتمل</option>
                    <option value="قيد التجهيز">قيد التجهيز</option>
                    <option value="قيد الانتظار">قيد الانتظار</option>
                    <option value="قيد الشحن">قيد الشحن</option>
                    <option value="مستلم">مستلم</option>
                    <option value="مرتجع شحن">مرتجع شحن</option>
                    <option value="آجل">آجل</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-on-surface font-semibold">اسم العميل *</label>
                    <input
                      type="text"
                      required
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="اكتب اسم العميل..."
                      className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none focus:ring-2 focus:ring-primary-container/40"
                    />
                  </div>
                  <PhoneField
                    label="رقم الهاتف"
                    required
                    value={manualPhone}
                    onChange={setManualPhone}
                    isInternational={isInternational}
                    onToggleInternational={setIsInternational}
                    inputClassName="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono text-sm focus:outline-none"
                  />
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-on-surface font-semibold">المحافظة</label>
                    <select
                      value={manualGovernorate}
                      onChange={(e) => setManualGovernorate(e.target.value)}
                      className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                    >
                      {EGYPTIAN_GOVERNORATES.map((gov) => (
                        <option key={gov} value={gov}>
                          {gov}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-on-surface font-semibold">العنوان بالتفصيل (اختياري)</label>
                    <input
                      type="text"
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                      placeholder="المنطقة / الشارع"
                      className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-on-surface font-semibold">طريقة الدفع</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => {
                        const m = e.target.value as PaymentMethod;
                        setPaymentMethod(m);
                        if (m === 'آجل' && shippingCompany === 'بدون شحن') setStatus('آجل');
                      }}
                      className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                    >
                      <option value="كاش">كاش (نقدي)</option>
                      <option value="إنستاباي">إنستاباي (InstaPay)</option>
                      <option value="فودافون كاش">فودافون كاش / محفظة</option>
                      <option value="تحويل بنكي">تحويل بنكي</option>
                      <option value="آجل">آجل (الدفع لاحقاً)</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-on-surface font-semibold">حالة الطلب</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as OrderStatus)}
                      className="h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                    >
                      <option value="مكتمل">مكتمل</option>
                      <option value="قيد التجهيز">قيد التجهيز</option>
                      <option value="قيد الانتظار">قيد الانتظار</option>
                      <option value="قيد الشحن">قيد الشحن</option>
                      <option value="مستلم">مستلم</option>
                      <option value="مرتجع شحن">مرتجع شحن</option>
                      <option value="آجل">آجل</option>
                    </select>
                  </div>
                  <label className="h-[42px] px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAsNewCustomer}
                      onChange={(e) => setSaveAsNewCustomer(e.target.checked)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span className="font-label-sm font-bold text-emerald-800 dark:text-emerald-300">
                      حفظ كعميل جديد في الدليل تلقائياً
                    </span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Add Product Line */}
          <div className="p-3.5 rounded-xl bg-surface-container-low/60 space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="flex-1 h-[42px] px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-md focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatCurrency(p.sellPrice)} (متاح: {p.stock})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddItem}
                className="h-[42px] px-4 rounded-xl bg-surface-container-high hover:bg-primary-container hover:text-on-primary text-on-surface font-label-md flex items-center justify-center gap-1.5 transition-all shrink-0"
              >
                <span className="material-symbols-outlined text-lg">add</span>
                <span>إضافة صنف</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead>
                  <tr className="text-outline font-label-sm border-b border-outline-variant/20">
                    <th className="py-2">الصنف</th>
                    <th className="py-2 w-24">الكمية</th>
                    <th className="py-2 w-28">سعر الوحدة</th>
                    <th className="py-2 w-28">الإجمالي</th>
                    <th className="py-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15">
                  {items.map((it) => (
                    <tr key={it.productId} className="font-body-md">
                      <td className="py-2.5 font-semibold text-on-surface">{it.name}</td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          min={1}
                          value={it.qty}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1);
                            setItems((prev) =>
                              prev.map((row) => (row.productId === it.productId ? { ...row, qty: val } : row))
                            );
                          }}
                          className="w-16 h-8 px-2 rounded-lg bg-surface-container-lowest text-center font-mono font-bold tabular-nums"
                        />
                      </td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={it.unitPrice}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setItems((prev) =>
                              prev.map((row) => (row.productId === it.productId ? { ...row, unitPrice: val } : row))
                            );
                          }}
                          className="w-24 h-8 px-2 rounded-lg bg-surface-container-lowest text-center font-mono font-bold tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 font-bold text-primary tabular-nums">
                        {formatCurrency(it.unitPrice * it.qty)}
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((row) => row.productId !== it.productId))}
                          className="text-outline hover:text-error"
                        >
                          <span className="material-symbols-outlined text-lg">delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-outline">
                        أضف صنفاً واحداً على الأقل لإصدار الفاتورة
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Shipping, Extra Packaging Expenses & Deposit */}
          <div className="p-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/20 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-xl">local_shipping</span>
                <span className="font-label-lg text-on-surface font-bold">
                  الشحن والنقل والعربون (اختياري)
                </span>
              </div>
              {shippingCompany !== 'بدون شحن' && (
                <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-tertiary font-label-sm font-bold">
                  {shippingPayer === 'customer' ? 'الشحن على العميل' : 'الشحن على التاجر (مجاني للعميل)'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">طريقة / شركة الشحن</label>
                <select
                  value={shippingCompany}
                  onChange={(e) => handleShippingCompanyChange(e.target.value as ShippingCompany)}
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                >
                  <option value="بدون شحن">بدون شحن (استلام مباشر)</option>
                  <option value="أرجنت">أرجنت (Urgent)</option>
                  <option value="عربية ربع نقل">عربية ربع نقل</option>
                  <option value="عربية نص نقل">عربية نص نقل</option>
                  <option value="عربية جامبو">عربية جامبو</option>
                  <option value="أخرى">وسيلة شحن أخرى</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">رقم الشحنة / المتابعة (اختياري)</label>
                <input
                  type="text"
                  disabled={shippingCompany === 'بدون شحن'}
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="مثال: URG-90412"
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono text-xs focus:outline-none disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">تكلفة الشحن / النقل (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  disabled={shippingCompany === 'بدون شحن'}
                  value={shippingCost || ''}
                  onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono font-bold tabular-nums focus:outline-none disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">من يتحمل الشحن؟</label>
                <select
                  disabled={shippingCompany === 'بدون شحن'}
                  value={shippingPayer}
                  onChange={(e) => setShippingPayer(e.target.value as ShippingPayer)}
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none disabled:opacity-50"
                >
                  <option value="customer">العميل (يُضاف للفاتورة)</option>
                  <option value="merchant">التاجر (شحن مجاني)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">مصاريف تغليف أو تحميل (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  value={extraExpenses || ''}
                  onChange={(e) => setExtraExpenses(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono font-bold tabular-nums focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">من يتحمل المصاريف الإضافية؟</label>
                <select
                  value={extraExpensesPayer}
                  onChange={(e) => setExtraExpensesPayer(e.target.value as ShippingPayer)}
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                >
                  <option value="customer">العميل (تُضاف للفاتورة)</option>
                  <option value="merchant">التاجر (على حسابنا)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">المقدم / العربون المدفوع (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  value={depositAmount || ''}
                  onChange={(e) => setDepositAmount(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="لو دفع جزء مقدم..."
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono font-bold tabular-nums focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-outline">خصم إضافي (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  value={discount || ''}
                  onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-mono font-bold tabular-nums focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-outline">ملاحظات الطلب أو التوصيل (اختياري)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: ميعاد التسليم أو أي تفاصيل أخرى..."
                className="h-10 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
              />
            </div>
          </div>

          {/* Totals & COD Summary */}
          <div className="p-4 rounded-xl bg-surface-container grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-center tabular-nums text-sm">
            <div>
              <span className="text-outline block text-xs">المجموع الفرعي</span>
              <span className="font-bold text-on-surface">{formatCurrency(subtotal)}</span>
            </div>
            <div>
              <span className="text-outline block text-xs">
                الشحن ({shippingPayer === 'customer' ? 'عميل' : 'تاجر'})
              </span>
              <span className="font-bold text-tertiary">
                {shippingAddedToCustomer > 0 ? `+${formatCurrency(shippingAddedToCustomer)}` : '0 ج.م'}
              </span>
            </div>
            <div>
              <span className="text-outline block text-xs">
                تغليف / تحميل ({extraExpensesPayer === 'customer' ? 'عميل' : 'تاجر'})
              </span>
              <span className="font-bold text-tertiary">
                {extraAddedToCustomer > 0 ? `+${formatCurrency(extraAddedToCustomer)}` : '0 ج.م'}
              </span>
            </div>
            <div>
              <span className="text-outline block text-xs">الخصم</span>
              <span className="font-bold text-emerald-600">-{formatCurrency(discount)}</span>
            </div>
            <div>
              <span className="text-outline block text-xs">المدفوع الآن / العربون</span>
              <span className="font-bold text-emerald-600">{formatCurrency(paidNowDisplay)}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 text-left">
              <span className="font-label-sm text-outline block">الإجمالي</span>
              <span className="font-headline-sm text-primary font-extrabold block">
                {formatCurrency(total)}
              </span>
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 block">
                المتبقي للتحصيل: {formatCurrency(remainingCod)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="h-[42px] px-5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={items.length === 0}
              className="h-[42px] px-6 rounded-xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-label-lg font-bold shadow-lg hover:brightness-105 disabled:opacity-50"
            >
              حفظ وإصدار الطلب
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const OrderDetailModal: React.FC = () => {
  const { modal, orders, closeModal, updateOrderStatus } = useERP();
  if (modal.type !== 'order-detail') return null;

  const order: Order = orders.find((o) => o.id === modal.order.id) ?? modal.order;
  const hasShipping = Boolean(order.shippingCompany && order.shippingCompany !== 'بدون شحن');
  const shippingCost = order.shippingCost ?? 0;
  const extraExpenses = order.extraExpenses ?? 0;
  const paidAmount = getOrderPaidAmount(order);
  const remaining = getOrderRemainingDebt(order);
  const displayName = order.customerInfo?.name || order.customerName;
  const displayPhone = order.customerInfo?.phone || order.customerPhone;
  const displayGov = order.customerInfo?.governorate;
  const displayAddr = order.customerInfo?.address;
  const waHref = buildWhatsAppHref(
    displayPhone,
    `أهلاً بك يا ${displayName}، بخصوص طلبك رقم ${order.orderNumber} بإجمالي ${formatCurrency(order.total)}`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-2xl rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden my-auto">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-headline-md text-on-surface font-bold">تفاصيل الفاتورة {order.orderNumber}</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-container/15 text-primary font-label-sm font-bold">
                {order.status}
              </span>
            </div>
            <p className="font-body-sm text-outline mt-0.5">
              {order.date} • {order.time} • {order.source}
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-outline"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="p-4 rounded-xl bg-surface-container-low/70 flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="font-label-sm text-outline block">العميل وجهة التوصيل</span>
              <span className="font-label-lg text-on-surface font-bold">{displayName}</span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-xs text-outline">{displayPhone}</span>
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 hover:text-white text-emerald-700 dark:text-emerald-300 text-[11px] font-bold transition-colors no-print"
                    title="فتح محادثة واتساب مباشرة"
                  >
                    <span className="material-symbols-outlined text-sm">chat</span>
                    <span>واتساب</span>
                  </a>
                )}
              </div>
              {(displayGov || displayAddr) && (
                <span className="font-body-sm text-on-surface-variant block mt-1">
                  {[displayGov, displayAddr].filter(Boolean).join(' — ')}
                </span>
              )}
            </div>
            <div>
              <span className="font-label-sm text-outline block">طريقة الدفع</span>
              <span className="font-label-md text-on-surface font-bold">{order.paymentMethod}</span>
            </div>
            <div>
              <span className="font-label-sm text-outline block">تغيير الحالة</span>
              <select
                value={order.status}
                onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                className="mt-1 h-8 px-2.5 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm border border-outline-variant/30"
              >
                <option value="مكتمل">مكتمل</option>
                <option value="قيد التجهيز">قيد التجهيز</option>
                <option value="قيد الانتظار">قيد الانتظار</option>
                <option value="قيد الشحن">قيد الشحن</option>
                <option value="مستلم">مستلم</option>
                <option value="مرتجع شحن">مرتجع شحن</option>
                <option value="آجل">آجل</option>
                <option value="ملغي">ملغي</option>
              </select>
            </div>
          </div>

          {hasShipping && (
            <div className="p-4 rounded-xl bg-tertiary-fixed/25 border border-tertiary/20 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
              <div>
                <span className="text-outline block">طريقة الشحن</span>
                <span className="font-bold text-on-surface">{order.shippingCompany}</span>
              </div>
              <div>
                <span className="text-outline block">رقم المتابعة</span>
                <span className="font-mono font-bold text-tertiary">{order.trackingNumber || '—'}</span>
              </div>
              <div>
                <span className="text-outline block">تكلفة الشحن</span>
                <span className="font-bold text-on-surface">
                  {formatCurrency(shippingCost)} ({order.shippingPayer === 'merchant' ? 'على التاجر' : 'على العميل'})
                </span>
              </div>
              <div>
                <span className="text-outline block">المدفوع / العربون</span>
                <span className="font-bold text-emerald-600">{formatCurrency(paidAmount)}</span>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-outline-variant/20">
            <table className="w-full text-right">
              <thead className="bg-surface-container-low text-outline font-label-sm">
                <tr>
                  <th className="p-3">الصنف</th>
                  <th className="p-3">الكود</th>
                  <th className="p-3">الكمية</th>
                  <th className="p-3">السعر</th>
                  <th className="p-3">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15">
                {order.items.map((it, i) => (
                  <tr key={`${it.productId}-${i}`} className="font-body-md">
                    <td className="p-3 font-semibold text-on-surface">{it.name}</td>
                    <td className="p-3 font-mono text-xs text-outline">{it.sku}</td>
                    <td className="p-3 tabular-nums">{it.qty}</td>
                    <td className="p-3 tabular-nums">{formatCurrency(it.unitPrice)}</td>
                    <td className="p-3 font-bold tabular-nums">{formatCurrency(it.unitPrice * it.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-xl bg-surface-container space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-outline">المجموع الفرعي الصافي:</span>
              <span className="font-semibold">{formatCurrency(order.subtotal)}</span>
            </div>
            {shippingCost > 0 && (
              <div className="flex justify-between">
                <span className="text-outline">
                  مصاريف الشحن ({order.shippingPayer === 'merchant' ? 'يتحملها التاجر' : 'تُحصّل من العميل'}):
                </span>
                <span className="font-semibold">
                  {order.shippingPayer === 'merchant' ? '0 ج.م (مجاني)' : `+${formatCurrency(shippingCost)}`}
                </span>
              </div>
            )}
            {extraExpenses > 0 && (
              <div className="flex justify-between">
                <span className="text-outline">
                  مصاريف إضافية / تغليف ({order.extraExpensesPayer === 'merchant' ? 'على التاجر' : 'على العميل'}):
                </span>
                <span className="font-semibold">
                  {order.extraExpensesPayer === 'merchant' ? '0 ج.م (مجاني)' : `+${formatCurrency(extraExpenses)}`}
                </span>
              </div>
            )}
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>الخصم المطبق:</span>
                <span className="font-semibold">-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-outline-variant/30 text-base font-extrabold text-primary">
              <span>المبلغ الإجمالي للفاتورة:</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
            {remaining > 0 && (
              <>
                <div className="flex justify-between text-emerald-600 font-semibold pt-1">
                  <span>المقدم / المدفوع حتى الآن:</span>
                  <span>-{formatCurrency(paidAmount)}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-700 dark:text-amber-300">
                  <span>المتبقي للتحصيل:</span>
                  <span>{formatCurrency(remaining)}</span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 no-print">
            <button
              type="button"
              onClick={closeModal}
              className="h-[42px] px-5 rounded-xl bg-surface-container text-on-surface font-label-md"
            >
              إغلاق
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold flex items-center gap-2 shadow-md"
            >
              <span className="material-symbols-outlined text-lg">print</span>
              <span>طباعة الفاتورة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

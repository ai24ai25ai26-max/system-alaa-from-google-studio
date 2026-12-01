import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  OrderItem,
  PaymentMethod,
  Product,
  ShippingCompany,
  ShippingPayer,
} from '../types/erp';
import { formatCurrency } from '../utils/format';
import { isValidPhone, normalizeEgyptPhone } from '../utils/egypt';
import { SmartImage } from '../components/common/SmartImage';
import { PhoneField } from '../components/common/PhoneField';

export const POSView: React.FC = () => {
  const {
    products,
    customers,
    createOrder,
    openModal,
    setActivePath,
    showToast,
  } = useERP();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const [customerMode, setCustomerMode] = useState<'registered' | 'manual'>('registered');
  const [customerId, setCustomerId] = useState('walkin');
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [isInternational, setIsInternational] = useState(false);
  const [saveAsNewCustomer, setSaveAsNewCustomer] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('كاش');
  const [couponCode, setCouponCode] = useState('');
  const [manualDiscount, setManualDiscount] = useState(0);
  const [showShipping, setShowShipping] = useState(false);
  const [shippingCompany, setShippingCompany] = useState<ShippingCompany>('أرجنت');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingCost, setShippingCost] = useState(0);
  const [shippingPayer, setShippingPayer] = useState<ShippingPayer>('customer');
  const [depositAmount, setDepositAmount] = useState(0);
  const [heldCart, setHeldCart] = useState<OrderItem[] | null>(null);
  const [cart, setCart] = useState<OrderItem[]>(() => {
    const p1 = products[0];
    const p2 = products[1];
    const p3 = products[2];
    return [p1, p2, p3].filter(Boolean).map((p) => ({
      productId: p.id,
      sku: p.sku,
      name: p.name,
      unitPrice: p.sellPrice,
      costPrice: p.costPrice,
      qty: 1,
      image: p.image,
    }));
  });

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(
    () => ['الكل', 'إلكترونيات', 'إكسسوارات', 'عطور', 'ملابس', 'مستلزمات', 'مشروبات ومأكولات'],
    []
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'الكل' && p.category !== categoryFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.barcode.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryFilter]);

  const addToCart = (prod: Product) => {
    if (prod.stock <= 0) {
      showToast('نفدت الكمية من المخزن', `الصنف "${prod.name}" غير متوفر حالياً`, 'warning');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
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
          image: prod.image,
        },
      ];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.productId === productId ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const subtotal = useMemo(() => cart.reduce((s, i) => s + i.unitPrice * i.qty, 0), [cart]);
  const vipDiscount = selectedCustomer?.type === 'VIP' ? Math.round(subtotal * 0.05) : 0;
  const couponDiscount = couponCode.trim().toUpperCase() === 'ALADDIN10' ? Math.round(subtotal * 0.1) : 0;
  const totalDiscount = manualDiscount + vipDiscount + couponDiscount;
  const effectiveShipping = showShipping && shippingCompany !== 'بدون شحن' ? shippingCost : 0;
  const shippingAddedToCustomer = shippingPayer === 'customer' ? effectiveShipping : 0;
  const netTotal = Math.max(0, subtotal - totalDiscount + shippingAddedToCustomer);
  const appliedDeposit = Math.min(netTotal, Math.max(0, depositAmount));

  // Customer info is ONLY required if payment is آجل (deferred) OR partial deposit (< full total)
  const isPartialOrDeferred =
    paymentMethod === 'آجل' || (appliedDeposit > 0 && appliedDeposit < netTotal);

  const handleCheckout = () => {
    if (cart.length === 0) {
      showToast('السلة فارغة', 'أضف منتجاً واحداً على الأقل لإتمام البيع', 'warning');
      return;
    }

    if (isPartialOrDeferred) {
      if (customerMode === 'registered' && customerId === 'walkin') {
        showToast(
          'بيانات العميل مطلوبة للبيع الآجل',
          'اختر عميلاً مسجلاً أو أدخل اسم العميل ورقمه بالأسفل لأن المبلغ غير مدفوع بالكامل',
          'warning'
        );
        return;
      }
      if (customerMode === 'manual') {
        if (!manualName.trim() || !manualPhone.trim()) {
          showToast(
            'بيانات العميل مطلوبة',
            'اكتب اسم العميل ورقم هاتفه بالأسفل لحفظ المتبقي على حسابه',
            'warning'
          );
          return;
        }
        if (!isValidPhone(manualPhone, isInternational)) {
          showToast(
            'رقم الهاتف غير صحيح',
            isInternational ? 'أدخل رقم هاتف صحيح' : 'الرقم المصري يجب أن يتكون من 11 رقماً',
            'warning'
          );
          return;
        }
      }
    } else if (customerMode === 'manual' && manualPhone.trim() && !isValidPhone(manualPhone, isInternational)) {
      showToast(
        'رقم الهاتف غير صحيح',
        isInternational ? 'أدخل رقم هاتف صحيح' : 'الرقم المصري يجب أن يتكون من 11 رقماً',
        'warning'
      );
      return;
    }

    const formattedPhone = isInternational
      ? manualPhone.trim()
      : normalizeEgyptPhone(manualPhone) || manualPhone.trim();

    const customerInfo =
      customerMode === 'manual' && (manualName.trim() || formattedPhone)
        ? {
            name: manualName.trim() || 'عميل نقدي',
            phone: formattedPhone || '—',
          }
        : undefined;

    createOrder({
      customerId: customerMode === 'manual' && customerInfo ? 'manual' : customerId,
      customerInfo,
      saveAsNewCustomer: customerMode === 'manual' && Boolean(manualName.trim()) ? saveAsNewCustomer : false,
      items: cart,
      discount: totalDiscount,
      paymentMethod,
      source: 'POS',
      shippingCompany: showShipping ? shippingCompany : 'بدون شحن',
      trackingNumber: showShipping ? trackingNumber.trim() || undefined : undefined,
      shippingCost: effectiveShipping,
      shippingPayer,
      depositAmount: appliedDeposit,
      notes: showShipping
        ? `فاتورة كاشير مع شحن (${shippingCompany}) — وردية #104`
        : 'فاتورة كاشير سريعة — وردية #104',
    });
    setCart([]);
    setManualDiscount(0);
    setCouponCode('');
    setShowShipping(false);
    setTrackingNumber('');
    setShippingCost(0);
    setDepositAmount(0);
    setCustomerId('walkin');
    setCustomerMode('registered');
    setManualName('');
    setManualPhone('');
    setPaymentMethod('كاش');
  };

  // F10 Checkout & Ctrl+D Drawer hotkeys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F10') {
        e.preventDefault();
        handleCheckout();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        showToast('تم فتح درج النقدية (Cash Drawer)', 'تم تسجيل فتح يدوي للدرج بالوردية #104', 'info');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exact = products.find(
      (p) => p.barcode === q || p.sku.toLowerCase() === q || p.name.toLowerCase() === q
    );
    if (exact) {
      addToCart(exact);
      setSearch('');
      showToast('تمت الإضافة عبر الماسح', exact.name, 'info');
    } else if (filteredProducts.length === 1) {
      addToCart(filteredProducts[0]);
      setSearch('');
    }
  };

  return (
    <div className="space-y-space-md">
      {/* Top Shift Bar */}
      <div className="p-3.5 rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-headline-sm text-on-surface font-bold">كاشير نقطة البيع السريعة (POS)</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-primary-container/15 text-primary font-label-sm font-bold">
            وردية #104 • سارة منصور
          </span>
          <span className="hidden md:inline-block font-body-sm text-outline">
            اختصار الدفع السريع: <kbd className="px-1.5 py-0.5 rounded bg-surface-container font-mono">F10</kbd>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {heldCart ? (
            <button
              type="button"
              onClick={() => {
                setCart(heldCart);
                setHeldCart(null);
                showToast('تم استرجاع الفاتورة المعلقة', `${heldCart.length} أصناف`, 'info');
              }}
              className="h-9 px-3 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 font-label-sm font-bold flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-base">restore</span>
              <span>استرجاع المعلقة ({heldCart.length})</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                setHeldCart(cart);
                setCart([]);
                showToast('تم تعليق الفاتورة مؤقتاً', 'يمكنك استرجاعها في أي وقت', 'info');
              }}
              className="h-9 px-3 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm font-bold disabled:opacity-50"
            >
              تعليق الفاتورة
            </button>
          )}
          <button
            type="button"
            onClick={() => setCart([])}
            className="h-9 px-3 rounded-xl bg-error-container/50 hover:bg-error-container text-error font-label-sm font-bold"
          >
            إفراغ السلة
          </button>
        </div>
      </div>

      {/* Main Split Grid: Products (7 cols) + Sticky Cart (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-md items-start">
        {/* Products Catalog (Left visually in RTL is col-span-7 first) */}
        <div className="xl:col-span-7 space-y-space-md order-2 xl:order-1">
          <div className="p-4 rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl shadow-sm border border-outline-variant/20 space-y-3">
            <form onSubmit={handleBarcodeSubmit} className="relative">
              <span className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-primary text-xl">
                qr_code_scanner
              </span>
              <input
                ref={barcodeInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="امسح الباركود أو ابحث باسم الصنف أو الكود (SKU)... اضغط Enter للإضافة الفورية"
                className="w-full h-12 pr-11 pl-4 rounded-xl bg-surface-container-low text-on-surface placeholder:text-outline font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
              />
            </form>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl font-label-md whitespace-nowrap shrink-0 transition-all ${
                    categoryFilter === cat
                      ? 'bg-primary-container text-on-primary shadow-sm font-bold'
                      : 'bg-surface-container-low/80 text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-sm">
            {filteredProducts.map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => addToCart(prod)}
                className="group text-right flex flex-col justify-between p-3 rounded-2xl bg-surface-container-lowest/90 backdrop-blur-xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all border border-outline-variant/20"
              >
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-surface-container-low mb-2.5">
                  <SmartImage
                    src={prod.image}
                    alt={prod.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-md bg-surface-container-lowest/90 backdrop-blur-md font-label-sm shadow-xs flex items-center gap-1 tabular-nums ${
                      prod.stock === 0
                        ? 'text-error'
                        : prod.stock <= prod.minStock
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        prod.stock === 0
                          ? 'bg-error'
                          : prod.stock <= prod.minStock
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    />
                    {prod.stock > 0 ? `${prod.stock} متوفر` : 'نفد'}
                  </span>
                  <span className="absolute bottom-2 left-2 w-7 h-7 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shadow-sm">
                    <span className="material-symbols-outlined text-lg">add</span>
                  </span>
                </div>
                <div className="w-full">
                  <span className="font-label-sm text-outline block truncate">
                    {prod.category} • {prod.sku}
                  </span>
                  <h3 className="font-label-lg text-on-surface line-clamp-1 group-hover:text-primary transition-colors">
                    {prod.name}
                  </h3>
                  <div className="flex items-baseline justify-between mt-1 tabular-nums">
                    <span className="font-headline-sm text-primary font-extrabold">
                      {formatCurrency(prod.sellPrice)}
                    </span>
                    {prod.discountTag && (
                      <span className="font-label-sm text-emerald-600 bg-emerald-500/10 px-1.5 rounded">
                        {prod.discountTag}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Quick Dial Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActivePath('orders-sales')}
                className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-base">receipt</span>
                <span>استرجاع فاتورة سابقة</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  showToast('تم فتح درج النقدية (Ctrl+D)', 'الدرج مفتوح وجاهز للاستلام', 'info')
                }
                className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-base">price_change</span>
                <span>فتح الدرج اليدوي (Ctrl+D)</span>
              </button>
            </div>
            <span className="font-body-sm text-outline tabular-nums">
              الأصناف المعروضة: <strong className="text-on-surface">{filteredProducts.length} صنف</strong>
            </span>
          </div>
        </div>

        {/* Sticky Checkout Panel: Products & Payment FIRST (top), Optional Customer & Shipping BELOW */}
        <div className="xl:col-span-5 order-1 xl:order-2 xl:sticky xl:top-20">
          <div className="rounded-3xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-xl border border-outline-variant/30 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-xl">shopping_cart</span>
                <span className="font-headline-sm text-on-surface font-bold">سلة المبيعات الحالية</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-container/20 text-primary font-label-md font-bold tabular-nums">
                {cart.reduce((s, i) => s + i.qty, 0)} أصناف
              </span>
            </div>

            {/* 1. Cart Rows FIRST for maximum cashier speed */}
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="p-2.5 rounded-2xl bg-surface-container-low/70 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0">
                      <SmartImage src={item.image} alt={item.name} />
                    </div>
                    <div className="min-w-0">
                      <span className="font-label-md text-on-surface font-bold block truncate">
                        {item.name}
                      </span>
                      <span className="font-body-sm text-outline tabular-nums">
                        {formatCurrency(item.unitPrice)} × {item.qty}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, -1)}
                      className="w-7 h-7 rounded-lg bg-surface-container-lowest text-on-surface font-bold hover:bg-surface-container"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-mono font-bold tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, 1)}
                      className="w-7 h-7 rounded-lg bg-surface-container-lowest text-on-surface font-bold hover:bg-surface-container"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((x) => x.productId !== item.productId))}
                      className="p-1 text-outline hover:text-error"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="py-8 text-center text-outline font-body-sm">
                  السلة فارغة — اضغط على أي صنف لإضافته فوراً
                </div>
              )}
            </div>

            {/* 2. Discount & Coupon */}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="كوبون (ALADDIN10)"
                className="h-9 px-3 rounded-xl bg-surface-container-low text-on-surface font-mono text-xs focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={manualDiscount || ''}
                onChange={(e) => setManualDiscount(Math.max(0, Number(e.target.value) || 0))}
                placeholder="خصم نقدي (ج.م)"
                className="h-9 px-3 rounded-xl bg-surface-container-low text-on-surface font-mono text-xs tabular-nums focus:outline-none"
              />
            </div>

            {/* 3. Totals Breakdown (Net Prices — No VAT) */}
            <div className="p-3.5 rounded-2xl bg-surface-container-low/80 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-outline">المجموع الفرعي الصافي:</span>
                <span className="font-bold text-on-surface">{formatCurrency(subtotal)}</span>
              </div>
              {effectiveShipping > 0 && (
                <div className="flex justify-between">
                  <span className="text-outline">
                    الشحن ({shippingPayer === 'customer' ? 'على العميل' : 'على التاجر'}):
                  </span>
                  <span className="font-bold text-tertiary">
                    {shippingPayer === 'customer' ? `+${formatCurrency(effectiveShipping)}` : '0 ج.م (مجاني)'}
                  </span>
                </div>
              )}
              {totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>إجمالي الخصومات:</span>
                  <span>-{formatCurrency(totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-outline-variant/25 text-lg font-extrabold text-primary">
                <span>الإجمالي المطلوب:</span>
                <span>{formatCurrency(netTotal)}</span>
              </div>
              {appliedDeposit > 0 && (
                <div className="flex justify-between text-xs font-bold text-emerald-600 pt-1">
                  <span>المدفوع الآن ({formatCurrency(appliedDeposit)}):</span>
                  <span>المتبقي على العميل {formatCurrency(Math.max(0, netTotal - appliedDeposit))}</span>
                </div>
              )}
            </div>

            {/* 4. 5 Standardized Payment Methods */}
            <div className="grid grid-cols-5 gap-1.5">
              {(['كاش', 'إنستاباي', 'فودافون كاش', 'تحويل بنكي', 'آجل'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`py-2 px-1 rounded-xl font-label-sm text-center transition-all ${
                    paymentMethod === m
                      ? 'bg-primary-container text-on-primary font-bold shadow-sm'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Partial Payment / Deposit quick field when آجل */}
            {paymentMethod === 'آجل' && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25">
                <label className="font-label-sm text-amber-800 dark:text-amber-300 font-bold whitespace-nowrap">
                  مبلغ مدفوع مقدماً (اختياري):
                </label>
                <input
                  type="number"
                  min={0}
                  max={netTotal}
                  value={depositAmount || ''}
                  onChange={(e) => setDepositAmount(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0 ج.م"
                  className="flex-1 h-8 px-2.5 rounded-lg bg-surface-container-lowest text-on-surface font-mono font-bold text-xs tabular-nums focus:outline-none"
                />
              </div>
            )}

            {/* 5. Checkout CTA */}
            <button
              type="button"
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="w-full h-12 rounded-2xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-headline-sm font-bold shadow-[0_8px_20px_rgba(255,107,87,0.35)] hover:brightness-105 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
            >
              <span className="material-symbols-outlined text-xl">bolt</span>
              <span>إتمام الدفع وإصدار الفاتورة (F10)</span>
            </button>

            {/* 6. Customer Details BELOW (Optional for Cash, Required ONLY if Deferred / Partial Payment) */}
            <div
              className={`rounded-2xl p-3 border space-y-2.5 transition-all ${
                isPartialOrDeferred
                  ? 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/30'
                  : 'bg-surface-container-low/60 border-outline-variant/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-outline">person</span>
                  <span className="font-label-sm font-bold text-on-surface">
                    بيانات العميل {isPartialOrDeferred ? '(مطلوبة للدفع الآجل / الجزئي)' : '(اختياري)'}
                  </span>
                </div>
                <div className="flex items-center gap-1 bg-surface-container p-0.5 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => setCustomerMode('registered')}
                    className={`px-2 py-0.5 rounded-md font-bold ${
                      customerMode === 'registered'
                        ? 'bg-surface-container-lowest text-primary shadow-xs'
                        : 'text-outline'
                    }`}
                  >
                    عميل مسجل
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerMode('manual')}
                    className={`px-2 py-0.5 rounded-md font-bold ${
                      customerMode === 'manual'
                        ? 'bg-surface-container-lowest text-primary shadow-xs'
                        : 'text-outline'
                    }`}
                  >
                    إدخال سريع
                  </button>
                </div>
              </div>

              {customerMode === 'registered' ? (
                <div className="flex items-center gap-2">
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="flex-1 h-9 px-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-label-sm focus:outline-none"
                  >
                    <option value="walkin">عميل نقدي عام (بدون بيانات)</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.type}) — {c.phone}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => openModal({ type: 'add-customer' })}
                    title="إضافة عميل جديد"
                    className="w-9 h-9 rounded-xl bg-surface-container-lowest flex items-center justify-center text-primary shadow-xs hover:bg-primary-container hover:text-on-primary transition-all shrink-0"
                  >
                    <span className="material-symbols-outlined text-base">person_add</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder={isPartialOrDeferred ? 'اسم العميل *' : 'اسم العميل (اختياري)'}
                      className="h-9 px-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-body-sm focus:outline-none"
                    />
                    <PhoneField
                      compact
                      value={manualPhone}
                      onChange={setManualPhone}
                      isInternational={isInternational}
                      onToggleInternational={setIsInternational}
                      placeholder={isPartialOrDeferred ? 'رقم الهاتف *' : 'رقم الهاتف (اختياري)'}
                      inputClassName="h-9 px-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-mono text-xs focus:outline-none"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAsNewCustomer}
                      onChange={(e) => setSaveAsNewCustomer(e.target.checked)}
                      className="w-3.5 h-3.5 accent-emerald-600"
                    />
                    <span>حفظ بيانات العميل تلقائياً في دليل العملاء</span>
                  </label>
                </div>
              )}
            </div>

            {/* 7. Collapsible Shipping & Transport Panel BELOW */}
            <div className="rounded-2xl bg-surface-container-low/70 border border-outline-variant/20 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowShipping((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-right hover:bg-surface-container-low transition-colors"
              >
                <span className="flex items-center gap-2 font-label-md font-bold text-on-surface">
                  <span className="material-symbols-outlined text-lg text-tertiary">local_shipping</span>
                  <span>الشحن والنقل والعربون (اختياري)</span>
                  {showShipping && effectiveShipping > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-tertiary text-[11px]">
                      {shippingCompany}
                    </span>
                  )}
                </span>
                <span className="material-symbols-outlined text-lg text-outline">
                  {showShipping ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {showShipping && (
                <div className="px-3.5 pb-3.5 pt-1 space-y-2 border-t border-outline-variant/15">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={shippingCompany}
                      onChange={(e) => setShippingCompany(e.target.value as ShippingCompany)}
                      className="h-9 px-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-label-sm focus:outline-none"
                    >
                      <option value="أرجنت">أرجنت (Urgent)</option>
                      <option value="عربية ربع نقل">عربية ربع نقل</option>
                      <option value="عربية نص نقل">عربية نص نقل</option>
                      <option value="عربية جامبو">عربية جامبو</option>
                      <option value="أخرى">وسيلة نقل أخرى</option>
                    </select>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="رقم الشحنة (اختياري)"
                      className="h-9 px-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-mono text-xs focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={shippingCost || ''}
                      onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
                      placeholder="تكلفة الشحن"
                      className="h-9 px-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-mono text-xs tabular-nums focus:outline-none"
                    />
                    <select
                      value={shippingPayer}
                      onChange={(e) => setShippingPayer(e.target.value as ShippingPayer)}
                      className="h-9 px-2 rounded-xl bg-surface-container-lowest text-on-surface font-label-sm focus:outline-none"
                    >
                      <option value="customer">على العميل</option>
                      <option value="merchant">على التاجر</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={depositAmount || ''}
                      onChange={(e) => setDepositAmount(Math.max(0, Number(e.target.value) || 0))}
                      placeholder="عربون مقدم"
                      className="h-9 px-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-mono text-xs tabular-nums focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

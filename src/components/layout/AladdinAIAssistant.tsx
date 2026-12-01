import React, { useState, useRef, useEffect } from 'react';
import { useERP } from '../../context/ERPContext';
import { formatCurrency } from '../../utils/format';
import { calculateFinancialMetrics } from '../../utils/accounting';
import { EGYPTIAN_GOVERNORATES } from '../../utils/egypt';
import { AIPrefillAction } from '../../types/erp';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  time: string;
}

const QUICK_PROMPTS = [
  'اعمل أوردر باسم محمد أحمد 01012345678 الجيزة شارع الهرم 30 قطعة سعر 150 والشحن أرجنت 80',
  'سجل مصروف صيانة كهرباء 1500 جنيه كاش',
  'ما هي الأصناف الحرجة التي أوشكت على النفاد وتحتاج طلب توريد؟',
  'حلل لي وضع السيولة الحالية في الخزينة وأبرز المديونيات.',
];

export const AladdinAIAssistant: React.FC = () => {
  const {
    isAiOpen,
    setIsAiOpen,
    canUseAI,
    executeAIPrefill,
    products,
    orders,
    customers,
    suppliers,
    expenses,
    recurringRules,
    treasuryAccounts,
  } = useERP();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'ai-welcome',
      role: 'assistant',
      text: 'مرحباً بك في مساعد علاء الدين الذكي! يمكنك سؤالي عن المبيعات والأرباح، أو كتابة أي معاملة (مثل: "اعمل أوردر باسم فلان..." أو "سجل مصروف...") وسأفتح لك النموذج معبأً بالكامل للمراجعة والتأكيد.',
      time: 'الآن',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isAiOpen]);

  if (!canUseAI) return null;

  const buildErpContextSnapshot = () => {
    const totalLiquidity = treasuryAccounts.reduce((s, a) => s + a.balance, 0);
    const metrics = calculateFinancialMetrics(orders, products, expenses, recurringRules);
    const lowStock = products
      .filter((p) => p.stock <= p.minStock)
      .map((p) => ({ id: p.id, name: p.name, sku: p.sku, stock: p.stock, minStock: p.minStock, supplier: p.supplierName }));

    return {
      summary: {
        totalLiquidityEGP: totalLiquidity,
        ordersCount: orders.length,
        fulfilledOrdersCount: metrics.fulfilledOrdersCount,
        confirmedMerchandiseSalesEGP: metrics.itemsSales,
        realCogsEGP: metrics.realCogs,
        grossProfitEGP: metrics.grossProfit,
        operatingExpensesEGP: metrics.operatingExpenses,
        netProfitEGP: metrics.netProfit,
        pendingShippingDepositsEGP: metrics.pendingShippingDeposits,
        receivablesFromCustomersEGP: customers.reduce((s, c) => s + c.balance, 0),
        payablesToSuppliersEGP: suppliers.reduce((s, sup) => s + sup.balance, 0),
      },
      treasuryAccounts: treasuryAccounts.map((a) => ({ id: a.id, name: a.shortName, balance: a.balance })),
      lowStockProducts: lowStock,
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        sellPrice: p.sellPrice,
        costPrice: p.costPrice,
        stock: p.stock,
        supplierId: p.supplierId,
      })),
      customers: customers.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        governorate: c.governorate,
        address: c.address,
        balance: c.balance,
      })),
      suppliers: suppliers.map((s) => ({
        id: s.id,
        name: s.name,
        phone: s.phone,
        balance: s.balance,
      })),
      governorates: EGYPTIAN_GOVERNORATES,
      recurringMonthlyObligations: recurringRules.filter((r) => r.isActive),
      shippingOrdersCount: orders.filter((o) => o.status === 'قيد الشحن').length,
    };
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const nowLabel = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed, time: nowLabel },
    ]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          context: buildErpContextSnapshot(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'error',
            text: data?.message || 'تعذر الاتصال بخدمة علاء الدين الذكية حالياً.',
            time: nowLabel,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            time: nowLabel,
          },
        ]);
        if (data.action && typeof data.action === 'object' && data.action.type) {
          executeAIPrefill(data.action as AIPrefillAction);
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'error',
          text: 'تعذر الوصول إلى الخادم. يرجى التحقق من اتصال الشبكة وإعادة المحاولة.',
          time: nowLabel,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const totalLiquidity = treasuryAccounts.reduce((s, a) => s + a.balance, 0);
  const lowCount = products.filter((p) => p.stock <= p.minStock).length;

  return (
    <>
      {/* Floating Launcher Button matching Stitch HTML */}
      <div className="fixed bottom-6 left-6 z-40 no-print">
        <button
          type="button"
          onClick={() => setIsAiOpen(!isAiOpen)}
          className="group relative flex items-center gap-2 pl-4 pr-3 py-2.5 rounded-full bg-primary-container text-on-primary shadow-[0_8px_20px_rgba(255,107,87,0.4)] hover:shadow-[0_12px_28px_rgba(255,107,87,0.5)] hover:scale-105 transition-all"
        >
          <span className="material-symbols-outlined text-2xl">auto_awesome</span>
          <span className="font-label-lg whitespace-nowrap">مساعد علاء الدين الذكي</span>
        </button>
      </div>

      {/* Interactive AI Assistant Glass Drawer */}
      {isAiOpen && (
        <div className="fixed bottom-20 left-4 sm:left-6 z-50 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[78vh] flex flex-col rounded-3xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(19,27,46,0.3)] border border-outline-variant/30 overflow-hidden no-print">
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-l from-primary-container to-secondary-container text-on-primary flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <span className="material-symbols-outlined text-xl">auto_awesome</span>
              </div>
              <div>
                <h3 className="font-headline-sm text-base font-bold leading-tight">مساعد علاء الدين الذكي</h3>
                <span className="font-label-sm text-white/85 block">تحليل مالي + إدخال وتجهيز نماذج ذكي</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAiOpen(false)}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              aria-label="إغلاق المساعد"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          {/* Live Context Ribbon */}
          <div className="px-4 py-2 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between text-xs">
            <span className="text-on-surface-variant">
              السيولة: <strong className="text-on-surface tabular-nums">{formatCurrency(totalLiquidity)}</strong>
            </span>
            <span className="text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
              نواقص المخزون: {lowCount} أصناف
            </span>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[240px]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 font-body-md leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-primary-container text-on-primary rounded-tr-sm'
                      : m.role === 'error'
                      ? 'bg-error-container text-on-error-container rounded-tl-sm'
                      : 'bg-surface-container text-on-surface rounded-tl-sm'
                  }`}
                >
                  {m.text}
                </div>
                <span className="text-[10px] text-outline mt-1 px-1">{m.time}</span>
              </div>
            ))}
            {loading && (
              <div className="flex items-end flex-col">
                <div className="rounded-2xl px-4 py-2.5 bg-surface-container text-on-surface-variant flex items-center gap-2 font-body-sm">
                  <span className="material-symbols-outlined text-base animate-spin text-primary">
                    progress_activity
                  </span>
                  <span>جارٍ قراءة السجلات المالية وتحليل البيانات...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 border-t border-outline-variant/20 flex gap-1.5 overflow-x-auto no-scrollbar bg-surface-container-low/40">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendPrompt(q)}
                className="px-2.5 py-1 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-label-sm whitespace-nowrap shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 bg-surface-container-lowest border-t border-outline-variant/20 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اسأل عن الأرباح، المخزون، أو المديونيات..."
              className="flex-1 h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface placeholder:text-outline font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/40"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-[42px] px-4 rounded-xl bg-primary-container text-on-primary font-label-md disabled:opacity-50 flex items-center justify-center shrink-0 hover:brightness-105 transition-all"
              aria-label="إرسال"
            >
              <span className="material-symbols-outlined text-lg">send</span>
            </button>
          </form>
        </div>
      )}
    </>
  );
};

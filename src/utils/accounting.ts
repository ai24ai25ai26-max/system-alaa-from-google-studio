import { Expense, Order, Product, RecurringExpenseRule } from '../types/erp';
import { getOrderPaidAmount, getTodayIsoDate } from './format';

export interface FinancialMetrics {
  fulfilledOrdersCount: number;
  itemsSales: number;
  realCogs: number;
  merchantShippingExpenses: number;
  grossProfit: number;
  recordedExpenses: number;
  unrecordedRecurringExpenses: number;
  operatingExpenses: number;
  retainedDeposits: number;
  netProfit: number;
  pendingShippingDeposits: number;
  pendingDepositsOrdersCount: number;
}

export function isPendingDepositStatus(status: Order['status']): boolean {
  return (
    status === 'قيد الشحن' ||
    status === 'قيد الانتظار' ||
    status === 'قيد التجهيز' ||
    status === 'آجل'
  );
}

export function calculateFinancialMetrics(
  orders: Order[],
  products: Product[],
  expenses: Expense[],
  recurringRules: RecurringExpenseRule[]
): FinancialMetrics {
  const productCostById = new Map(products.map((p) => [p.id, p.costPrice]));

  // Fulfilled Orders Only: Only orders with status === 'مكتمل' count towards confirmed merchandise sales and COGS
  const fulfilledOrders = orders.filter((o) => o.status === 'مكتمل');

  let itemsSales = 0;
  let realCogs = 0;
  let merchantShippingExpenses = 0;

  for (const ord of fulfilledOrders) {
    for (const item of ord.items) {
      const qty = Math.max(0, item.qty);
      itemsSales += item.unitPrice * qty;
      const unitCost =
        typeof item.costPrice === 'number' && Number.isFinite(item.costPrice) && item.costPrice > 0
          ? item.costPrice
          : (productCostById.get(item.productId) ?? 0);
      realCogs += unitCost * qty;
    }

    if (ord.shippingPayer === 'merchant') {
      merchantShippingExpenses += Math.max(0, ord.shippingCost ?? 0);
    }
    if (ord.extraExpensesPayer === 'merchant') {
      merchantShippingExpenses += Math.max(0, ord.extraExpenses ?? 0);
    }
  }

  const grossProfit = itemsSales - realCogs - merchantShippingExpenses;

  // Operating Expenses (including active recurring rules not yet materialized into expenses for their active cycle)
  const recordedExpenses = expenses.reduce((sum, e) => sum + Math.max(0, e.amount), 0);
  const currentMonth = getTodayIsoDate().slice(0, 7);
  const unrecordedRecurringExpenses = recurringRules.reduce((sum, rule) => {
    if (!rule.isActive) return sum;
    const targetMonth = rule.lastGeneratedMonth || currentMonth;
    const alreadyInExpenses = expenses.some(
      (e) =>
        e.recurringRuleId === rule.id &&
        (!e.date || e.date.slice(0, 7) === targetMonth || e.date.slice(0, 7) === currentMonth)
    );
    return alreadyInExpenses ? sum : sum + Math.max(0, rule.baseAmount);
  }, 0);

  const operatingExpenses = recordedExpenses + unrecordedRecurringExpenses;

  // Retained shipping deposits on cancelled / returned orders
  const retainedDeposits = orders
    .filter((o) => o.status === 'ملغي' || o.status === 'مرتجع شحن')
    .reduce((sum, o) => {
      const retained = Math.max(0, o.paidAmount ?? o.depositAmount ?? 0);
      return sum + retained;
    }, 0);

  const netProfit = grossProfit - operatingExpenses + retainedDeposits;

  // Isolated deposits on pending / in-transit orders (NOT counted in merchandise sales until 'مكتمل')
  const pendingOrders = orders.filter((o) => isPendingDepositStatus(o.status));
  const pendingShippingDeposits = pendingOrders.reduce(
    (sum, o) => sum + getOrderPaidAmount(o),
    0
  );
  const pendingDepositsOrdersCount = pendingOrders.filter((o) => getOrderPaidAmount(o) > 0).length;

  return {
    fulfilledOrdersCount: fulfilledOrders.length,
    itemsSales,
    realCogs,
    merchantShippingExpenses,
    grossProfit,
    recordedExpenses,
    unrecordedRecurringExpenses,
    operatingExpenses,
    retainedDeposits,
    netProfit,
    pendingShippingDeposits,
    pendingDepositsOrdersCount,
  };
}

import React, { useState } from 'react';
import { ERPProvider, useERP } from './context/ERPContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { AladdinAIAssistant } from './components/layout/AladdinAIAssistant';
import { CommandSearchModal } from './components/layout/CommandSearchModal';
import { ToastContainer } from './components/common/ToastContainer';
import { OrderDetailModal, OrderModal } from './components/modals/OrderModal';
import { StatementModal } from './components/modals/StatementModal';
import { PaymentModal } from './components/modals/PaymentModal';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { TransferModal } from './components/modals/TransferModal';
import { AddUserModal } from './components/modals/AddUserModal';
import {
  AddProductModal,
  BarcodeBatchModal,
  StockAuditModal,
} from './components/modals/InventoryModals';
import {
  AddCustomerModal,
  AddSupplierModal,
  SupplierReturnModal,
  SupplyOrderModal,
} from './components/modals/PartyModals';
import { DashboardView } from './views/DashboardView';
import { SalesOrdersView } from './views/SalesOrdersView';
import { POSView } from './views/POSView';
import { InventoryView } from './views/InventoryView';
import { CustomersView } from './views/CustomersView';
import { SuppliersView } from './views/SuppliersView';
import { ExpensesView } from './views/ExpensesView';
import { TreasuryView } from './views/TreasuryView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';

const ERPShell: React.FC = () => {
  const { activePath, modal } = useERP();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const renderView = () => {
    switch (activePath) {
      case 'dashboard':
        return <DashboardView />;
      case 'orders-sales':
        return <SalesOrdersView />;
      case 'pos-cashier':
        return <POSView />;
      case 'inventory':
        return <InventoryView />;
      case 'customers':
        return <CustomersView />;
      case 'suppliers':
        return <SuppliersView />;
      case 'expenses':
        return <ExpensesView />;
      case 'treasury':
        return <TreasuryView />;
      case 'reports':
        return <ReportsView />;
      case 'user-management':
        return <SettingsView initialTab="users" />;
      case 'settings':
        return <SettingsView initialTab="company" />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface relative overflow-x-hidden">
      {/* Ambient Warm Decorative Glow Orbs */}
      <div className="fixed top-[-120px] left-[-120px] w-[420px] h-[420px] rounded-full bg-primary-container/10 blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-[-120px] right-40 w-[480px] h-[480px] rounded-full bg-tertiary-container/10 blur-3xl pointer-events-none -z-10" />

      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="lg:pr-72 min-h-screen flex flex-col">
        <TopBar onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="w-full pt-20 px-4 sm:px-6 lg:px-margin pb-space-xl flex-1">
          {renderView()}
        </main>
      </div>

      {/* Global Interactive Overlays & Modals */}
      <AladdinAIAssistant />
      <CommandSearchModal />
      <ToastContainer />
      {modal.type === 'order' && <OrderModal />}
      {modal.type === 'order-detail' && <OrderDetailModal />}
      {modal.type === 'statement' && <StatementModal />}
      {modal.type === 'payment' && <PaymentModal />}
      {modal.type === 'expense' && <AddExpenseModal />}
      {modal.type === 'transfer' && <TransferModal />}
      {modal.type === 'user' && <AddUserModal />}
      {modal.type === 'product' && <AddProductModal />}
      {modal.type === 'stock-audit' && <StockAuditModal />}
      {modal.type === 'barcode-batch' && <BarcodeBatchModal />}
      {modal.type === 'add-customer' && <AddCustomerModal />}
      {modal.type === 'add-supplier' && <AddSupplierModal />}
      {modal.type === 'supply-order' && <SupplyOrderModal />}
      {modal.type === 'supplier-return' && <SupplierReturnModal />}
    </div>
  );
};

export default function App() {
  return (
    <ERPProvider>
      <ERPShell />
    </ERPProvider>
  );
}

import React, { useState, useEffect } from 'react';
import { useERP } from '../context/ERPContext';
import { ROLE_PRESETS } from '../data/seedData';
import { RoleId } from '../types/erp';
import { parseAndNormalizeBackup, ParsedBackupResult } from '../utils/backupJson';

type SettingsTab = 'users' | 'rbac' | 'company' | 'backups' | 'notifications';

export const SettingsView: React.FC<{ initialTab?: SettingsTab }> = ({ initialTab = 'users' }) => {
  const {
    users,
    currentUser,
    switchCurrentUser,
    settings,
    orders,
    customers,
    products,
    suppliers,
    expenses,
    openModal,
    toggleUserStatus,
    updateSettings,
    resetDemoData,
    exportJsonBackup,
    importJsonBackup,
    showToast,
    supabaseConfigured,
    supabaseUserEmail,
    isSupabaseSyncing,
    signInSupabase,
    signUpSupabase,
    signOutSupabase,
    pullFromSupabase,
    pushAllToSupabase,
  } = useERP();

  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [inspectRole, setInspectRole] = useState<RoleId>('cashier');
  const [formSettings, setFormSettings] = useState(settings);
  const [pendingBackupText, setPendingBackupText] = useState<string>('');
  const [pendingBackupFileName, setPendingBackupFileName] = useState<string>('');
  const [pendingBackupPreview, setPendingBackupPreview] = useState<ParsedBackupResult | null>(null);
  const [importError, setImportError] = useState<string>('');
  const [sbEmail, setSbEmail] = useState('');
  const [sbPassword, setSbPassword] = useState('');
  const [sbBusy, setSbBusy] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  const activeUsersCount = users.filter((u) => u.status === 'active').length;
  const twoFaCount = users.filter((u) => u.require2FA).length;

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface">
            {tab === 'users' || tab === 'rbac'
              ? 'إدارة المستخدمين ومصفوفة الصلاحيات'
              : 'إعدادات النظام والأمان المتقدمة'}
          </h1>
          <p className="font-body-md text-on-surface-variant">
            التحكم في حسابات الموظفين، أدوار الوصول (RBAC)، بيانات النشاط التجاري، والنسخ الاحتياطي السحابي
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={resetDemoData}
            className="h-[42px] px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-md shadow-sm border border-outline-variant/25 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg text-outline">restart_alt</span>
            <span>استعادة البيانات</span>
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: 'user' })}
            className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-1.5 hover:brightness-105"
          >
            <span className="material-symbols-outlined text-lg">person_add</span>
            <span>إضافة مستخدم جديد</span>
          </button>
        </div>
      </div>

      {/* 4 Security KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter tabular-nums">
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">إجمالي حسابات الفريق</span>
          <span className="font-headline-md font-extrabold text-on-surface mt-1 block">
            {users.length} مستخدم ({activeUsersCount} نشط)
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">حسابات مفعّلة بـ 2FA</span>
          <span className="font-headline-md font-extrabold text-tertiary mt-1 block">
            {twoFaCount} من {users.length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">النسخ الاحتياطي السحابي</span>
          <span className="font-headline-md font-extrabold text-emerald-600 mt-1 block">
            {settings.autoDailyBackup ? 'تلقائي يومياً' : 'يدوي فقط'}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest/85 shadow-sm border border-outline-variant/20">
          <span className="font-label-sm text-outline block">العملة المعتمدة والتسعير</span>
          <span className="font-headline-md font-extrabold text-primary mt-1 block">
            {settings.currency} • صافي
          </span>
        </div>
      </div>

      {/* 5 Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'users', label: 'فريق العمل والمستخدمون', icon: 'manage_accounts' },
          { id: 'rbac', label: 'مصفوفة الصلاحيات (RBAC)', icon: 'admin_panel_settings' },
          { id: 'company', label: 'بيانات المنشأة والعملة', icon: 'business' },
          { id: 'backups', label: 'النسخ الاحتياطي واستيراد JSON', icon: 'cloud_done' },
          { id: 'notifications', label: 'إشعارات واتساب والتقارير', icon: 'notifications_active' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as SettingsTab)}
            className={`px-4 py-2.5 rounded-xl font-label-md flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
              tab === t.id
                ? 'bg-primary-container text-on-primary font-bold shadow-sm'
                : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-lg">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Users Table */}
      {tab === 'users' && (
        <div className="rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-surface-container-low text-outline font-label-sm">
                <tr>
                  <th className="p-3.5">الموظف</th>
                  <th className="p-3.5">الدور الوظيفي</th>
                  <th className="p-3.5">الفرع / المخزن</th>
                  <th className="p-3.5">صلاحية الخزينة</th>
                  <th className="p-3.5">آخر نشاط</th>
                  <th className="p-3.5">الحالة</th>
                  <th className="p-3.5 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15">
                {users.map((u) => {
                  const isCurrent = u.id === currentUser.id;
                  const hasAi = u.status === 'active' && Boolean(u.permissions?.ai_assistant);
                  return (
                    <tr key={u.id} className={`hover:bg-surface-container-low/50 ${isCurrent ? 'bg-primary-container/5' : ''}`}>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-label-md font-bold text-on-surface">{u.name}</span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary text-[10px] font-bold">
                              الجلسة النشطة
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs text-outline block">{u.email}</span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-primary-container/10 text-primary font-label-sm font-bold">
                            {u.roleLabel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              hasAi
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-surface-container text-outline'
                            }`}
                          >
                            {hasAi ? 'AI متاح' : 'بدون AI'}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 text-xs text-on-surface-variant">{u.branch}</td>
                      <td className="p-3.5 text-xs text-on-surface-variant">{u.treasuryAccess}</td>
                      <td className="p-3.5 text-xs text-outline">{u.lastActive}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label-sm font-bold ${
                            u.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-error-container text-error'
                          }`}
                        >
                          {u.status === 'active' ? 'نشط' : 'موقوف'}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="inline-flex flex-wrap items-center justify-center gap-1">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => switchCurrentUser(u.id)}
                              className="px-2.5 py-1 rounded-lg bg-tertiary-fixed/50 hover:bg-tertiary hover:text-white text-tertiary font-label-sm font-bold transition-colors"
                            >
                              دخول بالحساب
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openModal({ type: 'user', editUser: u })}
                            className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm font-bold"
                          >
                            تعديل الصلاحيات
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id)}
                            className={`px-2.5 py-1 rounded-lg font-label-sm font-bold ${
                              u.status === 'active'
                                ? 'bg-error-container/60 text-error'
                                : 'bg-emerald-500/15 text-emerald-700'
                            }`}
                          >
                            {u.status === 'active' ? 'تعطيل' : 'تفعيل'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: RBAC Matrix Inspector */}
      {tab === 'rbac' && (
        <div className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold">صلاحيات الأدوار الوظيفية</h2>
              <p className="font-body-sm text-outline">اختر دوراً وظيفياً لمراجعة الصلاحيات المتاحة له في النظام</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(ROLE_PRESETS) as RoleId[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setInspectRole(r)}
                  className={`px-3 py-1.5 rounded-xl font-label-sm font-bold ${
                    inspectRole === r
                      ? 'bg-primary-container text-on-primary'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                >
                  {ROLE_PRESETS[r].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Object.entries(ROLE_PRESETS[inspectRole].permissions).map(([key, allowed]) => (
              <div
                key={key}
                className={`p-3 rounded-xl flex items-center justify-between ${
                  allowed
                    ? 'bg-emerald-500/10 border border-emerald-500/20'
                    : 'bg-surface-container-low opacity-75'
                }`}
              >
                <span className="font-mono text-xs text-on-surface">{key}</span>
                <span
                  className={`material-symbols-outlined text-lg ${
                    allowed ? 'text-emerald-600' : 'text-outline'
                  }`}
                >
                  {allowed ? 'check_circle' : 'block'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Company Profile */}
      {tab === 'company' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateSettings({ ...formSettings, currency: 'ج.م (EGP)' });
          }}
          className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline-sm text-on-surface font-bold">بيانات المنشأة التجارية والعملة</h2>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-label-sm font-bold">
              العملة المعتمدة: ج.م (EGP) — أسعار صافية
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">اسم النشاط التجاري</label>
              <input
                type="text"
                value={formSettings.companyName}
                onChange={(e) => setFormSettings({ ...formSettings, companyName: e.target.value })}
                className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">السجل التجاري</label>
              <input
                type="text"
                value={formSettings.commercialRegister}
                onChange={(e) => setFormSettings({ ...formSettings, commercialRegister: e.target.value })}
                className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-mono"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">رقم الهاتف الرسمي</label>
              <input
                type="text"
                value={formSettings.phone}
                onChange={(e) => setFormSettings({ ...formSettings, phone: e.target.value })}
                className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface font-mono"
              />
            </div>
            <div>
              <label className="font-label-sm text-on-surface font-semibold block mb-1">العنوان الرئيسي</label>
              <input
                type="text"
                value={formSettings.address}
                onChange={(e) => setFormSettings({ ...formSettings, address: e.target.value })}
                className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface"
              />
            </div>
          </div>
          <div>
            <label className="font-label-sm text-on-surface font-semibold block mb-1">تذييل الفواتير الحرارية (POS)</label>
            <input
              type="text"
              value={formSettings.receiptFooter}
              onChange={(e) => setFormSettings({ ...formSettings, receiptFooter: e.target.value })}
              className="w-full h-[42px] px-3.5 rounded-xl bg-surface-container-low text-on-surface"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-[42px] px-6 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md"
            >
              حفظ بيانات المنشأة
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: Supabase Cloud Sync, JSON Backups & Smart Legacy Importer */}
      {tab === 'backups' && (
        <div className="space-y-4">
          {/* Supabase Cloud Database Card */}
          <div className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-4">
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-600">database</span>
                <span>مزامنة قاعدة بيانات Supabase (PostgreSQL)</span>
              </h2>
              <p className="font-body-sm text-outline">
                ملفات السكيمة جاهزة في <span className="font-mono">supabase/schema.sql</span> و{' '}
                <span className="font-mono">supabase/seed.sql</span> للربط المباشر مع مشروعك على supabase.com
              </p>
            </div>

            {!supabaseConfigured ? (
              <div className="p-4 rounded-xl bg-surface-container-low/80 border border-outline-variant/20 text-sm text-on-surface-variant space-y-1.5 leading-relaxed">
                <p className="font-bold text-on-surface">خطوات التفعيل على supabase.com:</p>
                <p>1. أنشئ مشروعاً على <span className="font-mono">supabase.com</span> وشغّل محتوى <span className="font-mono">supabase/schema.sql</span> داخل SQL Editor.</p>
                <p>2. أضف <span className="font-mono">VITE_SUPABASE_URL</span> و <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> في متغيرات البيئة (Environment / Secrets) ثم أعد تشغيل التطبيق.</p>
              </div>
            ) : !supabaseUserEmail ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!sbEmail.trim() || !sbPassword) return;
                  setSbBusy(true);
                  await signInSupabase(sbEmail, sbPassword);
                  setSbBusy(false);
                }}
                className="p-4 rounded-xl bg-surface-container-low/80 border border-outline-variant/20 space-y-3"
              >
                <p className="font-label-md font-bold text-on-surface">
                  سجل الدخول بحساب Supabase لتفعيل المزامنة التلقائية
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    required
                    placeholder="البريد الإلكتروني (Supabase Auth)"
                    value={sbEmail}
                    onChange={(e) => setSbEmail(e.target.value)}
                    className="h-[42px] px-3.5 rounded-xl bg-surface-container-lowest text-on-surface border border-outline-variant/25 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="كلمة المرور"
                    value={sbPassword}
                    onChange={(e) => setSbPassword(e.target.value)}
                    className="h-[42px] px-3.5 rounded-xl bg-surface-container-lowest text-on-surface border border-outline-variant/25 text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={sbBusy}
                    className="h-10 px-5 rounded-xl bg-primary-container text-on-primary font-label-sm font-bold shadow-sm disabled:opacity-60"
                  >
                    {sbBusy ? 'جاري الدخول...' : 'تسجيل الدخول'}
                  </button>
                  <button
                    type="button"
                    disabled={sbBusy}
                    onClick={async () => {
                      if (!sbEmail.trim() || !sbPassword) return;
                      setSbBusy(true);
                      await signUpSupabase(sbEmail, sbPassword);
                      setSbBusy(false);
                    }}
                    className="h-10 px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-sm font-bold disabled:opacity-60"
                  >
                    إنشاء حساب جديد
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-label-sm text-outline block">الحساب السحابي النشط</span>
                  <span className="font-mono text-sm font-bold text-on-surface">{supabaseUserEmail}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSupabaseSyncing}
                    onClick={pullFromSupabase}
                    className="h-10 px-4 rounded-xl bg-surface-container-lowest text-on-surface font-label-sm font-bold border border-outline-variant/25 hover:bg-surface-container disabled:opacity-60"
                  >
                    {isSupabaseSyncing ? 'جاري المزامنة...' : 'سحب من Supabase'}
                  </button>
                  <button
                    type="button"
                    disabled={isSupabaseSyncing}
                    onClick={pushAllToSupabase}
                    className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-label-sm font-bold shadow-sm disabled:opacity-60"
                  >
                    رفع البيانات الحالية إلى Supabase
                  </button>
                  <button
                    type="button"
                    onClick={signOutSupabase}
                    className="h-10 px-3.5 rounded-xl bg-error-container/60 text-error font-label-sm font-bold"
                  >
                    تسجيل الخروج
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-headline-sm text-on-surface font-bold">
                  تصدير نسخة احتياطية كاملة (JSON Backup)
                </h2>
                <p className="font-body-sm text-outline">
                  تنزيل قاعدة البيانات الكاملة بصيغة <span className="font-mono">aladdin-erp v2.0</span> شاملة الأصناف، الطلبات، العملاء، الموردين، المصروفات، والخزينة
                </p>
              </div>
              <button
                type="button"
                onClick={exportJsonBackup}
                className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md flex items-center gap-2 hover:brightness-105"
              >
                <span className="material-symbols-outlined text-lg">download</span>
                <span>تصدير نسخة احتياطية (JSON)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums text-xs">
              <div className="p-3 rounded-xl bg-surface-container-low">
                <span className="text-outline block">الأصناف</span>
                <span className="font-bold text-on-surface text-sm">{products.length} منتج</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low">
                <span className="text-outline block">الطلبات والفواتير</span>
                <span className="font-bold text-on-surface text-sm">{orders.length} طلب</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low">
                <span className="text-outline block">العملاء</span>
                <span className="font-bold text-on-surface text-sm">{customers.length} عميل</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low">
                <span className="text-outline block">الموردون</span>
                <span className="font-bold text-on-surface text-sm">{suppliers.length} مورد</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low">
                <span className="text-outline block">المصروفات</span>
                <span className="font-bold text-on-surface text-sm">{expenses.length} مصروف</span>
              </div>
            </div>

            <label className="p-4 rounded-xl bg-surface-container-low flex items-center justify-between cursor-pointer">
              <span className="font-label-md font-bold text-on-surface">
                تفعيل النسخ الاحتياطي التلقائي يومياً الساعة {settings.backupTime}
              </span>
              <input
                type="checkbox"
                checked={settings.autoDailyBackup}
                onChange={(e) => updateSettings({ autoDailyBackup: e.target.checked })}
                className="w-5 h-5 accent-primary-container"
              />
            </label>
          </div>

          <div className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline-sm text-on-surface font-bold">
                  استيراد ذكي للنسخ الاحتياطية وملفات النظام القديم (Smart JSON Importer)
                </h2>
                <p className="font-body-sm text-outline">
                  يدعم استيراد ملفات <span className="font-mono">aladdin_backup_*.json</span> وملفات النظام القديم تلقائياً وتحويل <span className="font-mono">cart/items</span> وبيانات العملاء بأمان
                </p>
              </div>
              <label className="h-[42px] px-5 rounded-xl bg-tertiary-fixed hover:bg-tertiary hover:text-white text-tertiary font-label-md font-bold flex items-center gap-2 cursor-pointer transition-colors">
                <span className="material-symbols-outlined text-lg">upload_file</span>
                <span>اختيار ملف JSON للاستيراد</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setImportError('');
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        const text = String(reader.result ?? '');
                        const preview = parseAndNormalizeBackup(text, settings);
                        setPendingBackupText(text);
                        setPendingBackupFileName(file.name);
                        setPendingBackupPreview(preview);
                      } catch (err) {
                        setPendingBackupText('');
                        setPendingBackupPreview(null);
                        setImportError(
                          err instanceof Error ? err.message : 'تعذر قراءة ملف JSON — تأكد من سلامة التنسيق'
                        );
                        showToast('فشل قراءة ملف النسخة الاحتياطية', 'تأكد من اختيار ملف JSON صالح', 'error');
                      }
                    };
                    reader.readAsText(file, 'utf-8');
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {importError && (
              <div className="p-3.5 rounded-xl bg-error-container/60 text-error font-label-md">
                {importError}
              </div>
            )}

            {pendingBackupPreview && (
              <div className="p-4 rounded-xl bg-surface-container-low/80 border border-outline-variant/25 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600">task_alt</span>
                    <span className="font-label-lg font-bold text-on-surface">
                      جاهز للاستيراد: {pendingBackupFileName}
                    </span>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full font-label-sm font-bold ${
                      pendingBackupPreview.detectedFormat === 'v2'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {pendingBackupPreview.detectedFormat === 'v2'
                      ? 'تنسيق Aladdin ERP v2.0'
                      : 'ملف نظام قديم (تمت المواءمة تلقائياً)'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs tabular-nums">
                  <div className="p-2.5 rounded-lg bg-surface-container-lowest">
                    <span className="text-outline block">المنتجات</span>
                    <span className="font-bold text-primary text-sm">
                      {pendingBackupPreview.summary.productsCount} منتج
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-lowest">
                    <span className="text-outline block">الطلبات</span>
                    <span className="font-bold text-primary text-sm">
                      {pendingBackupPreview.summary.ordersCount} طلب
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-lowest">
                    <span className="text-outline block">العملاء</span>
                    <span className="font-bold text-primary text-sm">
                      {pendingBackupPreview.summary.customersCount} عميل
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-lowest">
                    <span className="text-outline block">الموردون</span>
                    <span className="font-bold text-primary text-sm">
                      {pendingBackupPreview.summary.suppliersCount} مورد
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-lowest">
                    <span className="text-outline block">المصروفات</span>
                    <span className="font-bold text-primary text-sm">
                      {pendingBackupPreview.summary.expensesCount} مصروف
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingBackupPreview(null);
                      setPendingBackupText('');
                      setPendingBackupFileName('');
                    }}
                    className="h-10 px-4 rounded-xl bg-surface-container text-on-surface font-label-sm font-bold"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      importJsonBackup(pendingBackupText, 'merge');
                      setPendingBackupPreview(null);
                      setPendingBackupText('');
                      setPendingBackupFileName('');
                    }}
                    className="h-10 px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-sm font-bold"
                  >
                    دمج مع البيانات الحالية
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      importJsonBackup(pendingBackupText, 'replace');
                      setPendingBackupPreview(null);
                      setPendingBackupText('');
                      setPendingBackupFileName('');
                    }}
                    className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-label-sm font-bold shadow-sm"
                  >
                    استيراد واستبدال قاعدة البيانات
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Notifications */}
      {tab === 'notifications' && (
        <div className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-4">
          <h2 className="font-headline-sm text-on-surface font-bold">إعدادات روابط WhatsApp السريعة</h2>
          <label className="p-4 rounded-xl bg-surface-container-low flex items-center justify-between cursor-pointer">
            <div>
              <span className="font-label-md font-bold text-on-surface block">
                إظهار أزرار فتح واتساب المباشرة في الفواتير والعملاء والموردين
              </span>
              <span className="font-body-sm text-outline">يفتح تطبيق واتساب مباشرة على رقم العميل أو المورد لتكتب رسالتك بحرية</span>
            </div>
            <input
              type="checkbox"
              checked={settings.whatsappNotifications}
              onChange={(e) => updateSettings({ whatsappNotifications: e.target.checked })}
              className="w-5 h-5 accent-emerald-600"
            />
          </label>
        </div>
      )}
    </div>
  );
};

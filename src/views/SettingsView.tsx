import React, { useState, useEffect } from 'react';
import { useERP } from '../context/ERPContext';
import { ROLE_PRESETS } from '../data/seedData';
import { RoleId } from '../types/erp';

type SettingsTab = 'users' | 'rbac' | 'company' | 'backups' | 'notifications';

export const SettingsView: React.FC<{ initialTab?: SettingsTab }> = ({ initialTab = 'users' }) => {
  const {
    users,
    settings,
    openModal,
    toggleUserStatus,
    updateSettings,
    resetDemoData,
    showToast,
  } = useERP();

  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [inspectRole, setInspectRole] = useState<RoleId>('cashier');
  const [formSettings, setFormSettings] = useState(settings);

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
          { id: 'backups', label: 'النسخ الاحتياطي السحابي', icon: 'cloud_done' },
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
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-container-low/50">
                    <td className="p-3.5">
                      <span className="font-label-md font-bold text-on-surface block">{u.name}</span>
                      <span className="font-mono text-xs text-outline">{u.email}</span>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-container/10 text-primary font-label-sm font-bold">
                        {u.roleLabel}
                      </span>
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
                      <div className="inline-flex items-center gap-1">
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
                ))}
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
              <h2 className="font-headline-sm text-on-surface font-bold">مفتش مصفوفة الصلاحيات السريع (RBAC)</h2>
              <p className="font-body-sm text-outline">اختر دوراً وظيفياً لاستعراض الحدود الأمنية الافتراضية المطبقة عليه</p>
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

      {/* TAB 4: Cloud Backups */}
      {tab === 'backups' && (
        <div className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-headline-sm text-on-surface font-bold">النسخ الاحتياطي السحابي المشفّر</h2>
              <p className="font-body-sm text-outline">حفظ تلقائي يومي لقاعدة الفواتير والخزينة والمخزون</p>
            </div>
            <button
              type="button"
              onClick={() => showToast('تم إنشاء نسخة احتياطية فورية', 'حجم النسخة: 4.8 MB — مشفرة AES-256')}
              className="h-[42px] px-5 rounded-xl bg-primary-container text-on-primary font-label-md font-bold shadow-md"
            >
              إنشاء نسخة احتياطية الآن
            </button>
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
      )}

      {/* TAB 5: Notifications */}
      {tab === 'notifications' && (
        <div className="p-6 rounded-2xl bg-surface-container-lowest/90 shadow-sm border border-outline-variant/20 space-y-4">
          <h2 className="font-headline-sm text-on-surface font-bold">إعدادات تنبيهات WhatsApp والرسائل الفورية</h2>
          <label className="p-4 rounded-xl bg-surface-container-low flex items-center justify-between cursor-pointer">
            <div>
              <span className="font-label-md font-bold text-on-surface block">
                إرسال إشعارات الفواتير وسندات القبض عبر واتساب تلقائياً
              </span>
              <span className="font-body-sm text-outline">يرسل ملخص السداد والرصيد للعميل والمدير المالي</span>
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

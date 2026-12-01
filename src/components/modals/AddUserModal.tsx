import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { ROLE_PRESETS } from '../../data/seedData';
import { RoleId, UserPermissions } from '../../types/erp';
import { PhoneField } from '../common/PhoneField';
import { AIPrefillBanner } from '../common/AIPrefillBanner';
import { isValidPhone, normalizeEgyptPhone } from '../../utils/egypt';

const PERMISSION_GROUPS: { title: string; items: { key: keyof UserPermissions; label: string }[] }[] = [
  {
    title: 'نقطة البيع والمبيعات',
    items: [
      { key: 'pos_access', label: 'إصدار فواتير الكاشير POS' },
      { key: 'pos_discount', label: 'تطبيق خصومات يدوية' },
      { key: 'pos_delete_invoice', label: 'حذف أو إلغاء فواتير' },
      { key: 'customers_credit', label: 'تسجيل البيع الآجل للعملاء' },
    ],
  },
  {
    title: 'المخزون والمشتريات',
    items: [
      { key: 'inventory_edit', label: 'إضافة وتعديل المنتجات' },
      { key: 'inventory_audit', label: 'تعديل كميات المخزون' },
      { key: 'suppliers_pay', label: 'تسجيل المشتريات ودفع الموردين' },
    ],
  },
  {
    title: 'الخزينة والتقارير والذكاء الاصطناعي',
    items: [
      { key: 'treasury_view', label: 'عرض رصيد الخزينة' },
      { key: 'treasury_transfer', label: 'تعديل رصيد الخزينة للأدمين' },
      { key: 'expenses_approve', label: 'تسجيل المصروفات' },
      { key: 'reports_net_profit', label: 'عرض صافي الأرباح والتقارير' },
      { key: 'settings_manage', label: 'تعديل إعدادات النظام والأمان' },
      { key: 'ai_assistant', label: 'استخدام المساعد الذكي (Aladdin AI)' },
    ],
  },
];

export const AddUserModal: React.FC = () => {
  const { modal, closeModal, addUser, updateUser, showToast } = useERP();
  const editing = modal.type === 'user' ? modal.editUser ?? null : null;
  const prefill = modal.type === 'user' ? modal.prefill : undefined;

  const initialRole: RoleId =
    editing?.roleId ??
    (prefill?.roleId && prefill.roleId in ROLE_PRESETS ? prefill.roleId : 'cashier');

  const [name, setName] = useState(editing?.name ?? prefill?.name ?? '');
  const [email, setEmail] = useState(editing?.email ?? prefill?.email ?? '');
  const [phone, setPhone] = useState(editing?.phone ?? prefill?.phone ?? '');
  const [isInternational, setIsInternational] = useState(false);
  const [password, setPassword] = useState('Aladdin#2025');
  const [roleId, setRoleId] = useState<RoleId>(initialRole);
  const [branch, setBranch] = useState(editing?.branch ?? prefill?.branch ?? 'الفرع الرئيسي - مدينة نصر');
  const [treasuryAccess, setTreasuryAccess] = useState(
    editing?.treasuryAccess ?? prefill?.treasuryAccess ?? 'درج الكاشير #104 فقط'
  );
  const [permissions, setPermissions] = useState<UserPermissions>(() => {
    const base = { ...ROLE_PRESETS[initialRole].permissions, ...(editing?.permissions ?? {}) };
    if (prefill?.aiAssistant !== undefined) {
      base.ai_assistant = prefill.aiAssistant;
    }
    return base;
  });
  const [require2FA, setRequire2FA] = useState(editing?.require2FA ?? true);
  const [allowMobile, setAllowMobile] = useState(editing?.allowMobile ?? false);

  if (modal.type !== 'user') return null;

  const handleSelectRole = (id: RoleId) => {
    setRoleId(id);
    setPermissions({ ...ROLE_PRESETS[id].permissions });
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
    let out = '';
    for (let i = 0; i < 12; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setPassword(out);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    if (phone.trim() && !isValidPhone(phone, isInternational)) {
      showToast(
        'رقم الهاتف غير صحيح',
        isInternational ? 'أدخل رقم هاتف صحيح' : 'الرقم المصري يجب أن يتكون من 11 رقماً',
        'warning'
      );
      return;
    }
    const cleanPhone = phone.trim()
      ? isInternational
        ? phone.trim()
        : normalizeEgyptPhone(phone) || phone.trim()
      : '01000000000';
    const roleLabel = ROLE_PRESETS[roleId].label;

    if (editing) {
      updateUser({
        ...editing,
        name: name.trim(),
        email: email.trim(),
        phone: cleanPhone,
        roleId,
        roleLabel,
        branch,
        treasuryAccess,
        permissions,
        require2FA,
        allowMobile,
      });
    } else {
      addUser({
        name: name.trim(),
        email: email.trim(),
        phone: cleanPhone,
        roleId,
        roleLabel,
        branch,
        treasuryAccess,
        status: 'active',
        permissions,
        require2FA,
        allowMobile,
      });
    }
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/45 backdrop-blur-xl overflow-y-auto">
      <div className="fixed inset-0" onClick={closeModal} />
      <div className="relative w-full max-w-4xl my-auto rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-2xl">person_add</span>
            </div>
            <div>
              <h2 className="font-headline-md text-on-surface font-bold">
                {editing ? `تعديل صلاحيات: ${editing.name}` : 'إضافة حساب مستخدم جديد وتعيين الصلاحيات'}
              </h2>
              <p className="font-body-sm text-outline">
                تحديد الدور الوظيفي، الفروع المصرح بها، وصلاحيات الوصول
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-outline"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <AIPrefillBanner visible={Boolean(prefill)} />
          {/* Personal & Login Data */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold">الاسم الكامل للموظف *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أ. طارق المنياوي"
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold">البريد الإلكتروني للدخول *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@aladdin-erp.eg"
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono text-sm focus:outline-none"
              />
            </div>
            <PhoneField
              label="رقم الموبايل / واتساب"
              value={phone}
              onChange={setPhone}
              isInternational={isInternational}
              onToggleInternational={setIsInternational}
            />
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold flex items-center justify-between">
                <span>كلمة المرور</span>
                <button
                  type="button"
                  onClick={generatePassword}
                  className="text-primary text-[11px] hover:underline"
                >
                  توليد قوية
                </button>
              </label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono text-sm focus:outline-none"
              />
            </div>
          </div>

          {/* 6 Interactive Role Cards */}
          <div>
            <label className="font-label-md text-on-surface font-bold block mb-2">
              اختيار القالب الوظيفي السريع (Role Preset)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(Object.keys(ROLE_PRESETS) as RoleId[]).map((id) => {
                const preset = ROLE_PRESETS[id];
                const active = roleId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectRole(id)}
                    className={`p-3 rounded-xl text-right transition-all ${
                      active
                        ? 'bg-primary-container/10 ring-2 ring-primary-container shadow-sm'
                        : 'bg-surface-container-low hover:bg-surface-container'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-label-md text-on-surface font-bold">{preset.label}</span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container-lowest text-[10px] text-primary font-bold">
                        {preset.badge}
                      </span>
                    </div>
                    <p className="font-body-sm text-outline leading-snug">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Branch & Treasury Assignment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold">الفرع والمستودع المخصص</label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              >
                <option>الفرع الرئيسي - مدينة نصر</option>
                <option>صالة المبيعات - الدور الأرضي</option>
                <option>المخزن المركزي - العاشر</option>
                <option>فرع المعادي</option>
                <option>جميع الفروع والمخازن</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-on-surface font-semibold">صلاحية الخزائن والدرج</label>
              <select
                value={treasuryAccess}
                onChange={(e) => setTreasuryAccess(e.target.value)}
                className="h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-body-md focus:outline-none"
              >
                <option>جميع الخزائن والحسابات</option>
                <option>الخزينة الرئيسية + CIB + الأهلي</option>
                <option>درج الكاشير #104 فقط</option>
                <option>تحصيل العملاء الميداني</option>
                <option>لا يوجد وصول مالي</option>
              </select>
            </div>
          </div>

          {/* 3-Column Granular Permissions */}
          <div className="p-4 rounded-xl bg-surface-container-low/60 space-y-3">
            <span className="font-label-md text-on-surface font-bold block">
              تخصيص الصلاحيات الدقيقة (Granular Permissions)
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PERMISSION_GROUPS.map((grp) => (
                <div key={grp.title} className="p-3 rounded-xl bg-surface-container-lowest space-y-2.5">
                  <h4 className="font-label-sm text-primary font-bold border-b border-outline-variant/20 pb-1.5">
                    {grp.title}
                  </h4>
                  {grp.items.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-2 cursor-pointer text-xs"
                    >
                      <span className="text-on-surface font-medium">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={permissions[item.key]}
                        onChange={(e) =>
                          setPermissions((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-primary-container"
                      />
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Security Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="p-3 rounded-xl bg-surface-container-low flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={require2FA}
                onChange={(e) => setRequire2FA(e.target.checked)}
                className="w-4 h-4 accent-primary-container"
              />
              <span className="font-label-sm text-on-surface font-semibold">
                فرض المصادقة الثنائية (2FA) عند تسجيل الدخول
              </span>
            </label>
            <label className="p-3 rounded-xl bg-surface-container-low flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={allowMobile}
                onChange={(e) => setAllowMobile(e.target.checked)}
                className="w-4 h-4 accent-primary-container"
              />
              <span className="font-label-sm text-on-surface font-semibold">
                السماح بالوصول من الأجهزة المحمولة خارج الشبكة
              </span>
            </label>
          </div>

          <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              className="h-[42px] px-5 rounded-xl bg-surface-container text-on-surface font-label-md"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-[42px] px-6 rounded-xl bg-gradient-to-l from-primary-container to-secondary-container text-on-primary font-label-lg font-bold shadow-lg hover:brightness-105"
            >
              {editing ? 'حفظ تعديلات الصلاحيات' : 'إنشاء وتفعيل حساب الموظف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

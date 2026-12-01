import React, { useState, useRef, useEffect } from 'react';
import { BRAND_LOGO_URL } from '../../data/seedData';
import { useERP } from '../../context/ERPContext';
import { SmartImage } from '../common/SmartImage';

export const TopBar: React.FC<{ onOpenMobileNav: () => void }> = ({ onOpenMobileNav }) => {
  const {
    currentUser,
    users,
    switchCurrentUser,
    canUseAI,
    setActivePath,
    openModal,
    setIsSearchOpen,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    isDark,
    toggleDark,
    isDemoMode,
    toggleDemoMode,
    resetDemoData,
  } = useERP();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="fixed top-0 right-0 lg:right-72 left-0 h-16 bg-surface-container-lowest/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.05)] border-b border-outline-variant/20 z-40 flex items-center justify-between px-4 lg:px-margin gap-3">
      <div className="flex items-center gap-space-sm flex-1 max-w-lg">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors shrink-0"
          aria-label="فتح القائمة"
        >
          <span className="material-symbols-outlined text-xl">menu</span>
        </button>

        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="relative w-full text-right flex items-center gap-2 pr-3 pl-3 py-2 rounded-xl bg-surface-container-low/80 hover:bg-surface-container transition-all text-outline border border-outline-variant/25"
        >
          <span className="material-symbols-outlined text-lg text-outline shrink-0">search</span>
          <span className="font-body-sm truncate flex-1">
            بحث سريع في الفواتير، الأصناف، أو العملاء (Ctrl+K)...
          </span>
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant/40">
            Ctrl+K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-space-sm shrink-0">
        <div
          className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-label-sm whitespace-nowrap shrink-0"
          title="جميع الفواتير وحركات الخزينة متزامنة لحظياً"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>سحابي متزامن</span>
        </div>

        <button
          type="button"
          onClick={toggleDemoMode}
          className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high/70 hover:bg-surface-container-high text-on-surface-variant font-label-sm transition-colors whitespace-nowrap shrink-0"
          title="تبديل وضع التجربة التفاعلية"
        >
          <span className="material-symbols-outlined text-base text-primary">
            {isDemoMode ? 'toggle_on' : 'toggle_off'}
          </span>
          <span>وضع التجربة</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePath('pos-cashier')}
          className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface font-label-md hover:bg-surface-container-highest transition-all whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-base text-primary-container">bolt</span>
          <span>كاشير POS</span>
        </button>

        <button
          type="button"
          onClick={() => openModal({ type: 'order' })}
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-primary-container text-on-primary font-label-md shadow-[0_4px_12px_rgba(255,107,87,0.3)] hover:brightness-105 transition-all whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-base">add</span>
          <span>طلب جديد</span>
        </button>

        <div className="flex items-center gap-1">
          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative w-9 h-9 rounded-xl flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container-low transition-colors"
              aria-label="التنبيهات"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-primary-container ring-2 ring-surface-container-lowest" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 overflow-hidden z-50">
                <div className="px-4 py-3 flex items-center justify-between border-b border-outline-variant/20 bg-surface-container-low/60">
                  <div className="flex items-center gap-2">
                    <span className="font-label-lg text-on-surface font-bold">إشعارات النظام</span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-primary-container/15 text-primary font-label-sm tabular-nums">
                        {unreadCount} جديد
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="font-label-sm text-tertiary hover:underline"
                  >
                    تحديد الكل كمقروء
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/15">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.targetView) setActivePath(n.targetView);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-right p-3.5 hover:bg-surface-container-low/70 transition-colors flex items-start gap-3 ${
                        !n.read ? 'bg-primary-container/5' : ''
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-lg mt-0.5 shrink-0 ${
                          n.type === 'warning'
                            ? 'text-amber-600'
                            : n.type === 'success'
                            ? 'text-emerald-600'
                            : 'text-tertiary'
                        }`}
                      >
                        {n.type === 'warning' ? 'warning' : n.type === 'success' ? 'verified' : 'info'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label-md text-on-surface font-bold truncate">{n.title}</span>
                          <span className="font-body-sm text-outline text-[11px] shrink-0">{n.time}</span>
                        </div>
                        <p className="font-body-sm text-on-surface-variant mt-0.5 leading-relaxed">{n.message}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleDark}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container-low transition-colors"
            aria-label={isDark ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
            title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            <span className="material-symbols-outlined text-xl">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            className="flex items-center gap-2 pr-1 pl-2.5 py-1 rounded-full bg-surface-container-low/80 hover:bg-surface-container border border-outline-variant/25 transition-all shrink-0"
            title={`${currentUser.name} — ${currentUser.roleLabel}`}
          >
            <div className="w-7 h-7 rounded-full overflow-hidden ring-2 ring-primary-container/25 shrink-0">
              <SmartImage
                src={BRAND_LOGO_URL}
                alt={currentUser.name}
                className="w-full h-full object-cover"
                fallbackIcon="account_circle"
              />
            </div>
            <span className="hidden md:inline font-label-sm font-bold text-on-surface max-w-[115px] truncate">
              {currentUser.name}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-surface-container-lowest/95 backdrop-blur-2xl shadow-2xl border border-outline-variant/30 p-2.5 z-50">
              <div className="px-3 py-2 border-b border-outline-variant/20 mb-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-label-md text-on-surface font-bold truncate">{currentUser.name}</p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      canUseAI
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-surface-container text-outline'
                    }`}
                  >
                    {canUseAI ? 'AI مُفعّل' : 'AI مقيد'}
                  </span>
                </div>
                <p className="font-body-sm text-outline truncate">{currentUser.roleLabel}</p>
                <p className="font-mono text-[11px] text-outline truncate">{currentUser.email}</p>
              </div>

              <div className="px-2 py-1.5 mb-1.5 rounded-xl bg-surface-container-low/80 space-y-1">
                <span className="font-label-sm text-outline font-bold px-1 block">
                  تبديل المستخدم النشط (الصلاحيات)
                </span>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {users.map((u) => {
                    const isCurrent = u.id === currentUser.id;
                    const hasAi = u.status === 'active' && Boolean(u.permissions?.ai_assistant);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          switchCurrentUser(u.id);
                          setProfileOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-right text-xs transition-colors ${
                          isCurrent
                            ? 'bg-primary-container text-on-primary font-bold'
                            : 'hover:bg-surface-container text-on-surface'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block truncate">{u.name}</span>
                          <span className={`text-[10px] block truncate ${isCurrent ? 'text-white/80' : 'text-outline'}`}>
                            {u.roleLabel} {u.status === 'suspended' ? '• موقوف' : ''}
                          </span>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            isCurrent
                              ? 'bg-white/20 text-white'
                              : hasAi
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-surface-container-high text-outline'
                          }`}
                        >
                          {hasAi ? 'AI' : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActivePath('settings');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-surface-container text-on-surface font-label-md text-right"
              >
                <span className="material-symbols-outlined text-lg text-outline">settings</span>
                <span>إعدادات النشاط التجاري</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActivePath('user-management');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-surface-container text-on-surface font-label-md text-right"
              >
                <span className="material-symbols-outlined text-lg text-outline">manage_accounts</span>
                <span>الصلاحيات والموظفون</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-error-container/40 text-error font-label-md text-right mt-1"
              >
                <span className="material-symbols-outlined text-lg">restart_alt</span>
                <span>استعادة البيانات الافتراضية</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

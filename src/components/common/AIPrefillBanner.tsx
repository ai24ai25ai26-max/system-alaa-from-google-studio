import React from 'react';

export const AIPrefillBanner: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div className="p-3.5 rounded-xl bg-gradient-to-l from-primary-container/15 via-surface-container-low to-tertiary-fixed/25 border border-primary-container/30 flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-sm">
        <span className="material-symbols-outlined text-lg">auto_awesome</span>
      </div>
      <div className="min-w-0">
        <span className="font-label-md font-bold text-on-surface block">
          تم تعبئة البيانات تلقائياً عبر مساعد علاء الدين الذكي
        </span>
        <span className="font-body-sm text-on-surface-variant block">
          راجع القيم أدناه وعدّل أي خانة إذا لزم الأمر، ثم اضغط زر الحفظ للتأكيد.
        </span>
      </div>
    </div>
  );
};

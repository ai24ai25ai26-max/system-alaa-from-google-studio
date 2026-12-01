import React from 'react';
import { isValidPhone, sanitizePhoneInput } from '../../utils/egypt';

interface PhoneFieldProps {
  label?: string;
  value: string;
  onChange: (nextVal: string) => void;
  isInternational: boolean;
  onToggleInternational: (next: boolean) => void;
  required?: boolean;
  placeholder?: string;
  inputClassName?: string;
  compact?: boolean;
}

export const PhoneField: React.FC<PhoneFieldProps> = ({
  label,
  value,
  onChange,
  isInternational,
  onToggleInternational,
  required = false,
  placeholder,
  inputClassName = 'h-[42px] px-3 rounded-xl bg-surface-container-low text-on-surface font-mono text-sm focus:outline-none',
  compact = false,
}) => {
  const valid = isValidPhone(value, isInternational);
  const showWarning = value.trim().length > 0 && !valid;

  const handleToggle = (checked: boolean) => {
    onToggleInternational(checked);
    if (!checked) {
      onChange(sanitizePhoneInput(value, false));
    }
  };

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="font-label-sm text-on-surface font-semibold">
          {label} {required && <span className="text-error">*</span>}
        </label>
      )}
      <input
        type="tel"
        inputMode="tel"
        dir="ltr"
        required={required}
        maxLength={isInternational ? 20 : 11}
        value={value}
        onChange={(e) => onChange(sanitizePhoneInput(e.target.value, isInternational))}
        placeholder={placeholder ?? (isInternational ? '+966xxxxxxxxx' : '010xxxxxxxx (11 رقم)')}
        className={`${inputClassName} text-right ${
          showWarning ? 'ring-2 ring-amber-500/70' : 'focus:ring-2 focus:ring-primary-container/40'
        }`}
      />
      <div className={`flex items-center justify-between gap-2 ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-outline hover:text-on-surface select-none">
          <input
            type="checkbox"
            checked={isInternational}
            onChange={(e) => handleToggle(e.target.checked)}
            className="w-3.5 h-3.5 accent-primary-container rounded"
          />
          <span>رقم غير مصري / دولي</span>
        </label>
        {!isInternational && value.length > 0 && (
          <span className={`font-mono ${value.length === 11 ? 'text-emerald-600' : 'text-outline'}`}>
            {value.length}/11
          </span>
        )}
      </div>
      {showWarning && (
        <span className="text-[11px] text-amber-700 dark:text-amber-300">
          {isInternational
            ? 'اكتب رقم هاتف صحيح (7 أرقام على الأقل)'
            : 'الرقم المصري لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015'}
        </span>
      )}
    </div>
  );
};

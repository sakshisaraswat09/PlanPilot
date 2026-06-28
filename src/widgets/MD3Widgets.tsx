/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

// --- BUTTONS ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text' | 'fab';
  icon?: React.ReactNode;
}

export const MD3Button: React.FC<ButtonProps> = ({
  children,
  variant = 'filled',
  icon,
  className = '',
  ...props
}) => {
  const baseStyle = 'inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium tracking-wide transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variants = {
    filled: 'bg-[var(--md-primary)] text-[var(--md-on-primary)] hover:shadow-md hover:brightness-105 active:scale-95',
    tonal: 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] hover:shadow-sm hover:brightness-95 active:scale-95',
    elevated: 'bg-[var(--md-surface-container)] text-[var(--md-primary)] shadow-sm border border-neutral-200/20 dark:border-neutral-800/20 hover:shadow-md active:scale-95',
    outlined: 'border border-[var(--md-outline)] text-[var(--md-primary)] hover:bg-[var(--md-primary)]/5 active:scale-95',
    text: 'text-[var(--md-primary)] hover:bg-[var(--md-primary)]/5 active:scale-95 px-4',
    fab: 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] h-14 w-14 rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all',
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {icon && <span className="w-5 h-5 flex items-center justify-center">{icon}</span>}
      {children}
    </button>
  );
};

// --- CARDS ---
interface CardProps {
  children: React.ReactNode;
  variant?: 'elevated' | 'filled' | 'outlined';
  className?: string;
  onClick?: () => void;
  id?: string;
}

export const MD3Card: React.FC<CardProps> = ({
  children,
  variant = 'elevated',
  className = '',
  onClick,
  id,
}) => {
  const baseStyle = 'rounded-3xl p-5 transition-all duration-200 overflow-hidden';
  const interaction = onClick ? 'cursor-pointer hover:shadow-md active:scale-[0.99]' : '';
  
  const variants = {
    elevated: 'bg-[var(--card-bg)] shadow-sm hover:shadow-md border border-[var(--card-border)]',
    filled: 'bg-[var(--card-bg-muted)]',
    outlined: 'border border-[var(--md-outline-variant)] bg-transparent',
  };

  return (
    <div
      id={id}
      onClick={onClick}
      className={`${baseStyle} ${variants[variant]} ${interaction} ${className}`}
    >
      {children}
    </div>
  );
};

// --- TEXT FIELDS ---
interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  supportingText?: string;
  error?: boolean;
}

export const MD3TextField: React.FC<TextFieldProps> = ({
  label,
  supportingText,
  error,
  className = '',
  id,
  ...props
}) => {
  return (
    <div className={`relative flex flex-col w-full ${className}`}>
      <input
        id={id}
        placeholder=" "
        className={`peer w-full h-14 px-4 pt-5 pb-1 rounded-t-xl border-b bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] transition-all placeholder-transparent focus:outline-none
          ${error 
            ? 'border-red-500 focus:border-red-500' 
            : 'border-[var(--md-outline)] focus:border-[var(--md-primary)]'
          }`}
        {...props}
      />
      <label
        htmlFor={id}
        className={`absolute left-4 top-1.5 text-xs text-[var(--md-primary)] transition-all duration-200 pointer-events-none origin-top-left
          peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:text-neutral-500
          peer-focus:top-1.5 peer-focus:text-xs peer-focus:text-[var(--md-primary)]
          ${error ? 'text-red-500' : ''}`}
      >
        {label}
      </label>
      {supportingText && (
        <span className={`text-[11px] mt-1 px-4 ${error ? 'text-red-500' : 'text-neutral-500'}`}>
          {supportingText}
        </span>
      )}
    </div>
  );
};

// --- CHIPS ---
interface ChipProps {
  label: string;
  selected?: boolean;
  onClick?: () => void;
  icon?: React.ReactNode;
}

export const MD3Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onClick,
  icon,
}) => {
  const base = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all duration-150 border select-none';
  const styles = selected
    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-[var(--md-primary)]'
    : 'border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)] hover:bg-neutral-100 dark:hover:bg-neutral-800';

  return (
    <div onClick={onClick} className={`${base} ${styles}`}>
      {icon && <span className="w-3.5 h-3.5 flex items-center justify-center">{icon}</span>}
      {label}
    </div>
  );
};

// --- FLOATING ACTION BUTTON ---
interface FABProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  extendedLabel?: string;
}

export const MD3FAB: React.FC<FABProps> = ({
  icon,
  extendedLabel,
  className = '',
  ...props
}) => {
  return (
    <button
      className={`fixed bottom-24 right-6 flex items-center justify-center gap-2 bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] shadow-lg hover:shadow-xl rounded-2xl p-4 cursor-pointer hover:scale-105 active:scale-95 transition-all z-40 ${className}`}
      {...props}
    >
      <span className="w-6 h-6 flex items-center justify-center">{icon}</span>
      {extendedLabel && <span className="text-sm font-medium tracking-wide pr-1">{extendedLabel}</span>}
    </button>
  );
};

// --- NAVIGATION BAR (MD3) ---
interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  activeIcon?: React.ReactNode;
}

interface BottomNavBarProps {
  items: NavItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export const MD3BottomNavBar: React.FC<BottomNavBarProps> = ({
  items,
  activeId,
  onChange,
}) => {
  return (
    <div className="absolute bottom-0 left-0 right-0 h-20 bg-[var(--md-surface-container)] border-t border-neutral-200/10 flex items-center justify-around px-4 pb-safe z-40">
      {items.map(item => {
        const isActive = activeId === item.id;
        return (
          <button
            key={item.id}
            id={`nav_btn_${item.id}`}
            onClick={() => onChange(item.id)}
            className="flex flex-col items-center gap-1 flex-1 py-1 group cursor-pointer focus:outline-none"
          >
            {/* Visual Indicator Pill */}
            <div className={`relative h-8 w-16 rounded-full flex items-center justify-center transition-all duration-200
              ${isActive 
                ? 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]' 
                : 'text-[var(--md-on-surface-variant)] group-hover:bg-[var(--md-on-surface-variant)]/5'
              }`}
            >
              <span className="w-6 h-6 flex items-center justify-center transition-transform duration-200 group-active:scale-90">
                {isActive && item.activeIcon ? item.activeIcon : item.icon}
              </span>
            </div>
            {/* Label */}
            <span className={`text-[11px] font-medium tracking-wide transition-colors duration-200
              ${isActive 
                ? 'text-[var(--md-on-surface)]' 
                : 'text-[var(--md-on-surface-variant)] group-hover:text-[var(--md-on-surface)]'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

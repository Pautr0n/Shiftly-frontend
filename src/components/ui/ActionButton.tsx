import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { FiEdit, FiTrash2, FiUsers, FiKey } from 'react-icons/fi';
import { cn } from '../../utils/cn';

export type ActionButtonVariant = 'edit' | 'delete' | 'assign' | 'reset';

export interface ActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant: ActionButtonVariant;
  label?: string;
  icon?: ReactNode;
  className?: string;
}

const variantConfig = {
  edit: {
    icon: FiEdit,
    defaultClassName: 'text-[#007BFF] hover:text-[#0056B3]',
    label: 'Edit',
  },
  delete: {
    icon: FiTrash2,
    defaultClassName: 'text-[#DC3545] hover:text-[#C82333]',
    label: 'Delete',
  },
  assign: {
    icon: FiUsers,
    defaultClassName: 'text-[#28A745] hover:text-[#218838]',
    label: 'Assign',
  },
  reset: {
    icon: FiKey,
    defaultClassName: 'text-[#6C757D] hover:text-[#5A6268]',
    label: 'Reset',
  },
};

export function ActionButton({
  variant,
  label,
  icon,
  className,
  ...props
}: ActionButtonProps) {
  const config = variantConfig[variant];
  const IconComponent = (icon || config.icon) as React.ComponentType<{ className?: string }>;
  const displayLabel = label || config.label;

  return (
    <button
      className={cn(
        'p-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2',
        config.defaultClassName,
        className
      )}
      title={displayLabel}
      {...props}
    >
      <IconComponent className="h-4 w-4" />
      {displayLabel && <span className="sr-only">{displayLabel}</span>}
    </button>
  );
}

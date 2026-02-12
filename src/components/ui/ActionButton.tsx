import { ReactNode, ButtonHTMLAttributes } from 'react';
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
    defaultClassName: 'text-blue-600 hover:text-blue-800',
    label: 'Edit',
  },
  delete: {
    icon: FiTrash2,
    defaultClassName: 'text-red-600 hover:text-red-800',
    label: 'Delete',
  },
  assign: {
    icon: FiUsers,
    defaultClassName: 'text-green-600 hover:text-green-800',
    label: 'Assign',
  },
  reset: {
    icon: FiKey,
    defaultClassName: 'text-purple-600 hover:text-purple-800',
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
  const IconComponent = icon || config.icon;
  const displayLabel = label || config.label;

  return (
    <button
      className={cn(
        'p-2 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2',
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

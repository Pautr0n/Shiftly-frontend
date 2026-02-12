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
    defaultClassName: 'text-action-edit hover:text-action-edit-hover',
    label: 'Edit',
  },
  delete: {
    icon: FiTrash2,
    defaultClassName: 'text-action-delete hover:text-action-delete-hover',
    label: 'Delete',
  },
  assign: {
    icon: FiUsers,
    defaultClassName: 'text-action-assign hover:text-action-assign-hover',
    label: 'Assign',
  },
  reset: {
    icon: FiKey,
    defaultClassName: 'text-action-reset hover:text-action-reset-hover',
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

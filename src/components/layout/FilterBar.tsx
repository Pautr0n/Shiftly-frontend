import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface FilterBarProps {
  children: ReactNode;
  className?: string;
}

export function FilterBar({ children, className }: FilterBarProps) {
  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-xl', className)}>
      {children}
    </div>
  );
}

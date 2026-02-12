import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface SectionCardProps {
  children: ReactNode;
  title?: string;
  className?: string;
}

export function SectionCard({ children, title, className }: SectionCardProps) {
  return (
    <div className={cn('bg-white rounded-xl border border-gray-200 p-6 shadow-md', className)}>
      {title && (
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{title}</h2>
      )}
      {children}
    </div>
  );
}

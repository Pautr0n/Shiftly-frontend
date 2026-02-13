import { FiSearch } from 'react-icons/fi';
import { Input } from './Input';
import { cn } from '../../utils/cn';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** When true, adds empty label space to align with labeled filter fields (e.g., in Shifts page) */
  alignWithLabels?: boolean;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className,
  alignWithLabels = false,
}: SearchInputProps) {
  const inputElement = (
    <div className="relative">
      <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 z-10" />
      <input
        placeholder={placeholder}
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className="flex w-full rounded-lg border border-[#D1D5DB] bg-white px-4 pl-10 py-3 text-base ring-offset-background placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
      />
    </div>
  );

  // If alignWithLabels is true, wrap in flex-col with empty label space (for Shifts page)
  if (alignWithLabels) {
    return (
      <div className={cn('w-full flex flex-col gap-2', className)}>
        {/* Empty label space to match other filter fields */}
        <div className="h-5"></div>
        {inputElement}
      </div>
    );
  }

  // Default: simple wrapper for horizontal alignment with buttons (other pages)
  return (
    <div className={cn('w-full', className)}>
      {inputElement}
    </div>
  );
}

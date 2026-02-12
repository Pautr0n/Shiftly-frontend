import { Button } from './Button';
import type { PaginatedResponse } from '../../types/api.types';

export interface PaginationProps {
  data: PaginatedResponse<any>;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({ data, onPageChange, className }: PaginationProps) {
  if (data.totalElements === 0) {
    return null;
  }

  return (
    <div className={`flex items-center justify-between ${className || ''}`}>
      <p className="text-sm text-gray-600">
        Showing {data.number * data.size + 1} to{' '}
        {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
        {data.totalElements} entries
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(data.number - 1)}
          disabled={data.first}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(data.number + 1)}
          disabled={data.last}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

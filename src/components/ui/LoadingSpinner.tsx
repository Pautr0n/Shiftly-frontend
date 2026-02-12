import { cn } from '../../utils/cn';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  message?: string;
  className?: string;
  fullScreen?: boolean;
}

export function LoadingSpinner({
  size = 'md',
  message,
  className,
  fullScreen = false,
}: LoadingSpinnerProps) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  const spinner = (
    <div className={cn('inline-block animate-spin rounded-full border-4 border-solid border-primary border-r-transparent', sizes[size])} />
  );

  if (fullScreen) {
    return (
      <div className={cn('flex flex-col items-center justify-center min-h-screen', className)}>
        {spinner}
        {message && <p className="mt-4 text-gray-500">{message}</p>}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col items-center justify-center py-12', className)}>
      {spinner}
      {message && <p className="mt-2 text-gray-500">{message}</p>}
    </div>
  );
}

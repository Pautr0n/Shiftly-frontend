import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { cn } from '../../utils/cn';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  showCloseButton = true,
  closeOnBackdropClick = true,
}: ModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={closeOnBackdropClick ? onClose : undefined}
    >
      <div
        className={cn(
          'relative w-full rounded-lg bg-white shadow-[0_4px_12px_rgba(0,0,0,0.15)]',
          sizes[size]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Section */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between bg-[#F3F4F6] px-6 py-4 border-b border-[#E5E7EB]">
            {title && (
              <h2 className="text-xl font-semibold text-gray-900 m-0">{title}</h2>
            )}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-gray-400 hover:text-gray-600 hover-lift focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]"
              >
                <FiX className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        
        {/* Body Section */}
        <div className="p-0">
          <div className="flex flex-col gap-6 px-6 py-6">
            {children}
          </div>
        </div>
        
        {/* Footer Section */}
        {footer && (
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-[#E5E7EB]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

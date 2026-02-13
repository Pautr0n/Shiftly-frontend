import Navigation from "../components/Navigation/Navigation";

interface SidebarProps {
  variant: "desktop" | "mobile";
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ variant, open, onClose }: SidebarProps) {
  const baseClasses = "bg-[#1A2B42] text-white w-64 flex flex-col shadow-[0_2px_8px_rgba(0,0,0,0.1)]";
  const desktopClasses = "hidden md:flex";
  const mobileClasses = open ? "fixed inset-0 z-50 md:hidden" : "hidden";

  return (
    <aside className={`${baseClasses} ${variant === "desktop" ? desktopClasses : mobileClasses}`}>
      {/* Logo: centered, fills header area with 8px grid padding */}
      <div className="flex items-center justify-center border-b border-white/10 min-h-[80px] px-6 py-6">
        <img 
          src="/logo.png" 
          alt="Shifterizator" 
          className="w-full max-w-[200px] h-auto max-h-16 object-contain object-center"
          onError={(e) => {
            const parent = e.currentTarget.parentElement;
            if (parent && !parent.querySelector('.logo-placeholder')) {
              const placeholder = document.createElement('div');
              placeholder.className = 'logo-placeholder w-full max-w-[200px] min-h-[48px] bg-[#28A745]/20 rounded-lg flex items-center justify-center flex-shrink-0';
              placeholder.textContent = 'S';
              placeholder.style.color = 'white';
              placeholder.style.fontSize = '2rem';
              placeholder.style.fontWeight = 'bold';
              parent.insertBefore(placeholder, e.currentTarget);
              e.currentTarget.style.display = 'none';
            }
          }}
        />
      </div>

      {/* Navigation - 24px padding (8px grid) */}
      <div className="flex-1 overflow-y-auto px-6">
        <Navigation />
      </div>

      {/* Close button for mobile */}
      {variant === "mobile" && (
        <button
          onClick={onClose}
          className="mt-auto px-6 py-4 text-sm text-gray-300 hover:text-white border-t border-white/10"
        >
          Close
        </button>
      )}
    </aside>
  );
}
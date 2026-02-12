import Navigation from "../components/Navigation/Navigation";

interface SidebarProps {
  variant: "desktop" | "mobile";
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ variant, open, onClose }: SidebarProps) {
  const baseClasses = "bg-[#1A2B42] text-white w-64 flex flex-col shadow-lg";
  const desktopClasses = "hidden md:flex";
  const mobileClasses = open ? "fixed inset-0 z-50 md:hidden" : "hidden";

  return (
    <aside className={`${baseClasses} ${variant === "desktop" ? desktopClasses : mobileClasses}`}>
      {/* Logo and App Name */}
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <img 
            src="/logo.png" 
            alt="Shifterizator Logo" 
            className="h-14 w-14 object-contain flex-shrink-0"
            onError={(e) => {
              // Fallback if logo doesn't exist - show placeholder
              const parent = e.currentTarget.parentElement;
              if (parent && !parent.querySelector('.logo-placeholder')) {
                const placeholder = document.createElement('div');
                placeholder.className = 'logo-placeholder h-14 w-14 bg-[#28A745] rounded-lg flex items-center justify-center flex-shrink-0';
                placeholder.textContent = 'S';
                placeholder.style.color = 'white';
                placeholder.style.fontSize = '28px';
                placeholder.style.fontWeight = 'bold';
                parent.insertBefore(placeholder, e.currentTarget);
                e.currentTarget.style.display = 'none';
              }
            }}
          />
          <span className="text-xl font-bold text-white whitespace-nowrap">Shifterizator</span>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto">
        <Navigation />
      </div>

      {/* Close button for mobile */}
      {variant === "mobile" && (
        <button
          onClick={onClose}
          className="mt-auto p-4 text-sm text-gray-300 hover:text-white border-t border-sidebar/20"
        >
          Close
        </button>
      )}
    </aside>
  );
}
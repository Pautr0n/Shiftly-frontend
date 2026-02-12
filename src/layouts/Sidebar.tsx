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
      {/* Logo: centered, fills header area with comfortable margins (inline padding so global reset doesn't override) */}
      <div className="flex items-center justify-center border-b border-white/10 min-h-[88px]" style={{ padding: '20px' }}>
        <img 
          src="/logo.png" 
          alt="Shifterizator" 
          className="w-full max-w-[216px] h-auto max-h-16 object-contain object-center"
          onError={(e) => {
            const parent = e.currentTarget.parentElement;
            if (parent && !parent.querySelector('.logo-placeholder')) {
              const placeholder = document.createElement('div');
              placeholder.className = 'logo-placeholder w-full max-w-[216px] min-h-[56px] bg-[#28A745]/20 rounded-xl flex items-center justify-center flex-shrink-0';
              placeholder.textContent = 'S';
              placeholder.style.color = 'white';
              placeholder.style.fontSize = '2.5rem';
              placeholder.style.fontWeight = 'bold';
              parent.insertBefore(placeholder, e.currentTarget);
              e.currentTarget.style.display = 'none';
            }
          }}
        />
      </div>

      {/* Navigation - horizontal padding so menu items don't touch sidebar edges (inline so global * { padding: 0 } doesn't override) */}
      <div className="flex-1 overflow-y-auto" style={{ paddingLeft: 20, paddingRight: 20 }}>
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
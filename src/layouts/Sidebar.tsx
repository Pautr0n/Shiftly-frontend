import Navigation from "../components/Navigation/Navigation";

interface SidebarProps {
  variant: "desktop" | "mobile";
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ variant, open, onClose }: SidebarProps) {
  const baseClasses = "bg-sidebar text-white w-64 flex flex-col shadow-lg";
  const desktopClasses = "hidden md:flex";
  const mobileClasses = open ? "fixed inset-0 z-50 md:hidden" : "hidden";

  return (
    <aside className={`${baseClasses} ${variant === "desktop" ? desktopClasses : mobileClasses}`}>
      {/* Logo and App Name */}
      <div className="p-6 border-b border-sidebar/20">
        <div className="flex items-center gap-3">
          <img 
            src="/logo.png" 
            alt="Shifterizator Logo" 
            className="h-8 w-8 object-contain"
            onError={(e) => {
              // Fallback if logo doesn't exist
              e.currentTarget.style.display = 'none';
            }}
          />
          <span className="text-xl font-semibold text-white">Shifterizator</span>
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
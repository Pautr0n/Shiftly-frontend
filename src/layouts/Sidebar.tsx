import Navigation from "../components/Navigation/Navigation";

interface SidebarProps {
  variant: "desktop" | "mobile";
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ variant, open, onClose }: SidebarProps) {
  const baseClasses = "bg-sidebar text-white w-64 flex flex-col";
  const desktopClasses = "hidden md:flex";
  const mobileClasses = open ? "fixed inset-0 z-50 md:hidden" : "hidden";

  return (
    <aside className={`${baseClasses} ${variant === "desktop" ? desktopClasses : mobileClasses}`}>
      {/* Header del sidebar */}
      <div className="p-4 text-xl font-semibold border-b border-gray-700">
        Shifterizator
      </div>

      {/* Navegación */}
      <Navigation />

      {/* Cerrar en móvil */}
      {variant === "mobile" && (
        <button
          onClick={onClose}
          className="mt-auto p-4 text-sm text-gray-300 hover:text-white"
        >
          Cerrar
        </button>
      )}
    </aside>
  );
}
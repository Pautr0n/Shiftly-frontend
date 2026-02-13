import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function MainLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen bg-[#F8F9FA] overflow-hidden">
      {/* Sidebar desktop */}
      <Sidebar variant="desktop" />

      {/* Sidebar móvil */}
      <Sidebar variant="mobile" open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Contenido principal */}
      <div className="flex flex-col flex-1 overflow-hidden w-full">
        <Header onMenuClick={() => setMobileOpen(true)} />

        <main className="flex-1 overflow-y-auto px-4 md:px-6 py-8 bg-[#F8F9FA]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
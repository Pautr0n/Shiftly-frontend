import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function MainLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen bg-background overflow-hidden">
      {/* Sidebar desktop */}
      <Sidebar variant="desktop" />

      {/* Sidebar móvil */}
      <Sidebar variant="mobile" open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Contenido principal */}
      <div className="flex flex-col flex-1 overflow-hidden w-full">
        <Header onMenuClick={() => setMobileOpen(true)} />

        <main className="flex-1 overflow-y-auto p-6 bg-background">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

const SIDEBAR_COLLAPSED_KEY = 'fisherytrade_admin_sidebar_collapsed';

export interface AdminUserProfile {
  email: string;
  name: string;
  picture?: string | null;
}

export function AdminShell({
  children,
  adminUser,
}: {
  children: React.ReactNode;
  adminUser?: AdminUserProfile;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (stored === 'true') {
        setIsCollapsed(true);
      }
    } catch {
      // Ignore localStorage access restrictions if any
    }
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore localStorage access restrictions
      }
      return next;
    });
  };

  const activeCollapsed = isMounted ? isCollapsed : false;

  return (
    <div className="flex h-full w-full overflow-hidden bg-slate-50 text-slate-900 antialiased font-sans overscroll-none print:h-auto print:overflow-visible print:bg-white">
      {/* Desktop Sidebar (lg breakpoint >= 1024px) */}
      <div className="hidden lg:flex shrink-0 h-full print:hidden">
        <Sidebar
          isCollapsed={activeCollapsed}
          onToggleCollapse={toggleSidebar}
        />
      </div>

      {/* Mobile Drawer Overlay (< 1024px) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          {/* Sliding Panel */}
          <div className="relative flex w-60 max-w-[85vw] flex-col h-full bg-[var(--ocean-900)] shadow-2xl animate-in slide-in-from-left duration-200">
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} isMobile />
          </div>
        </div>
      )}

      {/* Main App Canvas */}
      <div className="flex flex-1 flex-col h-full min-w-0 overflow-hidden print:h-auto print:overflow-visible print:block">
        <div className="print:hidden">
          <Header
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            isSidebarCollapsed={activeCollapsed}
            onToggleSidebar={toggleSidebar}
            adminUser={adminUser}
          />
        </div>
        <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto overscroll-contain min-w-0 print:p-0 print:m-0 print:overflow-visible print:h-auto print:block">
          {children}
        </main>
      </div>
    </div>
  );
}

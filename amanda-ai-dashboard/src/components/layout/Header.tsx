"use client";

import { Bell, Search, Command, ChevronDown, Zap, User } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface HeaderProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifications] = useState(4);
  const [adminOpen, setAdminOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAdminOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="flex items-center gap-4 px-6 py-4 border-b border-[#ECECEC] bg-white/90 backdrop-blur-xl sticky top-0 z-30 shadow-[0_1px_0_0_#ECECEC]">
      {/* Title */}
      <div className="flex-1 min-w-0">
        {title && (
          <div>
            <h1 className="text-3xl font-extrabold text-[#000000] leading-tight">{title}</h1>
            {subtitle && <p className="text-base text-[#333333] mt-0.5">{subtitle}</p>}
          </div>
        )}
      </div>

      {/* Search */}
      <div
        className={cn(
          "flex items-center gap-2 bg-[#F8F8F7] border rounded-xl px-3 py-2 transition-all duration-200",
          searchFocused
            ? "border-[#E88AB5] shadow-[0_0_0_3px_rgba(232,138,181,0.12)] w-72"
            : "border-[#ECECEC] hover:border-[#D9D9D9] w-56"
        )}
      >
        <Search className="w-4 h-4 text-[#333333] flex-shrink-0" />
        <input
          type="text"
          placeholder="Buscar..."
          className="bg-transparent text-base text-[#111111] placeholder:text-[#1A1A1A] outline-none flex-1 min-w-0"
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <kbd className="text-xs text-[#333333] bg-white border border-[#ECECEC] px-1.5 py-0.5 rounded-md font-mono flex items-center gap-0.5 shadow-sm">
            <Command className="w-2.5 h-2.5" />K
          </kbd>
        </div>
      </div>

      {actions}

      {/* Notifications */}
      <button className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-[#F8F8F7] border border-[#ECECEC] hover:border-[#D9D9D9] text-[#1A1A1A] hover:text-[#111111] transition-all shadow-sm">
        <Bell className="w-4 h-4" />
        {notifications > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#E88AB5] rounded-full text-xs font-bold text-[#111111] flex items-center justify-center shadow-sm">
            {notifications}
          </span>
        )}
      </button>

      {/* User / Admin Pro Plan */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setAdminOpen((v) => !v)}
          className="flex items-center gap-2.5 bg-[#F8F8F7] border border-[#ECECEC] hover:border-[#D9D9D9] rounded-xl px-3 py-2 transition-all group shadow-sm hover:shadow"
        >
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center text-white text-xs font-bold shadow-pink-sm">
            A
          </div>
          <div className="text-left">
            <p className="text-base font-bold text-[#000000] leading-tight">Admin</p>
            <p className="text-sm font-semibold text-[#333333] leading-tight">Pro Plan</p>
          </div>
          <ChevronDown
            className={cn(
              "w-3.5 h-3.5 text-[#333333] group-hover:text-[#1A1A1A] transition-transform duration-200",
              adminOpen && "rotate-180"
            )}
          />
        </button>

        {/* Dropdown */}
        {adminOpen && (
          <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-[#ECECEC] rounded-2xl shadow-elegant overflow-hidden z-50">
            {/* Dados do Usuário */}
            <div className="px-4 pt-4 pb-3 border-b border-[#ECECEC]">
              <div className="flex items-center gap-2 mb-3">
                <User className="w-3.5 h-3.5 text-[#E88AB5]" />
                <span className="text-xs font-bold text-[#333333] uppercase tracking-widest">Dados do Usuário</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center text-white text-base font-bold shadow-pink-sm flex-shrink-0">
                  A
                </div>
                <div>
                  <p className="text-base font-bold text-[#000000] leading-tight">Admin</p>
                  <p className="text-sm font-semibold text-[#E88AB5] leading-tight">Pro Plan</p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#333333]">Plano</span>
                  <span className="text-sm font-bold text-[#E88AB5]">Pro</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#333333]">Função</span>
                  <span className="text-sm font-bold text-[#111111]">Administrador</span>
                </div>
              </div>
            </div>

            {/* Dados do Sistema */}
            <div className="px-4 py-3">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-3.5 h-3.5 text-[#E88AB5]" />
                <span className="text-xs font-bold text-[#333333] uppercase tracking-widest">Sistema Online</span>
                <span className="ml-auto w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-sm" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#111111]">WhatsApp</span>
                  <span className="text-sm font-bold text-green-600">Online</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#111111]">Amanda AI</span>
                  <span className="text-sm font-bold text-[#E88AB5]">GPT-4o</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#111111]">Supabase</span>
                  <span className="text-sm font-bold text-green-600">Conectado</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

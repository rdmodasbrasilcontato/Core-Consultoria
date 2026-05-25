"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Users, Building2, Kanban, MessageSquare, Clock,
  BarChart2, Bot, Plug, FolderOpen,
  PieChart, Settings, ChevronLeft, ChevronRight, Sparkles, ShieldCheck,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", icon: BarChart2, label: "Analytics" },
  { href: "/clients", icon: Users, label: "Clientes" },
  { href: "/crm", icon: Building2, label: "CRM" },
  { href: "/kanban", icon: Kanban, label: "Kanban" },
  { href: "/conversations", icon: MessageSquare, label: "Conversas" },
  { href: "/follow-ups", icon: Clock, label: "Follow-ups" },
  { href: "/agents", icon: Bot, label: "Agentes" },
  { href: "/integrations", icon: Plug, label: "Integrações" },
  { href: "/reports", icon: PieChart, label: "Relatórios" },
  { href: "/arquivos", icon: FolderOpen, label: "Arquivos" },
  { href: "/settings", icon: Settings, label: "Configurações" },
  { href: "/admin", icon: ShieldCheck, label: "Admin" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "relative flex flex-col bg-white border-r border-[#ECECEC] transition-all duration-300 ease-in-out flex-shrink-0 shadow-[1px_0_0_0_#ECECEC]",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-[#ECECEC]">
        <div className="relative flex-shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center shadow-pink-sm">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white shadow-sm" />
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-[#111111] font-bold text-lg leading-tight tracking-tight">Amanda AI</span>
            <span className="text-sm text-[#E88AB5] font-semibold tracking-widest uppercase">Premium</span>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto no-scrollbar py-4 px-2 space-y-0.5">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
                isActive
                  ? "bg-[#FFE8F1] text-[#D4729E] border border-[#F7B6D2]/60 shadow-sm"
                  : "text-[#1A1A1A] hover:text-[#111111] hover:bg-[#F3F3F2]"
              )}
            >
              <Icon
                className={cn(
                  "flex-shrink-0 transition-colors",
                  collapsed ? "w-5 h-5" : "w-4 h-4",
                  isActive ? "text-[#D4729E]" : "text-[#333333] group-hover:text-[#111111]"
                )}
              />
              {!collapsed && (
                <span className="text-base font-semibold truncate">{label}</span>
              )}
              {isActive && !collapsed && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#E88AB5] flex-shrink-0" />
              )}
              {collapsed && (
                <div className="absolute left-full ml-3 px-2.5 py-1.5 bg-white border border-[#ECECEC] text-[#111111] text-sm font-medium rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-elegant">
                  {label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>


      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-white border border-[#ECECEC] rounded-full flex items-center justify-center text-[#333333] hover:text-[#E88AB5] hover:border-[#F7B6D2] transition-all z-10 shadow-sm"
      >
        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  );
}

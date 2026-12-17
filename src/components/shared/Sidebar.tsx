"use client";

import { USE_BACKEND_NOTIFICATIONS, USE_BACKEND_SUBSCRIPTIONS } from "@/lib/flags";
import { useUnreadCounts } from "@/features/notifications/hooks";
import React, { createContext, useContext, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useLogout } from "@/features/auth/hooks/useAuth";
import Logo from "@/components/shared/Logo";
import {
  LayoutDashboard,
  ListOrdered,
  PlusCircle,
  CalendarCheck,
  Users,
  Building2,
  Settings,
  Crown,
  UserCog,
  Tags,
  CalendarDays,
  HeartHandshake,
  MessageCircle,
  Bell,
  Star,
  Wallet,
  ReceiptText,
  Banknote,
  BarChart3,
  LifeBuoy,
  Repeat,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

// Context for sharing sidebar state between Sidebar and Header across the application
interface SidebarContextType {
  isCollapsed: boolean;
  setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  toggleCollapse: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleMobileOpen: () => void;
  closeMobile: () => void;
}

const defaultSidebarContext: SidebarContextType = {
  isCollapsed: false,
  setIsCollapsed: () => {},
  toggleCollapse: () => {},
  isMobileOpen: false,
  setIsMobileOpen: () => {},
  toggleMobileOpen: () => {},
  closeMobile: () => {},
};

export const SidebarContext = createContext<SidebarContextType>(defaultSidebarContext);

export function useSidebar() {
  return useContext(SidebarContext);
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Restore collapsed preference from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("servicehub_sidebar_collapsed");
      if (saved !== null) {
        setIsCollapsed(saved === "true");
      }
    } catch {
      // LocalStorage access not available
    }
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("servicehub_sidebar_collapsed", String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const toggleMobileOpen = () => setIsMobileOpen((prev) => !prev);
  const closeMobile = () => setIsMobileOpen(false);

  return (
    <SidebarContext.Provider
      value={{
        isCollapsed,
        setIsCollapsed,
        toggleCollapse,
        isMobileOpen,
        setIsMobileOpen,
        toggleMobileOpen,
        closeMobile,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

// Navigation structure
interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

const SIDEBAR_SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [{ title: "Dashboard", href: "/provider/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Business",
    items: [
      { title: "Business Profile", href: "/provider/p_profile", icon: Building2 },
      { title: "Business Settings", href: "/provider/p_settings", icon: Settings },
      ...(USE_BACKEND_SUBSCRIPTIONS ? [{ title: "Plan & Billing", href: "/provider/p_billing", icon: Crown }] : []),
      { title: "Staff Management", href: "/provider/p_staff", icon: UserCog },
    ],
  },
  {
    title: "Services",
    items: [
      { title: "All Services", href: "/provider/p_services", icon: ListOrdered },
      { title: "Add Service", href: "/provider/p_services/create", icon: PlusCircle, badge: "New" },
      { title: "Categories", href: "/provider/p_categories", icon: Tags },
    ],
  },
  {
    title: "Orders & Bookings",
    items: [
      { title: "Orders", href: "/provider/p_orders", icon: CalendarCheck },
      { title: "Service Requests", href: "/provider/p_requests", icon: Sparkles },
      { title: "Booking Calendar", href: "/provider/p_calendar", icon: CalendarDays },
    ],
  },
  {
    title: "Customers",
    items: [
      { title: "Customer List", href: "/provider/p_customer", icon: Users },
      { title: "CRM", href: "/provider/p_crm", icon: HeartHandshake },
    ],
  },
  {
    title: "Communication",
    items: [
      { title: "Messages", href: "/provider/p_messages", icon: MessageCircle },
      { title: "Notifications", href: "/provider/p_notifications", icon: Bell },
      { title: "Reviews", href: "/provider/p_reviews", icon: Star },
    ],
  },
  {
    title: "Finance",
    items: [
      { title: "Earnings", href: "/provider/p_earnings", icon: Wallet },
      { title: "Transactions", href: "/provider/p_transactions", icon: ReceiptText },
      { title: "Payouts", href: "/provider/p_payouts", icon: Banknote },
      { title: "Analytics", href: "/provider/p_analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Support",
    items: [{ title: "Help & Support", href: "/provider/p_support", icon: LifeBuoy }],
  },
];

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
  className?: string;
}

export default function Sidebar({
  collapsed: controlledCollapsed,
  onToggle: controlledOnToggle,
  className = "",
}: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { logout } = useLogout();
  const context = useSidebar();
  const counts = useUnreadCounts();
  /** live unread counters for the two communication entries (only when the notification backend is on) */
  const liveBadge = (href: string): string | undefined => {
    if (!USE_BACKEND_NOTIFICATIONS) return undefined;
    const n = href === "/provider/p_messages" ? counts.data?.messages : href === "/provider/p_notifications" ? counts.data?.notifications : undefined;
    return n ? (n > 99 ? "99+" : String(n)) : undefined;
  };

  // Internal state fallback if used without Provider or controlled props
  const [internalCollapsed, setInternalCollapsed] = useState(false);

  // Determine whether collapsed based on controlled prop -> Context -> internal state
  const isCollapsed =
    controlledCollapsed !== undefined
      ? controlledCollapsed
      : context !== defaultSidebarContext
      ? context.isCollapsed
      : internalCollapsed;

  const handleToggle = () => {
    if (controlledOnToggle) {
      controlledOnToggle();
    } else if (context !== defaultSidebarContext) {
      context.toggleCollapse();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const isMobileOpen = context.isMobileOpen;
  const closeMobile = context.closeMobile;

  const user = session?.user;
  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "PR";

  const renderNavContent = () => (
    <div className="flex h-full flex-col justify-between overflow-hidden">
      {/* Top Header / Brand Logo */}
      <div className="flex flex-col flex-1 min-h-0">
        <div
          className={`flex h-16 shrink-0 items-center border-b border-border/60 transition-all duration-300 ${
            isCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {/* Brand Logo & Name */}
          {isCollapsed ? (
            <Link
              href="/provider/dashboard"
              onClick={closeMobile}
              title="ServiceHub Provider Portal"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground shadow-xs"
            >
              S
            </Link>
          ) : (
            <div className="flex flex-col gap-1 overflow-hidden" onClick={closeMobile}>
              <Logo href="/provider/dashboard" size="sm" />
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Provider</span>
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
            </div>
          )}

          {/* Desktop Collapse Toggle Button (When Expanded) */}
          {!isCollapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggle}
              className="hidden md:flex h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}

          {/* Mobile Close Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={closeMobile}
            className="flex md:hidden h-8 w-8 text-muted-foreground hover:text-foreground"
            title="Close menu"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Collapsed Mode Expand Button */}
        {isCollapsed && (
          <div className="hidden md:flex shrink-0 justify-center py-2 border-b border-border/40">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggle}
              className="h-7 w-7 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-5 px-3 py-4">
          {SIDEBAR_SECTIONS.map((section, idx) => (
            <div key={idx} className="space-y-1">
              {/* Section Header */}
              {section.title && (
                <div className="px-2">
                  {isCollapsed ? (
                    <div className="my-2 border-t border-border/50" />
                  ) : (
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground/70 mb-1.5">
                      {section.title}
                    </p>
                  )}
                </div>
              )}

              {/* Items */}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/provider/dashboard" &&
                      item.href !== "/" &&
                      pathname?.startsWith(item.href));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMobile}
                      title={isCollapsed ? item.title : undefined}
                      className={`group relative flex items-center rounded-xl text-sm font-medium transition-all ${
                        isCollapsed
                          ? "h-11 w-11 mx-auto justify-center"
                          : "h-11 px-3.5 gap-3"
                      } ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-2xs font-semibold"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      />

                      {!isCollapsed && (
                        <div className="flex flex-1 items-center justify-between overflow-hidden">
                          <span className="truncate">{item.title}</span>
                          {(liveBadge(item.href) ?? item.badge) && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                                isActive
                                  ? "bg-primary-foreground/20 text-primary-foreground"
                                  : "bg-primary/10 text-primary"
                              }`}
                            >
                              {liveBadge(item.href) ?? item.badge}
                            </span>
                          )}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom User Card / Footer */}
      <div className="border-t border-border/60 p-3 space-y-2">
        <Link
          href="/account"
          onClick={closeMobile}
          title="Switch to customer view"
          className={`flex items-center rounded-xl border border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary ${
            isCollapsed ? "mx-auto h-11 w-11 justify-center" : "h-10 gap-2 px-3 text-sm"
          }`}
        >
          <Repeat className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Switch to customer view</span>}
        </Link>
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Link
              href="/provider/p_profile"
              onClick={closeMobile}
              title={user?.name || "Provider Profile"}
              className="group block"
            >
              <Avatar className="h-9 w-9 border border-border group-hover:border-primary transition-colors">
                <AvatarImage src={user?.image || ""} alt={user?.name || "User"} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => logout("/signin")}
              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 p-2.5">
            <Link
              href="/provider/p_profile"
              onClick={closeMobile}
              className="flex items-center gap-2.5 overflow-hidden flex-1 group"
            >
              <Avatar className="h-9 w-9 border border-border group-hover:border-primary transition-colors shrink-0">
                <AvatarImage src={user?.image || ""} alt={user?.name || "User"} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="overflow-hidden text-left">
                <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                  {user?.name || "Service Partner"}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground truncate">
                  <Sparkles className="h-3 w-3 text-primary shrink-0" />
                  <span className="truncate">Verified Partner</span>
                </div>
              </div>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => logout("/signin")}
              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg shrink-0 ml-1"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-border/60 bg-card transition-all duration-300 ease-in-out sticky top-0 h-screen z-30 ${
          isCollapsed ? "w-[80px]" : "w-72"
        } ${className}`}
      >
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs md:hidden"
          onClick={closeMobile}
        />
      )}

      {/* Mobile Sliding Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-card border-r border-border shadow-xl md:hidden transition-transform duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {renderNavContent()}
      </div>
    </>
  );
}

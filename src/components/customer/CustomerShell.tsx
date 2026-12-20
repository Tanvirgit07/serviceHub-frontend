"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useLogout } from "@/features/auth/hooks/useAuth";
import Logo from "@/components/shared/Logo";
import { SidebarProvider, useSidebar } from "@/components/shared/Sidebar";
import {
  LayoutDashboard, ShoppingBag, CalendarDays, CalendarRange, Heart, MessageCircle,
  Bell, Star, MapPin, User, Settings, LifeBuoy, LogOut, Menu, Plus, Repeat, ChevronLeft,
  ChevronDown, PanelLeft, Search, ExternalLink, Sparkles, X, CheckCheck,
  Banknote, RefreshCcw, CircleDot, CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { USE_BACKEND_NOTIFICATIONS, USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { useUnreadCounts } from "@/features/notifications/hooks";
import RealtimeProvider from "@/features/notifications/RealtimeProvider";
import NotificationBellLive from "@/components/notifications/NotificationBellLive";
import MessageBellLive from "@/components/notifications/MessageBellLive";
import {
  CURRENT_CUSTOMER, INITIAL_NOTIFICATIONS, INITIAL_THREADS, getInitials,
  type NotificationItem, type NotificationType,
} from "@/data/customerData";

interface NavItem { title: string; href: string; icon: React.ElementType; badge?: number }
interface NavSection { title: string; items: NavItem[] }

const dummyMessages = INITIAL_THREADS.reduce((n, t) => n + t.unread, 0);
const dummyNotifications = INITIAL_NOTIFICATIONS.filter((n) => !n.read).length;

const buildSections = (unreadMessages: number, unreadNotifications: number): NavSection[] => [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/account", icon: LayoutDashboard },
      { title: "My Orders", href: "/account/my-orders", icon: ShoppingBag },
      { title: "My Bookings", href: "/account/bookings", icon: CalendarDays },
      { title: "Service Requests", href: "/account/requests", icon: Sparkles },
      ...(USE_BACKEND_PAYMENTS ? [{ title: "Payments", href: "/account/payments", icon: CreditCard }] : []),
      { title: "Calendar", href: "/account/calendar", icon: CalendarRange },
    ],
  },
  {
    title: "Engage",
    items: [
      { title: "Favorites", href: "/account/favorites", icon: Heart },
      { title: "Messages", href: "/account/messages", icon: MessageCircle, badge: unreadMessages },
      { title: "Notifications", href: "/account/notifications", icon: Bell, badge: unreadNotifications },
      { title: "My Reviews", href: "/account/reviews", icon: Star },
    ],
  },
  {
    title: "Account",
    items: [
      { title: "My Addresses", href: "/account/addresses", icon: MapPin },
      { title: "Profile", href: "/account/profile", icon: User },
      { title: "Settings", href: "/account/settings", icon: Settings },
      { title: "Help & Support", href: "/account/support", icon: LifeBuoy },
    ],
  },
];

const NOTIF_ICONS: Record<NotificationType, React.ElementType> = {
  booking: CalendarDays,
  payment: Banknote,
  message: MessageCircle,
  review: Star,
  refund: RefreshCcw,
  system: Sparkles,
};

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/account") return pathname === "/account";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function pageTitle(pathname: string | null): string {
  const all = buildSections(0, 0).flatMap((s) => s.items);
  const match = [...all].reverse().find((i) => isActive(pathname, i.href));
  return match?.title ?? "Dashboard";
}

function useCustomer() {
  const { data: session } = useSession();
  const u = session?.user;
  return {
    name: u?.name || CURRENT_CUSTOMER.name,
    email: u?.email || CURRENT_CUSTOMER.email,
    image: (u?.image as string | undefined) || CURRENT_CUSTOMER.avatar,
    isProvider: String(u?.role || "").toUpperCase() === "PROVIDER",
  };
}

/* -------------------------------------------------------------------------- */
/* Sidebar                                                                     */
/* -------------------------------------------------------------------------- */

function NavContent({ collapsed, onNavigate, onToggle }: { collapsed: boolean; onNavigate?: () => void; onToggle?: () => void }) {
  const pathname = usePathname();
  const { logout } = useLogout();
  const me = useCustomer();
  const counts = useUnreadCounts();
  const sections = buildSections(USE_BACKEND_NOTIFICATIONS ? counts.data?.messages ?? 0 : dummyMessages, USE_BACKEND_NOTIFICATIONS ? counts.data?.notifications ?? 0 : dummyNotifications);

  return (
    <div className="flex h-full flex-col justify-between overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Brand */}
        <div className={cn("flex h-16 shrink-0 items-center border-b border-border/60 transition-all duration-300", collapsed ? "justify-center px-2" : "justify-between px-4")}>
          {collapsed ? (
            onToggle ? (
              <button type="button" onClick={onToggle} title="Expand sidebar" className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground shadow-xs transition-opacity hover:opacity-90">S</button>
            ) : (
              <Link href="/" onClick={onNavigate} title="ServiceHub" className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground shadow-xs">S</Link>
            )
          ) : (
            <div className="flex flex-col gap-0.5 overflow-hidden" onClick={onNavigate}>
              <Logo href="/" size="sm" className="[&_img]:!h-[34px]" />
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Customer <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
            </div>
          )}
          {!collapsed && onToggle && (
            <Button variant="ghost" size="icon" onClick={onToggle} title="Collapse sidebar" className="hidden h-8 w-8 text-muted-foreground hover:text-foreground md:flex">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Primary action */}
        <div className={cn("shrink-0 pt-4", collapsed ? "px-2" : "px-4")}>
          <Button
            asChild
            className={cn(
              "rounded-lg bg-slate-900 text-white shadow-none hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200",
              collapsed ? "mx-auto h-10 w-10 p-0" : "h-10 w-full gap-2 text-sm font-semibold",
            )}
          >
            <Link href="/services" onClick={onNavigate} title="Book a service">
              <Plus className="h-4 w-4" />
              {!collapsed && "Book a service"}
            </Link>
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 py-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {sections.map((section) => (
            <div key={section.title} className="space-y-1">
              <div className="px-2">
                {collapsed ? (
                  <div className="my-2 border-t border-border/50" />
                ) : (
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground/70">{section.title}</p>
                )}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.title : undefined}
                    className={cn(
                      "group relative flex items-center rounded-lg text-sm font-medium transition-colors",
                      collapsed ? "mx-auto h-10 w-10 justify-center" : "h-10 gap-3 px-3",
                      active
                        ? "bg-primary font-semibold text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate">{item.title}</span>
                        {!!item.badge && (
                          <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold leading-none", active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary")}>
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                    {collapsed && !!item.badge && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-card" />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Footer */}
      <div className="shrink-0 space-y-2 border-t border-border/60 p-3">
        {me.isProvider && (
          <Link
            href="/provider/dashboard"
            onClick={onNavigate}
            title="Switch to provider dashboard"
            className={cn(
              "flex items-center rounded-lg border border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary",
              collapsed ? "mx-auto h-10 w-10 justify-center" : "h-10 gap-2 px-3 text-sm"
            )}
          >
            <Repeat className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Switch to provider dashboard</span>}
          </Link>
        )}

        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Link href="/account/profile" onClick={onNavigate} title={me.name}>
              <Avatar className="h-9 w-9 border border-border transition-colors hover:border-primary">
                <AvatarImage src={me.image} alt={me.name} />
                <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(me.name)}</AvatarFallback>
              </Avatar>
            </Link>
            <Button variant="ghost" size="icon" title="Sign out" onClick={() => logout("/")} className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 p-2.5">
            <Link href="/account/profile" onClick={onNavigate} className="group flex min-w-0 flex-1 items-center gap-2.5">
              <Avatar className="h-9 w-9 shrink-0 border border-border transition-colors group-hover:border-primary">
                <AvatarImage src={me.image} alt={me.name} />
                <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(me.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 text-left">
                <p className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">{me.name}</p>
                <p className="truncate text-xs text-muted-foreground">{me.email}</p>
              </div>
            </Link>
            <Button variant="ghost" size="icon" title="Sign out" onClick={() => logout("/")} className="ml-1 h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Header                                                                      */
/* -------------------------------------------------------------------------- */

function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useLogout();
  const me = useCustomer();
  const sidebar = useSidebar();

  const [query, setQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS.slice(0, 4));
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const unread = notifs.filter((n) => !n.read).length;

  const toggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) sidebar.toggleMobileOpen();
    else sidebar.toggleCollapse();
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/services?search=${encodeURIComponent(q)}` : "/services");
  };

  const menuItem = "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted";

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between gap-3 border-b border-border/60 bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6">
      {/* Left */}
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" onClick={toggleSidebar} title="Toggle sidebar" className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <PanelLeft className="hidden h-4 w-4 md:block" />
          <Menu className="block h-5 w-5 md:hidden" />
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">{pageTitle(pathname)}</h1>
          <p className="hidden truncate text-[11px] text-muted-foreground sm:block">Welcome back, {me.name.split(" ")[0]}</p>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={submitSearch} className="mx-4 hidden max-w-md flex-1 lg:block">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services, providers…"
            aria-label="Search services"
            className="h-10 w-full rounded-xl border border-border/70 bg-muted/40 pl-10 pr-4 text-xs text-foreground outline-none transition-all placeholder:text-muted-foreground/80 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/15"
          />
        </div>
      </form>

      {/* Right */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <Button asChild variant="outline" size="sm" className="hidden h-9 gap-1.5 rounded-xl border-border/80 text-xs sm:inline-flex">
          <Link href="/services">
            Marketplace <ExternalLink className="h-3 w-3 text-muted-foreground" />
          </Link>
        </Button>

        {/* Messages & Notifications */}
        {USE_BACKEND_NOTIFICATIONS && <MessageBellLive allHref="/account/messages" />}
        {USE_BACKEND_NOTIFICATIONS ? (
          <NotificationBellLive allHref="/account/notifications" />
        ) : (
        <div className="relative" ref={notifRef}>
          <Button variant="ghost" size="icon" onClick={() => setNotifOpen((v) => !v)} title="Notifications" className="relative h-9 w-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
            )}
          </Button>

          {notifOpen && (
            <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-3 animate-in fade-in zoom-in-95 duration-150">
              <div className="mb-2 flex items-center justify-between border-b border-border/60 px-1 pb-2.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-foreground">Notifications</h3>
                  {unread > 0 && <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{unread} new</span>}
                </div>
                {unread > 0 && (
                  <button type="button" onClick={() => setNotifs((p) => p.map((n) => ({ ...n, read: true })))} className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                    <CheckCheck className="h-3 w-3" /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 space-y-1 overflow-y-auto">
                {notifs.map((n) => {
                  const Icon = NOTIF_ICONS[n.type] ?? CircleDot;
                  return (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => setNotifOpen(false)}
                      className={cn("flex items-start gap-3 rounded-xl p-2.5 text-xs transition-colors", n.read ? "text-muted-foreground hover:bg-muted/40" : "bg-muted/30 font-medium text-foreground hover:bg-muted/60")}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{n.title}</span>
                        <span className="mt-0.5 line-clamp-2 block text-[11px] font-normal leading-relaxed text-muted-foreground">{n.body}</span>
                        <span className="mt-1 block text-[10px] text-muted-foreground">{n.time}</span>
                      </span>
                      {!n.read && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                    </Link>
                  );
                })}
              </div>
              <div className="mt-2 border-t border-border/60 pt-2 text-center">
                <Link href="/account/notifications" onClick={() => setNotifOpen(false)} className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground">
                  View all notifications →
                </Link>
              </div>
            </div>
          )}
        </div>
        )}

        {/* Profile */}
        <div className="relative" ref={profileRef}>
          <button type="button" onClick={() => setProfileOpen((v) => !v)} className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-muted/60 focus:outline-none">
            <Avatar className="h-8 w-8 border border-border">
              <AvatarImage src={me.image} alt={me.name} />
              <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(me.name)}</AvatarFallback>
            </Avatar>
            <div className="hidden flex-col text-left xl:flex">
              <span className="max-w-[120px] truncate text-xs font-semibold text-foreground">{me.name}</span>
              <span className="text-[10px] text-muted-foreground">Customer</span>
            </div>
            <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground xl:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 z-50 mt-2 w-60 rounded-md border border-border bg-card p-1.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="mb-1 border-b border-border/60 px-3 py-2">
                <p className="truncate text-xs font-bold text-foreground">{me.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{me.email}</p>
              </div>
              <Link href="/account/profile" onClick={() => setProfileOpen(false)} className={menuItem}><User className="h-3.5 w-3.5 text-muted-foreground" />My profile</Link>
              <Link href="/account/settings" onClick={() => setProfileOpen(false)} className={menuItem}><Settings className="h-3.5 w-3.5 text-muted-foreground" />Settings</Link>
              <Link href="/" onClick={() => setProfileOpen(false)} className={menuItem}><ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />Public website</Link>
              {me.isProvider && (
                <Link href="/provider/dashboard" onClick={() => setProfileOpen(false)} className={menuItem}><Repeat className="h-3.5 w-3.5 text-muted-foreground" />Provider dashboard</Link>
              )}
              <div className="mt-1 border-t border-border/60 pt-1">
                <button type="button" onClick={() => logout("/")} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10">
                  <LogOut className="h-3.5 w-3.5" />Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                       */
/* -------------------------------------------------------------------------- */

function ShellInner({ children }: { children: React.ReactNode }) {
  const sidebar = useSidebar();

  return (
    <RealtimeProvider>
    <div className="flex min-h-screen bg-muted/20 text-foreground">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-border/60 bg-card transition-all duration-300 ease-in-out md:flex",
          sidebar.isCollapsed ? "w-[72px]" : "w-64"
        )}
      >
        <NavContent collapsed={sidebar.isCollapsed} onToggle={sidebar.toggleCollapse} />
      </aside>

      {/* Mobile drawer */}
      <Sheet open={sidebar.isMobileOpen} onOpenChange={sidebar.setIsMobileOpen}>
        <SheetContent side="left" className="w-64 p-0 md:hidden [&>button]:hidden">
          <SheetTitle className="sr-only">Customer navigation</SheetTitle>
          <div className="relative h-full">
            <Button variant="ghost" size="icon" onClick={sidebar.closeMobile} title="Close menu" className="absolute right-3 top-3 z-10 h-8 w-8 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </Button>
            <NavContent collapsed={false} onNavigate={sidebar.closeMobile} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1">{children}</main>
      </div>
    </div>
    </RealtimeProvider>
  );
}

export default function CustomerShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <ShellInner>{children}</ShellInner>
    </SidebarProvider>
  );
}

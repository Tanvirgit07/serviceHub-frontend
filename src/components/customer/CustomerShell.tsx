"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useLogout } from "@/features/auth/hooks/useAuth";
import {
  Wrench, LayoutDashboard, ShoppingBag, CalendarDays, CalendarRange, Heart, MessageCircle,
  Bell, Star, MapPin, User, Settings, LifeBuoy, LogOut, Menu, Plus, Home, ChevronDown, Repeat,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { CURRENT_CUSTOMER, INITIAL_NOTIFICATIONS, INITIAL_THREADS, getInitials } from "@/data/customerData";

interface NavItem { title: string; href: string; icon: React.ElementType; badge?: number }
interface NavSection { title: string; items: NavItem[] }

const unreadMessages = INITIAL_THREADS.reduce((n, t) => n + t.unread, 0);
const unreadNotifications = INITIAL_NOTIFICATIONS.filter((n) => !n.read).length;

const SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/account", icon: LayoutDashboard },
      { title: "My Orders", href: "/account/my-orders", icon: ShoppingBag },
      { title: "My Bookings", href: "/account/bookings", icon: CalendarDays },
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

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/account") return pathname === "/account";
  return pathname === href || pathname.startsWith(`${href}/`);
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

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { logout } = useLogout();
  const me = useCustomer();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-border/60 px-5">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Wrench className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-tight">Service<span className="font-extrabold text-primary">Hub</span></span>
            <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Customer <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
          </div>
        </Link>
      </div>

      <div className="px-4 pt-4">
        <Button asChild className="w-full justify-center gap-2 rounded-xl shadow-sm">
          <Link href="/services" onClick={onNavigate}><Plus className="h-4 w-4" />Book a service</Link>
        </Button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {SECTIONS.map((section) => (
          <div key={section.title} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">{section.title}</p>
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex h-9 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-all",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{item.title}</span>
                  {!!item.badge && (
                    <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none", active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary text-primary-foreground")}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-border/60 p-3 space-y-2">
        {me.isProvider && (
          <Link href="/provider/dashboard" onClick={onNavigate} className="flex h-9 items-center gap-2 rounded-xl border border-dashed border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary">
            <Repeat className="h-4 w-4" />Switch to provider dashboard
          </Link>
        )}
        <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-2.5">
          <Avatar className="h-9 w-9 border border-border">
            <AvatarImage src={me.image} alt={me.name} />
            <AvatarFallback className="text-xs font-semibold">{getInitials(me.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{me.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{me.email}</p>
          </div>
          <Button variant="ghost" size="icon" title="Sign out" onClick={() => logout("/")} className="h-8 w-8 text-muted-foreground hover:text-destructive">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function pageTitle(pathname: string | null): string {
  const all = SECTIONS.flatMap((s) => s.items);
  const match = [...all].reverse().find((i) => isActive(pathname, i.href));
  return match?.title ?? "Dashboard";
}

export default function CustomerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const me = useCustomer();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-muted/30 text-foreground">
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 border-r border-border/60 bg-card lg:block">
        <NavContent />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[280px] p-0 lg:hidden">
          <SheetTitle className="sr-only">Customer navigation</SheetTitle>
          <NavContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/60 bg-background/85 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{pageTitle(pathname)}</p>
            <p className="hidden text-[11px] text-muted-foreground sm:block">Welcome back, {me.name.split(" ")[0]}</p>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden gap-1.5 sm:inline-flex">
              <Link href="/"><Home className="h-4 w-4" />Website</Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <Link href="/account/notifications">
                <Bell className="h-[18px] w-[18px]" />
                {unreadNotifications > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />}
              </Link>
            </Button>
            <Link href="/account/profile" className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2.5 transition-colors hover:bg-muted">
              <Avatar className="h-7 w-7">
                <AvatarImage src={me.image} alt={me.name} />
                <AvatarFallback className="text-[10px] font-semibold">{getInitials(me.name)}</AvatarFallback>
              </Avatar>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

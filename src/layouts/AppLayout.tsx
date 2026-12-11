import {
  CalendarDays,
  Bell,
  Home,
  LayoutDashboard,
  Lightbulb,
  LogIn,
  LogOut,
  Map,
  Medal,
  Ellipsis,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Trophy,
  User,
  Users,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useGoogleAnalyticsPageTracking } from "../shared/analytics/googleAnalytics";
import { CookieConsentBanner } from "../shared/components/CookieConsentBanner";
import { WelcomeTour } from "../features/onboarding/components/WelcomeTour";
import { useAuth } from "../features/auth/context/AuthContext";
import { usePendingIncomingFriendRequests } from "../features/friends/hooks/usePendingIncomingFriendRequests";
import { useUnreadNotifications } from "../features/notifications/hooks/useUnreadNotifications";

interface NavItem {
  label: string;
  path: string;
  icon: typeof Home;
  end?: boolean;
}

function getDesktopNavClasses(isActive: boolean) {
  return [
    "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors group-data-[collapsed=true]/sidebar:justify-center group-data-[collapsed=true]/sidebar:px-0",
    isActive
      ? "bg-white text-slate-950 shadow-[0_8px_24px_rgba(2,6,23,0.2)] ring-1 ring-white/70"
      : "text-slate-300 hover:bg-white/10 hover:text-white",
  ].join(" ");
}

function getBottomNavClasses(isActive: boolean) {
  return [
    "group flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-0.5 transition-colors",
    isActive ? "is-current text-white" : "text-blue-100 hover:bg-white/10 active:bg-white/15",
  ].join(" ");
}

function getMobileNavClasses(isActive: boolean) {
  return [
    "group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200",
    isActive
      ? "bg-white text-slate-950 shadow-sm ring-1 ring-white/70"
      : "text-slate-300 hover:bg-white/10 hover:text-white",
  ].join(" ");
}

export function AppLayout() {
  const { t } = useTranslation();
  const { isAuthenticated, isAdmin, loading, profile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  useGoogleAnalyticsPageTracking();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDialogElement>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("sandset:sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const sidebarToggleLabel = t(sidebarCollapsed ? "nav.expandSidebar" : "nav.collapseSidebar");
  const SidebarToggleIcon = sidebarCollapsed ? PanelLeftOpen : PanelLeftClose;
  const isOnboardingRoute = location.pathname === "/onboarding/competitive-rating";
  const onboardingMode = new URLSearchParams(location.search).get("mode");
  const isRankingOnboardingMode = onboardingMode === "rating";
  const pendingFriendRequestCount = usePendingIncomingFriendRequests(profile?.id);
  const unreadNotificationCount = useUnreadNotifications(profile?.id);

  function toggleSidebar() {
    const collapsed = !sidebarCollapsed;
    setSidebarCollapsed(collapsed);
    try {
      localStorage.setItem("sandset:sidebar-collapsed", String(collapsed));
    } catch {
      // The control remains usable without local storage.
    }
  }

  async function handleLogout() {
    try {
      await logout();
      setIsMobileMenuOpen(false);
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  useEffect(() => {
    const menu = mobileMenuRef.current;
    if (!isMobileMenuOpen || !menu) return;

    const previousOverflow = document.body.style.overflow;
    menu.showModal();
    document.body.style.overflow = "hidden";

    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setIsMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);

    return () => {
      menu.close();
      desktop.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  }, [location.pathname]);

  useEffect(() => {
    if (loading || !isAuthenticated || !profile) {
      return;
    }

    const hasBasicOnboarding = Boolean(
      profile.country && profile.preferredMatchMode
    );

    if (!hasBasicOnboarding && !isOnboardingRoute) {
      const redirectTarget = `${location.pathname}${location.search}`;
      navigate(
        `/onboarding/competitive-rating?redirect=${encodeURIComponent(
          redirectTarget
        )}`,
        { replace: true }
      );
      return;
    }

    if (
      hasBasicOnboarding &&
      isOnboardingRoute &&
      !isRankingOnboardingMode
    ) {
      const params = new URLSearchParams(location.search);
      const redirectTarget = params.get("redirect");

      navigate(
        redirectTarget && redirectTarget !== "/onboarding/competitive-rating"
          ? redirectTarget
          : "/profile",
        { replace: true }
      );
    }
  }, [
    isAuthenticated,
    isOnboardingRoute,
    isRankingOnboardingMode,
    loading,
    location.pathname,
    location.search,
    navigate,
    profile,
  ]);

  const publicNavItems: NavItem[] = [
    { label: t("nav.home"), path: "/", icon: Home, end: true },
    { label: t("nav.events"), path: "/events", icon: Trophy },
    { label: t("nav.ranking"), path: "/ranking", icon: Medal },
    { label: t("nav.map"), path: "/map", icon: Map },
    { label: t("nav.calendar"), path: "/calendar", icon: CalendarDays },
  ];

  const authenticatedNavItems: NavItem[] = [
    { label: t("nav.ideas"), path: "/feature-requests", icon: Lightbulb },
    { label: t("nav.friends"), path: "/friends", icon: Users },
    { label: t("nav.notifications"), path: "/notifications", icon: Bell },
    { label: t("nav.profile"), path: "/profile", icon: User },
    { label: t("nav.settings"), path: "/settings", icon: Settings },
  ];

  const adminNavItems: NavItem[] = [
    { label: t("nav.admin"), path: "/admin", icon: LayoutDashboard },
  ];

  const desktopNavItems = [
    ...publicNavItems,
    ...(isAuthenticated ? authenticatedNavItems : []),
    ...(isAdmin ? adminNavItems : []),
  ];

  const bottomNavItems = [
    publicNavItems[0],
    publicNavItems[1],
    publicNavItems[3],
    publicNavItems[4],
  ];
  const mobileNavItems = desktopNavItems.filter(
    (item) => !bottomNavItems.includes(item) && item.path !== "/notifications"
  );
  const showFriendsNotification = pendingFriendRequestCount > 0;

  return (
    <div className="app-surface app-min-h-screen lg:flex">
      <header className="app-mobile-header fixed inset-x-0 top-0 z-[2100] overflow-hidden border-b border-slate-900/10 sandset-dark-surface shadow-lg shadow-slate-950/10 backdrop-blur-xl lg:hidden">
        <div className="relative flex min-h-14 items-center justify-between gap-3 px-3 py-1.5">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <img
              src="/logo.png"
              alt={t("app.name")}
              className="h-9 w-9 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-blue-300">
                {t("app.name")}
              </p>
              <p className="truncate text-sm font-bold text-white">
                {t("app.tagline")}
              </p>
            </div>
          </Link>
          {isAuthenticated && (
            <NavLink
              to="/notifications"
              aria-label={unreadNotificationCount > 0
                ? t("nav.unreadNotifications", { count: unreadNotificationCount })
                : t("nav.notifications")}
              className={({ isActive }) => `relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${isActive ? "bg-blue-100 text-blue-950" : "bg-white/10 text-white hover:bg-white/20"}`}
            >
              <Bell size={20} aria-hidden="true" />
              {unreadNotificationCount > 0 && (
                <span aria-hidden="true" className="absolute right-0 top-0 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
                  {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                </span>
              )}
            </NavLink>
          )}
        </div>
      </header>

      <aside
        data-collapsed={sidebarCollapsed}
        className={`sandset-dark-surface group/sidebar fixed left-0 top-0 z-40 hidden h-dvh overflow-y-auto overflow-x-hidden lg:flex lg:flex-col ${sidebarCollapsed ? "w-20" : "w-64"}`}
      >

        <div className="relative flex min-h-full flex-col p-4 group-data-[collapsed=true]/sidebar:p-2">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3 group-data-[collapsed=true]/sidebar:flex-col">
            <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label={t("app.name")}>
              <img src="/logo.png" alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
              <span className="truncate text-base font-black tracking-wide text-white group-data-[collapsed=true]/sidebar:hidden">
                {t("app.name")}
              </span>
            </Link>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-controls="desktop-navigation"
              aria-expanded={!sidebarCollapsed}
              aria-label={sidebarToggleLabel}
              title={sidebarToggleLabel}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-blue-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <SidebarToggleIcon size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-2.5 group-data-[collapsed=true]/sidebar:hidden">
            {profile ? (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-black text-white">
                  {profile.fullName.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {profile.fullName}
                  </p>
                  <p className="mt-1 text-xs font-medium uppercase tracking-widest text-slate-400">
                    {t(`roles.${profile.role}`)}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-white">{t("nav.welcomeTitle")}</p>
                <p className="mt-1 text-sm text-slate-300">
                  {t("nav.welcomeBody")}
                </p>
              </div>
            )}
          </div>

          <nav id="desktop-navigation" className="mt-3 flex-1 space-y-1">
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const shouldShowNotification =
                (item.path === "/friends" && showFriendsNotification) ||
                (item.path === "/notifications" && unreadNotificationCount > 0);

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  aria-label={item.label}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) => getDesktopNavClasses(isActive)}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition group-hover:bg-white/15">
                    <Icon size={18} />
                  </span>
                  <span className="group-data-[collapsed=true]/sidebar:hidden">{item.label}</span>
                  {shouldShowNotification ? (
                    item.path === "/notifications" ? (
                      <span className="ml-auto min-w-6 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-[10px] font-black text-white group-data-[collapsed=true]/sidebar:absolute group-data-[collapsed=true]/sidebar:right-0.5 group-data-[collapsed=true]/sidebar:top-0.5">
                        {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="ml-auto h-2.5 w-2.5 rounded-full bg-rose-500 group-data-[collapsed=true]/sidebar:absolute group-data-[collapsed=true]/sidebar:right-2 group-data-[collapsed=true]/sidebar:top-2"
                      />
                    )
                  ) : null}
                </NavLink>
              );
            })}
          </nav>

          <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-2 backdrop-blur">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                aria-label={t("nav.logout")}
                title={sidebarCollapsed ? t("nav.logout") : undefined}
                className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-red-500 hover:text-white group-data-[collapsed=true]/sidebar:justify-center group-data-[collapsed=true]/sidebar:px-0"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
                  <LogOut size={18} />
                </span>
                <span className="group-data-[collapsed=true]/sidebar:hidden">{t("nav.logout")}</span>
              </button>
            ) : (
              <div className="space-y-2">
                <NavLink
                  to="/login"
                  aria-label={t("nav.login")}
                  title={sidebarCollapsed ? t("nav.login") : undefined}
                  className={({ isActive }) => getDesktopNavClasses(isActive)}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
                    <LogIn size={18} />
                  </span>
                  <span className="group-data-[collapsed=true]/sidebar:hidden">{t("nav.login")}</span>
                </NavLink>

                <NavLink
                  to="/register"
                  aria-label={t("nav.register")}
                  title={sidebarCollapsed ? t("nav.register") : undefined}
                  className={({ isActive }) => getDesktopNavClasses(isActive)}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
                    <UserPlus size={18} />
                  </span>
                  <span className="group-data-[collapsed=true]/sidebar:hidden">{t("nav.register")}</span>
                </NavLink>
              </div>
            )}
          </div>
        </div>
      </aside>

      <dialog
        ref={mobileMenuRef}
        id="mobile-more-menu"
        aria-label={t("nav.more")}
        onCancel={(event) => {
          event.preventDefault();
          setIsMobileMenuOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setIsMobileMenuOpen(false);
        }}
        className="app-safe-bottom sandset-dark-surface fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-lg overflow-hidden rounded-t-3xl text-white shadow-2xl backdrop:bg-slate-950/55 lg:hidden"
      >
        <div className="flex max-h-[calc(85dvh-var(--safe-area-bottom))] flex-col overscroll-contain">
          <div className="relative border-b border-white/10 px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              {profile ? (
                <Link
                  to="/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white/8 p-3 ring-1 ring-white/10 transition hover:bg-white/12"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-lg font-black text-white shadow-lg shadow-blue-950/30">
                    {profile.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-white">
                      {profile.fullName}
                    </p>
                    <p className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] text-blue-300">
                      {t(`roles.${profile.role}`)}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="min-w-0 flex-1 rounded-2xl bg-white/8 p-3 ring-1 ring-white/10">
                  <p className="text-sm font-black text-white">{t("nav.welcomeShort")}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-300">
                    {t("nav.welcomeBody")}
                  </p>
                </div>
              )}
              <button
                type="button"
                aria-label={t("nav.closeMenu")}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white transition hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <nav className="relative min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 py-3 [scrollbar-gutter:stable]">
            {mobileNavItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) => getMobileNavClasses(isActive)}
                  aria-label={item.label}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                  {item.path === "/friends" && showFriendsNotification ? (
                    <span
                      aria-hidden="true"
                      className="ml-auto h-2.5 w-2.5 rounded-full bg-rose-500"
                    />
                  ) : null}
                </NavLink>
              );
            })}
          </nav>

          <div className="relative border-t border-white/10 px-4 py-4">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-100 transition hover:bg-red-500/25"
              >
                <LogOut size={18} />
                {t("nav.logout")}
              </button>
            ) : (
              <div className="space-y-2">
                <NavLink
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) => getMobileNavClasses(isActive)}
                >
                  <LogIn size={18} />
                  <span>{t("nav.login")}</span>
                </NavLink>

                <NavLink
                  to="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) => getMobileNavClasses(isActive)}
                >
                  <UserPlus size={18} />
                  <span>{t("nav.register")}</span>
                </NavLink>
              </div>
            )}
          </div>
        </div>
      </dialog>

      <main className={`app-min-h-screen min-w-0 flex-1 ${sidebarCollapsed ? "lg:ml-20" : "lg:ml-64"}`}>
        <div className="app-content-shell mx-auto w-full max-w-[1600px]">
          {!loading && isAuthenticated && profile?.country && profile.preferredMatchMode && !isOnboardingRoute && (
            <WelcomeTour key={profile.id} profileId={profile.id} />
          )}
          <Outlet />
        </div>
      </main>

      <nav
        aria-label={t("nav.mainNavigation")}
        className="app-bottom-nav sandset-dark-surface fixed inset-x-0 bottom-0 z-[2000] border-t border-white/10 shadow-[0_-4px_20px_rgba(9,39,51,0.16)] lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch gap-1">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) => getBottomNavClasses(isActive)}
              >
                <span className="flex h-7 w-11 max-w-full items-center justify-center rounded-full group-[.is-current]:bg-blue-100 group-[.is-current]:text-blue-950">
                  <Icon size={19} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="max-w-full truncate text-[11px] leading-4 font-semibold group-[.is-current]:font-bold">{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className={getBottomNavClasses(isMobileMenuOpen || mobileNavItems.some((item) => location.pathname === item.path || location.pathname.startsWith(item.path + "/")))}
            aria-label={t("nav.openMenu")}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-more-menu"
            aria-haspopup="dialog"
          >
            <span className="flex h-7 w-11 max-w-full items-center justify-center rounded-full group-[.is-current]:bg-blue-100 group-[.is-current]:text-blue-950">
              <Ellipsis size={19} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="max-w-full truncate text-[11px] leading-4 font-semibold group-[.is-current]:font-bold">{t("nav.more")}</span>
          </button>
        </div>
      </nav>

      <CookieConsentBanner />
    </div>
  );
}

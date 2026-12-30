import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Sparkles,
  QrCode,
  MessageSquareHeart,
  BarChart3,
  Languages,
  Store,
  CreditCard,
  Settings,
  Bell,
  Plus,
  Search,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { api } from '../lib/api';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
  { to: '/reviews', label: 'Reviews', icon: MessageSquareHeart },
  { to: '/services', label: 'Services', icon: Sparkles },
  { to: '/qr-codes', label: 'QR Codes', icon: QrCode },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/languages', label: 'Languages', icon: Languages },
  { to: '/business', label: 'Business', icon: Store },
  { to: '/pricing', label: 'Pricing', icon: CreditCard },
];

export function AppShell({ children, title, subtitle }) {
  const { user, businesses, activeBusiness, selectBusiness, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [bizMenuOpen, setBizMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewCode, setPreviewCode] = useState('');

  useEffect(() => {
    let active = true;
    if (!activeBusiness?.id) {
      setPreviewCode('');
      return () => {
        active = false;
      };
    }
    api
      .listQrCodes(activeBusiness.id)
      .then((qrs) => {
        if (!active || !Array.isArray(qrs)) return;
        const firstActive = qrs.find((q) => q.enabled) || qrs[0];
        setPreviewCode(firstActive?.code || '');
      })
      .catch(() => {
        if (active) setPreviewCode('');
      });
    return () => {
      active = false;
    };
  }, [activeBusiness?.id]);

  const handleOpenNotifs = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setQuickMenuOpen(false);
    if (next && activeBusiness?.id) {
      try {
        const data = await api.getAnalytics(activeBusiness.id, 14);
        setRecentNotifs(data.recentActivity?.slice(0, 6) || []);
      } catch {
        setRecentNotifs([]);
      }
    }
  };

  const handleOpenPreview = async () => {
    if (!activeBusiness?.id) return;
    try {
      const qrs = await api.listQrCodes(activeBusiness.id);
      const firstActive = qrs.find((q) => q.enabled) || qrs[0];
      if (firstActive) {
        window.open(`/r/${firstActive.code}`, '_blank', 'noopener,noreferrer');
      } else {
        navigate('/qr-codes');
      }
    } catch {
      navigate('/qr-codes');
    }
  };

  const initials = (user?.fullName || 'QR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const allSearchItems = [
    ...NAV_ITEMS,
    { to: '/settings', label: 'Settings', icon: Settings },
    { to: '__customer_view__', label: 'Customer View', icon: ExternalLink, isExternal: true },
  ];

  const filteredRoutes = searchQuery.trim()
    ? allSearchItems.filter((i) =>
        i.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : allSearchItems;

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Slim Floating Icon Rail (matching Warm Light reference) */}
      <aside className="hidden lg:flex flex-col items-center justify-between w-[72px] shrink-0 bg-white rounded-[26px] border border-border shadow-rail my-4 ml-4 py-5 sticky top-4 h-[calc(100vh-2rem)]">
        <div className="flex flex-col items-center gap-6">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="hover:scale-105 transition-transform"
            title="Quick Review Overview"
          >
            <BrandLogo size={36} />
          </button>

          <nav className="flex flex-col items-center gap-2" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={`group relative h-11 w-11 rounded-full flex items-center justify-center transition-all ${
                    active
                      ? 'bg-ink text-white shadow-pill'
                      : 'text-ink-muted hover:bg-inset hover:text-ink'
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.1 : 1.8} />
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 absolute left-14 z-40 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1 text-xs font-medium text-white shadow-md transition-opacity">
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
            {previewCode ? (
              <a
                href={`/r/${previewCode}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Customer View"
                aria-label="Customer View"
                className="group relative h-11 w-11 rounded-full flex items-center justify-center transition-all bg-[#EDF3FE] border border-[#CFE0FC] text-[#1D5FD6] hover:bg-[#E1ECFD]"
              >
                <ExternalLink className="h-[18px] w-[18px]" strokeWidth={2} />
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 absolute left-14 z-40 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1 text-xs font-medium text-white shadow-md transition-opacity">
                  Customer View
                </span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleOpenPreview}
                title="Customer View"
                aria-label="Customer View"
                className="group relative h-11 w-11 rounded-full flex items-center justify-center transition-all bg-[#EDF3FE] border border-[#CFE0FC] text-[#1D5FD6] hover:bg-[#E1ECFD]"
              >
                <ExternalLink className="h-[18px] w-[18px]" strokeWidth={2} />
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 absolute left-14 z-40 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1 text-xs font-medium text-white shadow-md transition-opacity">
                  Customer View
                </span>
              </button>
            )}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <NavLink
            to="/settings"
            title="Settings"
            className={`h-10 w-10 rounded-full flex items-center justify-center transition-all ${
              location.pathname === '/settings'
                ? 'bg-ink text-white shadow-pill'
                : 'text-ink-muted hover:bg-inset hover:text-ink'
            }`}
          >
            <Settings className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </NavLink>

          <div className="relative">
            <button
              type="button"
              onClick={handleOpenNotifs}
              title="Recent activity"
              className="relative h-10 w-10 rounded-full flex items-center justify-center text-ink-muted hover:bg-inset hover:text-ink transition-colors"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
              <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-google-orange ring-2 ring-white" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/settings')}
            title={user?.fullName || 'Account'}
            className="mt-1 h-10 w-10 rounded-full bg-[#EDF3FE] border border-[#D4E2FC] text-google-blue text-xs font-bold flex items-center justify-center hover:ring-2 hover:ring-google-blue/25 transition-all"
          >
            {initials}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col px-4 sm:px-6 lg:px-7 py-4">
        {/* Top Bar matching reference horizontal pill layout */}
        <header className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden h-10 w-10 rounded-full bg-white border border-border flex items-center justify-center text-ink shadow-sm shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="lg:hidden shrink-0">
              <BrandLogo size={30} />
            </div>

            {/* Business switcher chip */}
            {activeBusiness && (
              <div className="relative hidden sm:block shrink-0">
                <button
                  type="button"
                  onClick={() => setBizMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full bg-white border border-border px-3 py-2 text-xs 2xl:text-sm font-semibold text-ink hover:bg-inset transition-colors shadow-sm"
                >
                  <span className="h-2 w-2 rounded-full bg-google-green shrink-0" />
                  <span className="max-w-[125px] 2xl:max-w-[170px] truncate">{activeBusiness.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                </button>
                {bizMenuOpen && (
                  <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-white border border-border shadow-xl p-2 z-40">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      Your Businesses
                    </div>
                    {businesses.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          selectBusiness(b.id);
                          setBizMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-sm flex items-center justify-between transition-colors ${
                          b.id === activeBusiness.id ? 'bg-inset font-semibold text-ink' : 'hover:bg-inset/60 text-ink-secondary'
                        }`}
                      >
                        <span className="truncate">{b.name}</span>
                        {b.isDemo && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#FEF8E3] text-[#9A6E00]">
                            Demo
                          </span>
                        )}
                      </button>
                    ))}
                    <div className="border-t border-border mt-1.5 pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setBizMenuOpen(false);
                          navigate('/business');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-google-blue hover:bg-[#EDF3FE] transition-colors"
                      >
                        Manage Business Profile →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Horizontal navigation tabs like reference */}
            <nav className="hidden xl:flex items-center gap-0.5 2xl:gap-1 ml-1 py-1 px-0.5 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {NAV_ITEMS.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`px-2.5 2xl:px-3.5 py-1.5 2xl:py-2 rounded-full text-[13px] 2xl:text-sm whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'font-bold text-ink bg-white border border-border shadow-sm'
                        : 'font-medium text-ink-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0 pl-2">
            {previewCode ? (
              <a
                href={`/r/${previewCode}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#EDF3FE] border border-[#CFE0FC] text-[#1D5FD6] hover:bg-[#E1ECFD] px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                Customer View
              </a>
            ) : (
              <button
                type="button"
                onClick={handleOpenPreview}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#EDF3FE] border border-[#CFE0FC] text-[#1D5FD6] hover:bg-[#E1ECFD] px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                Customer View
              </button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                title="Quick create"
                className="h-10 w-10 rounded-full bg-white border border-border flex items-center justify-center text-ink hover:bg-inset transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" />
              </button>
              {quickMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white border border-border shadow-xl p-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      navigate('/qr-codes?new=1');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium hover:bg-inset flex items-center gap-2.5"
                  >
                    <QrCode className="h-4 w-4 text-google-blue" /> New QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      navigate('/services?new=1');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium hover:bg-inset flex items-center gap-2.5"
                  >
                    <Sparkles className="h-4 w-4 text-google-orange" /> Add Service
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="Jump to page"
              className="h-10 w-10 rounded-full bg-white border border-border flex items-center justify-center text-ink hover:bg-inset transition-colors shadow-sm"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign out"
              className="h-10 w-10 rounded-full bg-white border border-border flex items-center justify-center text-ink-muted hover:text-google-red hover:bg-[#FEF2F2] transition-colors shadow-sm"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Notifications Popover */}
        {notifOpen && (
          <div className="fixed left-20 bottom-16 z-50 w-80 rounded-[22px] bg-white border border-border shadow-2xl p-4 hidden lg:block">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-ink">Latest Activity</h3>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-xs text-ink-muted hover:text-ink"
              >
                Close
              </button>
            </div>
            {recentNotifs.length === 0 ? (
              <p className="text-xs text-ink-muted py-4 text-center">No recent events yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {recentNotifs.map((n) => (
                  <div key={n.id} className="rounded-xl bg-inset px-3 py-2 text-xs">
                    <div className="font-semibold text-ink">{n.title}</div>
                    <div className="text-ink-muted mt-0.5 truncate">{n.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick Search Modal */}
        {searchOpen && (
          <div className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-[2px] flex items-start justify-center pt-24 p-4">
            <div className="w-full max-w-md bg-white rounded-[24px] border border-border shadow-2xl overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                <Search className="h-4 w-4 text-ink-muted" />
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to Overview, QR Codes, Services..."
                  className="flex-1 text-sm outline-none bg-transparent text-ink placeholder:text-ink-muted"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  Esc
                </button>
              </div>
              <div className="p-2 max-h-72 overflow-y-auto">
                {filteredRoutes.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        if (item.isExternal) {
                          if (previewCode) {
                            window.open(`/r/${previewCode}`, '_blank', 'noopener,noreferrer');
                          } else {
                            handleOpenPreview();
                          }
                        } else {
                          navigate(item.to);
                        }
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-ink hover:bg-inset transition-colors"
                    >
                      <Icon className="h-4 w-4 text-ink-secondary" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Mobile Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-ink/30" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <BrandLogo size={32} showText />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="h-8 w-8 rounded-full bg-inset flex items-center justify-center"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {[...NAV_ITEMS, { to: '/settings', label: 'Settings', icon: Settings }].map((item) => {
                    const Icon = item.icon;
                    const active = location.pathname === item.to;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                          active ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-inset'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </NavLink>
                    );
                  })}
                  {previewCode ? (
                    <a
                      href={`/r/${previewCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="mt-2 flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors bg-[#EDF3FE] border border-[#CFE0FC] text-[#1D5FD6] hover:bg-[#E1ECFD]"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      Customer View
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleOpenPreview();
                      }}
                      className="w-full mt-2 flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors bg-[#EDF3FE] border border-[#CFE0FC] text-[#1D5FD6] hover:bg-[#E1ECFD]"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      Customer View
                    </button>
                  )}
                </nav>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-sm font-semibold text-google-red hover:bg-[#FEF2F2]"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </div>
        )}

        {/* Optional Page Heading */}
        {(title || subtitle) && (
          <div className="mb-5">
            {title && <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">{title}</h1>}
            {subtitle && <p className="text-sm text-ink-muted mt-0.5">{subtitle}</p>}
          </div>
        )}

        <main className="flex-1 pb-8">{children}</main>
      </div>
    </div>
  );
}

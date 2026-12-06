import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  ChevronDown,
  Compass,
  Cpu,
  FileText,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import TechBackdrop from './TechBackdrop';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'My Profile', icon: UserIcon },
  { to: '/skills', label: 'Skill Assessment', icon: SlidersHorizontal },
  { to: '/resume', label: 'Resume Analysis', icon: FileText },
  { to: '/jobs', label: 'Job Description Analysis', icon: Briefcase },
  { to: '/skill-gap', label: 'Skill Gap Analysis', icon: GitCompare },
  { to: '/careers', label: 'Career Recommendations', icon: Compass },
  { to: '/roadmap', label: 'AI Roadmap', icon: Map },
  { to: '/courses', label: 'Courses & Certifications', icon: BookOpen },
  { to: '/progress', label: 'Progress Tracking', icon: TrendingUp },
  { to: '/readiness', label: 'Career Readiness', icon: Award },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/profile': 'My Profile',
  '/skills': 'Skill Assessment',
  '/resume': 'Resume Upload & AI Analysis',
  '/jobs': 'Job Description Analysis',
  '/skill-gap': 'AI Skill Gap Analysis',
  '/careers': 'AI Career Recommendations',
  '/roadmap': 'Personalized AI Roadmap',
  '/courses': 'Courses & Certifications',
  '/progress': 'Learning Progress Tracking',
  '/readiness': 'Career Readiness Analytics',
  '/settings': 'Account Settings',
};

export function getInitials(name?: string): string {
  if (!name) return 'SN';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ title: string; description: string; actionPath: string }>
  >([]);

  const currentTitle = ROUTE_TITLES[location.pathname] || 'SkillNova AI';

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard')
      .then((res) => {
        if (active && Array.isArray(res.data?.nextSteps)) {
          setNotifications(res.data.nextSteps);
        }
      })
      .catch(() => {
        // ignore quietly on nav refresh
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen bg-[#030B2B] text-white flex">
      <TechBackdrop />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#030B2B]/88 backdrop-blur-xl text-white border-r border-[#00D4FF]/20 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[#00D4FF]/15">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0066FF]/35 to-[#7028FF]/45 border border-[#00D4FF]/45 shadow-[0_0_18px_rgba(0,212,255,0.28)] flex items-center justify-center text-[#00D4FF] shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight bg-gradient-to-r from-[#00D4FF] via-[#A5C7FF] to-[#7028FF] bg-clip-text text-transparent whitespace-nowrap">
            SkillNova AI
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#0066FF] via-[#4F46E5] to-[#7028FF] text-white border border-[#00D4FF]/45 shadow-[0_0_20px_rgba(0,102,255,0.4)]'
                      : 'text-[#A5C7FF] hover:text-white hover:bg-[#071A46]/70 border border-transparent hover:border-[#0066FF]/30'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#00D4FF]/15">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#A5C7FF] hover:text-white hover:bg-rose-950/50 border border-transparent hover:border-rose-400/35 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#030B2B]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#030B2B]/95 backdrop-blur-xl border-r border-[#00D4FF]/25 text-white flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#00D4FF]/15">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0066FF]/35 to-[#7028FF]/45 border border-[#00D4FF]/45 flex items-center justify-center text-[#00D4FF]">
                  <Cpu className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-lg bg-gradient-to-r from-[#00D4FF] to-[#7028FF] bg-clip-text text-transparent">
                  SkillNova AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-[#A5C7FF] hover:text-white cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-[#0066FF] to-[#7028FF] text-white border border-[#00D4FF]/40 shadow-[0_0_16px_rgba(0,102,255,0.4)]'
                          : 'text-[#A5C7FF] hover:text-white hover:bg-[#071A46]/70'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#00D4FF]/15">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#A5C7FF] hover:text-white hover:bg-rose-950/50 cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#030B2B]/75 backdrop-blur-xl border-b border-[#00D4FF]/20 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#A5C7FF] hover:text-white hover:bg-[#071A46]/80 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="lg:hidden font-display font-bold text-base bg-gradient-to-r from-[#00D4FF] to-[#7028FF] bg-clip-text text-transparent whitespace-nowrap">
                SkillNova AI
              </span>
              <span className="lg:hidden text-[#00D4FF]/40">/</span>
              <h1 className="font-display font-semibold text-base sm:text-lg text-white truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setDropdownOpen(false);
                }}
                className="relative p-2.5 rounded-xl bg-[#071A46]/70 border border-[#00D4FF]/25 text-[#A5C7FF] hover:text-white hover:border-[#00D4FF]/55 transition-colors cursor-pointer"
                aria-label="Action notifications"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="sr-only">{notifications.length} recommended actions</span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#071A46]/95 backdrop-blur-xl border border-[#00D4FF]/30 rounded-2xl shadow-[0_20px_50px_rgba(3,11,43,0.9)] py-2 z-40">
                  <div className="px-4 py-2.5 border-b border-[#00D4FF]/15 flex items-center justify-between">
                    <span className="font-display font-semibold text-sm text-white">
                      Recommended Actions
                    </span>
                    <span className="text-xs text-[#A5C7FF] tabular-nums">
                      {notifications.length} items
                    </span>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="px-4 py-4 text-sm text-[#A5C7FF]">
                      All primary onboarding steps are complete.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#0066FF]/20 max-h-72 overflow-y-auto">
                      {notifications.map((n, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(n.actionPath);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#0066FF]/15 transition-colors cursor-pointer"
                        >
                          <p className="text-sm font-medium text-white">{n.title}</p>
                          <p className="text-xs text-[#A5C7FF] mt-0.5 line-clamp-2">
                            {n.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-[#071A46]/70 border border-[#00D4FF]/25 hover:border-[#00D4FF]/55 transition-colors cursor-pointer"
              >
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.full_name}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-[#00D4FF]/50"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0066FF] to-[#7028FF] text-white text-xs font-semibold flex items-center justify-center">
                    {getInitials(user?.full_name)}
                  </div>
                )}
                <span className="hidden sm:inline text-sm font-medium text-white max-w-[140px] truncate">
                  {user?.full_name || 'Student'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#A5C7FF]" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-[#071A46]/95 backdrop-blur-xl border border-[#00D4FF]/30 rounded-2xl shadow-[0_20px_50px_rgba(3,11,43,0.9)] py-1.5 z-40">
                  <div className="px-4 py-2.5 border-b border-[#00D4FF]/15">
                    <p className="text-sm font-semibold text-white truncate">
                      {user?.full_name}
                    </p>
                    <p className="text-xs text-[#A5C7FF] truncate mt-0.5">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-[#E2EEFF] hover:bg-[#0066FF]/20 cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/profile?edit=true');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-[#E2EEFF] hover:bg-[#0066FF]/20 cursor-pointer"
                  >
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-[#E2EEFF] hover:bg-[#0066FF]/20 cursor-pointer"
                  >
                    Account Settings
                  </button>
                  <div className="border-t border-[#00D4FF]/15 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-950/50 cursor-pointer"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

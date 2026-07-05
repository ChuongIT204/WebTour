import { NavLink, Outlet, Link } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  Database,
  LayoutDashboard,
  LogOut,
  Map,
  Plane,
  Users,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/common/Button";

const adminNav = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Quản lý tour", to: "/admin/tours", icon: Map },
  { label: "Lịch tour", to: "/admin/schedules", icon: CalendarDays },
  { label: "Booking", to: "/admin/bookings", icon: Plane },
  { label: "Thanh toán", to: "/admin/payments", icon: CreditCard },
  { label: "Yêu cầu tour đoàn", to: "/admin/tour-requests", icon: BarChart3 },
  { label: "Người dùng", to: "/admin/users", icon: Users },
  { label: "Dữ liệu nền", to: "/admin/master-data", icon: Database },
];

function navClass({ isActive }) {
  return [
    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold leading-none whitespace-nowrap transition-all duration-200",
    isActive ? "bg-primary-600 text-white shadow-md shadow-primary-600/20" : "text-text-secondary hover:bg-primary-50 hover:text-primary-700",
  ].join(" ");
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[260px_1fr] text-text-primary font-sans">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={[
          "fixed inset-y-0 left-0 z-50 w-[260px] border-r border-border bg-white transition-transform duration-300 lg:static lg:translate-x-0 shadow-xl lg:shadow-none",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        ].join(" ")}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
          <Link to="/admin/dashboard" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white shadow-md shadow-primary-600/20">
              <Plane size={18} />
            </span>
            <div>
              <p className="font-bold text-base text-text-primary leading-none">Tour Admin</p>
              <p className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider mt-1">Hệ thống quản trị</p>
            </div>
          </Link>
          <button 
            type="button" 
            className="rounded-lg p-2 text-text-secondary hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-1 p-3 overflow-y-auto h-[calc(100vh-64px)] scrollbar-hide">
          {adminNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink 
                key={item.to} 
                to={item.to} 
                className={navClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={20} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-border bg-white/80 backdrop-blur-xl px-4 lg:px-6 shadow-sm">
          <div className="flex items-center gap-3">
            <button 
              type="button" 
              className="rounded-lg p-2 text-text-secondary hover:bg-slate-100 lg:hidden transition-colors"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-text-secondary">Xin chào,</p>
              <h1 className="text-base font-bold text-text-primary">{user?.ho_ten || "Quản trị viên"}</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {user?.email && <p className="hidden sm:block max-w-[260px] truncate text-xs font-medium text-text-secondary bg-slate-100 px-3 py-1.5 rounded-lg">{user.email}</p>}
            <Button variant="secondary" size="sm" onClick={() => logout()}>
              <LogOut size={16} />
              <span className="hidden sm:inline">Đăng xuất</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-4 xl:p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

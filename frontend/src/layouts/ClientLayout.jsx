import { Link, NavLink, Outlet } from "react-router-dom";
import { Facebook, Instagram, Mail, MapPin, Menu, Phone, Plane, UserRound, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/common/Button";

const clientNav = [
  { label: "Trang chủ", to: "/" },
  { label: "Tour du lịch", to: "/tours" },
  { label: "Tour đoàn", to: "/tour-requests" },
];

function navClass({ isActive }) {
  return [
    "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
    isActive ? "bg-primary-50 text-primary-700" : "text-text-secondary hover:bg-slate-100 hover:text-primary-700",
  ].join(" ");
}

function Brand({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white shadow-lg shadow-primary-600/20">
        <Plane size={21} />
      </span>
      <span>
        <span className={["block text-xl font-black leading-none tracking-tight", light ? "text-white" : "text-text-primary"].join(" ")}>Tour Việt</span>
        <span className={["mt-1 block text-[11px] font-bold uppercase tracking-wider", light ? "text-primary-300" : "text-primary-600"].join(" ")}>Domestic Travel</span>
      </span>
    </Link>
  );
}

export default function ClientLayout() {
  const { user, hasSession, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    setMobileOpen(false);
    logout();
  }

  return (
    <div className="min-h-screen bg-background text-text-primary font-sans">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-white/80 backdrop-blur-xl shadow-sm">
        <div className="page-container flex h-16 items-center justify-between gap-4">
          <Brand />

          <nav className="hidden items-center gap-1 lg:flex">
            {clientNav.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                {item.label}
              </NavLink>
            ))}
            {hasSession && (
              <NavLink to="/my-bookings" className={navClass}>
                Booking của tôi
              </NavLink>
            )}
            {isAuthenticated && (
              <>
                <NavLink to="/my-tour-requests" className={navClass}>
                  Yêu cầu của tôi
                </NavLink>
              </>
            )}
            {isAuthenticated && isAdmin && (
              <NavLink to="/admin/dashboard" className={navClass}>
                Trang quản trị
              </NavLink>
            )}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {isAuthenticated ? (
              <>
                <span className="whitespace-nowrap inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-text-primary">
                  <UserRound size={18} className="text-text-secondary shrink-0" />
                  <span className="truncate max-w-[150px] xl:max-w-[200px]">Xin chào, {user?.ho_ten || user?.email}</span>
                </span>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Đăng xuất
                </Button>
              </>
            ) : (
              <>
                <Button as={Link} to="/login" variant="ghost" size="sm">
                  Đăng nhập
                </Button>
                <Button as={Link} to="/register" variant="primary" size="sm">
                  Đăng ký
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-text-secondary hover:bg-slate-100 hover:text-text-primary lg:hidden transition-colors"
            aria-label="Mở menu"
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-white lg:hidden absolute w-full shadow-lg">
            <div className="page-container space-y-3 py-6">
              <nav className="grid gap-2">
                {clientNav.map((item) => (
                  <NavLink key={item.to} to={item.to} className={navClass} onClick={() => setMobileOpen(false)}>
                    {item.label}
                  </NavLink>
                ))}
                {hasSession && (
                  <NavLink to="/my-bookings" className={navClass} onClick={() => setMobileOpen(false)}>
                    Booking của tôi
                  </NavLink>
                )}
                {isAuthenticated && (
                  <>
                    <NavLink to="/my-tour-requests" className={navClass} onClick={() => setMobileOpen(false)}>
                      Yêu cầu của tôi
                    </NavLink>
                  </>
                )}
                {isAuthenticated && isAdmin && (
                  <NavLink to="/admin/dashboard" className={navClass} onClick={() => setMobileOpen(false)}>
                    Trang quản trị
                  </NavLink>
                )}
              </nav>
              <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 mt-2">
                {isAuthenticated ? (
                  <Button variant="outline" className="w-full" onClick={handleLogout}>
                    Đăng xuất
                  </Button>
                ) : (
                  <>
                    <Button as={Link} to="/login" variant="ghost" className="w-full bg-slate-50" onClick={() => setMobileOpen(false)}>
                      Đăng nhập
                    </Button>
                    <Button as={Link} to="/register" variant="primary" className="w-full" onClick={() => setMobileOpen(false)}>
                      Đăng ký
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="page-container py-6 lg:py-8 min-h-[60vh]">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-300">
        <div className="page-container grid gap-4 py-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Brand light={true} />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Tour Việt mang đến trải nghiệm du lịch trong nước tuyệt vời nhất. Hỗ trợ tìm kiếm, đặt tour, thanh toán và quản lý hành trình dễ dàng cho khách hàng cá nhân và đoàn riêng.
            </p>
            <div className="mt-5 flex gap-3">
              <a href="#" className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-primary-600 hover:text-white transition-colors">
                <Facebook size={20} />
              </a>
              <a href="#" className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-primary-600 hover:text-white transition-colors">
                <Instagram size={20} />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Liên hệ</h3>
            <div className="mt-4 space-y-4 text-sm text-slate-400">
              <p className="flex items-center gap-3"><MapPin size={18} className="text-primary-500" /> TP. Hồ Chí Minh, Việt Nam</p>
              <p className="flex items-center gap-3"><Mail size={18} className="text-primary-500" /> contact@tourviet.local</p>
              <p className="flex items-center gap-3"><Phone size={18} className="text-primary-500" /> 0900 000 000</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Liên kết nhanh</h3>
            <div className="mt-4 grid gap-4 text-sm font-medium text-slate-400">
              <Link to="/tours" className="hover:text-primary-400 transition-colors">Tour du lịch</Link>
              <Link to="/tour-requests" className="hover:text-primary-400 transition-colors">Tour đoàn</Link>
              <Link to="/my-bookings" className="hover:text-primary-400 transition-colors">Booking của tôi</Link>
              <Link to="/my-tour-requests" className="hover:text-primary-400 transition-colors">Yêu cầu của tôi</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-800 bg-slate-950/50">
          <div className="page-container py-6 text-center text-[13px] font-medium text-slate-500">
            © {new Date().getFullYear()} Website đặt và quản lý tour du lịch trong nước - Luận văn tốt nghiệp
          </div>
        </div>
      </footer>
    </div>
  );
}

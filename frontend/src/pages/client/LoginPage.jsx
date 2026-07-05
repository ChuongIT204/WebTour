import { Link, useLocation, useNavigate } from "react-router-dom";
import { LockKeyhole, Mail, Plane } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import { getImageUrl } from "../../utils/imageHelper";

const initialForm = {
  email: "",
  mat_khau: "",
};

export default function LoginPage() {
  const { login, loading, getHomePathByRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setMessage("");
  }

  function validateForm() {
    const nextErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = "Email không được bỏ trống";
    }

    if (!form.mat_khau.trim()) {
      nextErrors.mat_khau = "Mật khẩu không được bỏ trống";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!validateForm()) return;

    try {
      const user = await login(form);
      const from = location.state?.from?.pathname;
      navigate(from || getHomePathByRole(user), { replace: true });
    } catch (error) {
      setMessage(error.message || "Đăng nhập thất bại");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-4">
      <div className="w-full max-w-[1000px] overflow-hidden rounded-[2rem] bg-white shadow-2xl flex flex-col lg:flex-row min-h-[600px]">
        {/* Left Side - Image */}
        <div className="hidden lg:block lg:w-5/12 relative">
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${getImageUrl("home-hero.jpg", "destinations")}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-primary-900/80 to-primary-800/40" />
          
          <div className="absolute inset-0 flex flex-col justify-between p-6 text-white">
            <Link to="/" className="flex items-center gap-3 text-xl font-bold">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md">
                <Plane size={24} />
              </span>
              WebTour
            </Link>
            
            <div>
              <h2 className="text-2xl font-black leading-snug mb-4">
                Khám phá thế giới, bắt đầu từ đây.
              </h2>
              <p className="text-primary-100 leading-relaxed text-sm">
                Đăng nhập để quản lý đặt tour, theo dõi lịch trình và nhận những ưu đãi tốt nhất từ WebTour.
              </p>
            </div>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full lg:w-7/12 p-4 sm:p-4 flex flex-col justify-center">
          <div className="lg:hidden mb-8">
            <Link to="/" className="flex items-center gap-3 text-2xl font-bold text-primary-700">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50">
                <Plane size={24} />
              </span>
              WebTour
            </Link>
          </div>

          <div className="max-w-md w-full mx-auto">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Chào mừng trở lại</h1>
            <p className="mt-2 text-sm text-slate-500">
              Vui lòng nhập thông tin đăng nhập của bạn.
            </p>

            {message && (
              <div className="mt-4 rounded-xl border border-error/20 bg-error/10 px-4 py-3 text-[14px] font-medium text-error flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-error shrink-0"></div>
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div>
                <label className="mb-1.5 block text-[14px] font-semibold text-slate-700" htmlFor="email">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={updateField}
                    className="pl-12 bg-slate-50 focus:bg-white transition-colors"
                    placeholder="user@example.com"
                    autoComplete="email"
                  />
                </div>
                {errors.email && <p className="mt-1.5 text-[13px] font-medium text-error">{errors.email}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-[14px] font-semibold text-slate-700" htmlFor="mat_khau">
                  Mật khẩu
                </label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <Input
                    id="mat_khau"
                    name="mat_khau"
                    type="password"
                    value={form.mat_khau}
                    onChange={updateField}
                    className="pl-12 bg-slate-50 focus:bg-white transition-colors"
                    placeholder="Nhập mật khẩu"
                    autoComplete="current-password"
                  />
                </div>
                {errors.mat_khau && <p className="mt-1.5 text-[13px] font-medium text-error">{errors.mat_khau}</p>}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full text-sm"
                  disabled={loading}
                >
                  {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                </Button>
              </div>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Chưa có tài khoản?{" "}
              <Link to="/register" className="font-bold text-primary-600 hover:text-primary-700 transition-colors">
                Đăng ký ngay
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

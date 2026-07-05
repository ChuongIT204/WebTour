import { Link, useNavigate } from "react-router-dom";
import { Home, LockKeyhole, Mail, Phone, Plane, UserRound } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import { getImageUrl } from "../../utils/imageHelper";

const initialForm = {
  ho_ten: "",
  email: "",
  mat_khau: "",
  xac_nhan_mat_khau: "",
  so_dien_thoai: "",
  dia_chi: "",
};

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setMessage("");
  }

  function validateForm() {
    const nextErrors = {};

    if (!form.ho_ten.trim()) {
      nextErrors.ho_ten = "Họ tên không được bỏ trống";
    }

    if (!form.email.trim()) {
      nextErrors.email = "Email không được bỏ trống";
    }

    if (!form.mat_khau.trim()) {
      nextErrors.mat_khau = "Mật khẩu không được bỏ trống";
    } else if (form.mat_khau.length < 6) {
      nextErrors.mat_khau = "Mật khẩu tối thiểu 6 ký tự";
    }

    if (form.xac_nhan_mat_khau !== form.mat_khau) {
      nextErrors.xac_nhan_mat_khau = "Xác nhận mật khẩu phải trùng mật khẩu";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess("");

    if (!validateForm()) return;

    const payload = {
      ho_ten: form.ho_ten.trim(),
      email: form.email.trim(),
      mat_khau: form.mat_khau,
      so_dien_thoai: form.so_dien_thoai.trim(),
      dia_chi: form.dia_chi.trim(),
    };

    try {
      await register(payload);
      setSuccess("Đăng ký thành công. Đang chuyển về trang đăng nhập...");
      setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (error) {
      setMessage(error.message || "Đăng ký thất bại");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-4 py-10">
      <div className="w-full max-w-[1100px] overflow-hidden rounded-[2rem] bg-white shadow-2xl flex flex-col lg:flex-row min-h-[600px]">
        {/* Left Side - Form */}
        <div className="w-full lg:w-7/12 p-4 sm:p-4">
          <div className="lg:hidden mb-8">
            <Link to="/" className="flex items-center gap-3 text-2xl font-bold text-primary-700">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50">
                <Plane size={24} />
              </span>
              WebTour
            </Link>
          </div>

          <div className="max-w-[500px] mx-auto lg:mx-0">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Tạo tài khoản mới</h1>
            <p className="mt-2 text-sm text-slate-500">
              Gia nhập cộng đồng WebTour để nhận nhiều ưu đãi hấp dẫn.
            </p>

            {message && (
              <div className="mt-4 rounded-xl border border-error/20 bg-error/10 px-4 py-3 text-[14px] font-medium text-error flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-error shrink-0"></div>
                {message}
              </div>
            )}

            {success && (
              <div className="mt-4 rounded-xl border border-success/20 bg-success/10 px-4 py-3 text-[14px] font-medium text-success flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-success shrink-0"></div>
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormField
                label="Họ tên"
                name="ho_ten"
                value={form.ho_ten}
                onChange={updateField}
                error={errors.ho_ten}
                icon={UserRound}
                placeholder="Ví dụ: Nguyễn Văn A"
                className="sm:col-span-2"
              />
              <FormField
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                error={errors.email}
                icon={Mail}
                placeholder="user@example.com"
                className="sm:col-span-2"
              />
              <FormField
                label="Mật khẩu"
                name="mat_khau"
                type="password"
                value={form.mat_khau}
                onChange={updateField}
                error={errors.mat_khau}
                icon={LockKeyhole}
                placeholder="Tối thiểu 6 ký tự"
              />
              <FormField
                label="Xác nhận mật khẩu"
                name="xac_nhan_mat_khau"
                type="password"
                value={form.xac_nhan_mat_khau}
                onChange={updateField}
                error={errors.xac_nhan_mat_khau}
                icon={LockKeyhole}
                placeholder="Nhập lại mật khẩu"
              />
              <FormField
                label="Số điện thoại"
                name="so_dien_thoai"
                value={form.so_dien_thoai}
                onChange={updateField}
                icon={Phone}
                placeholder="0909123456"
              />
              <FormField
                label="Địa chỉ"
                name="dia_chi"
                value={form.dia_chi}
                onChange={updateField}
                icon={Home}
                placeholder="TP. Hồ Chí Minh"
              />

              <div className="sm:col-span-2 pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full text-sm"
                  disabled={loading}
                >
                  {loading ? "Đang xử lý..." : "Đăng ký tài khoản"}
                </Button>
              </div>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Đã có tài khoản?{" "}
              <Link to="/login" className="font-bold text-primary-600 hover:text-primary-700 transition-colors">
                Đăng nhập
              </Link>
            </p>
          </div>
        </div>

        {/* Right Side - Image */}
        <div className="hidden lg:block lg:w-5/12 relative">
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${getImageUrl("mien-trung.jpg", "destinations")}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent" />
          
          <div className="absolute inset-0 flex flex-col justify-end p-6 text-white">
            <h2 className="text-2xl font-black leading-snug mb-4">
              Đi cùng WebTour
            </h2>
            <p className="text-slate-200 leading-relaxed text-sm">
              Đội ngũ của chúng tôi luôn sẵn sàng hỗ trợ bạn thiết kế những hành trình đáng nhớ, mang lại trải nghiệm tuyệt vời nhất trên mỗi điểm đến.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FormField({
  label,
  name,
  value,
  onChange,
  error,
  icon: Icon,
  type = "text",
  placeholder = "",
  className = "",
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-[14px] font-semibold text-slate-700" htmlFor={name}>
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <Input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          className="pl-12 bg-slate-50 focus:bg-white transition-colors"
          placeholder={placeholder}
          autoComplete="off"
        />
      </div>
      {error && <p className="mt-1.5 text-[13px] font-medium text-error">{error}</p>}
    </div>
  );
}

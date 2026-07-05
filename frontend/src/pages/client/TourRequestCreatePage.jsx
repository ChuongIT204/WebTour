import { Send, Building2, MapPin, Calendar, Users, Briefcase, Mail, Phone, Info } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { tourRequestApi } from "../../api/tourRequestApi";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../utils/apiResponse";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Textarea from "../../components/common/Textarea";

export default function TourRequestCreatePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    ten_khach_hang: user?.ho_ten || "",
    so_dien_thoai: user?.so_dien_thoai || "",
    email: user?.email || "",
    so_luong_khach: 20,
    dia_diem_mong_muon: "",
    ngay_du_kien: "",
    ngan_sach_du_kien: "",
    yeu_cau_khac: "",
  });

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (Number(form.so_luong_khach) < 20) {
      setError("Yêu cầu tour đoàn cần tối thiểu 20 khách.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (!form.ten_khach_hang || !form.so_dien_thoai || !form.email || !form.dia_diem_mong_muon || !form.ngay_du_kien) {
      setError("Vui lòng nhập đầy đủ thông tin bắt buộc.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      setSubmitting(true);
      await tourRequestApi.createTourRequest({
        ...form,
        so_luong_khach: Number(form.so_luong_khach),
        ngan_sach_du_kien: form.ngan_sach_du_kien ? Number(form.ngan_sach_du_kien) : null,
      });
      navigate("/my-tour-requests", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Gửi yêu cầu tour đoàn thất bại."));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pb-20">
      {/* Hero Header */}
      <div className="bg-slate-900 text-white py-10 sm:py-14 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-900/80 to-slate-900/90 z-10"></div>
        <div 
          className="absolute inset-0 opacity-20 bg-cover bg-center" 
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1540339832862-474599807836?q=80&w=2070&auto=format&fit=crop")' }}
        ></div>
        
        <div className="page-container relative z-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-sm font-semibold mb-6">
              <Building2 size={16} className="text-primary-300" />
              <span>Dịch vụ doanh nghiệp & Đoàn thể</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight mb-6 leading-tight">
              Yêu cầu thiết kế <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-primary-200">tour riêng</span>
            </h1>
            <p className="text-lg sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              WebTour chuyên tổ chức các chuyến đi dành cho doanh nghiệp, cơ quan, đoàn thể từ 20 khách trở lên. Hành trình được thiết kế may đo theo đúng nhu cầu của bạn.
            </p>
          </div>
        </div>
      </div>

      <div className="page-container -mt-4 relative z-30">
        <div className="max-w-4xl mx-auto">
          {error && (
            <div className="mb-6 rounded-lg border border-error/20 bg-white px-4 py-3 flex items-start gap-3 shadow-lg shadow-error/5">
              <Info size={20} className="shrink-0 mt-0.5 text-error" />
              <p className="text-sm font-medium text-error leading-relaxed">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-border shadow-xl shadow-slate-200/50 overflow-hidden">
            <div className="p-4 sm:p-4">
              <div className="mb-6 text-center">
                <h2 className="text-2xl font-black text-text-primary mb-3">Thông tin yêu cầu</h2>
                <p className="text-text-secondary text-sm">Vui lòng điền thông tin chi tiết để chúng tôi có thể tư vấn hành trình tốt nhất</p>
              </div>

              <div className="space-y-6">
                {/* Section 1: Thông tin liên hệ */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
                    <Briefcase size={18} />
                    <span>Thông tin người đại diện</span>
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Họ và tên <span className="text-error">*</span></label>
                      <Input 
                        value={form.ten_khach_hang} 
                        onChange={(event) => updateField("ten_khach_hang", event.target.value)} 
                        placeholder="Nhập họ tên người đại diện"
                        className="bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Số điện thoại <span className="text-error">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Phone size={18} />
                        </div>
                        <Input 
                          value={form.so_dien_thoai} 
                          onChange={(event) => updateField("so_dien_thoai", event.target.value)} 
                          placeholder="Nhập số điện thoại liên hệ"
                          className="pl-10 bg-slate-50"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Email <span className="text-error">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Mail size={18} />
                        </div>
                        <Input 
                          type="email" 
                          value={form.email} 
                          onChange={(event) => updateField("email", event.target.value)} 
                          placeholder="Nhập địa chỉ email"
                          className="pl-10 bg-slate-50"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-100"></div>

                {/* Section 2: Thông tin chuyến đi */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
                    <MapPin size={18} />
                    <span>Thông tin chuyến đi mong muốn</span>
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Số lượng khách (Tối thiểu 20) <span className="text-error">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Users size={18} />
                        </div>
                        <Input
                          type="number"
                          min="20"
                          value={form.so_luong_khach}
                          onChange={(event) => updateField("so_luong_khach", event.target.value)}
                          className="pl-10 bg-slate-50 font-bold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Ngày khởi hành dự kiến <span className="text-error">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Calendar size={18} />
                        </div>
                        <Input 
                          type="date" 
                          value={form.ngay_du_kien} 
                          onChange={(event) => updateField("ngay_du_kien", event.target.value)} 
                          className="pl-10 bg-slate-50"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Điểm đến mong muốn <span className="text-error">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <MapPin size={18} />
                        </div>
                        <Input 
                          value={form.dia_diem_mong_muon} 
                          onChange={(event) => updateField("dia_diem_mong_muon", event.target.value)} 
                          placeholder="VD: Phú Quốc, Đà Nẵng, Hạ Long..."
                          className="pl-10 bg-slate-50"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Ngân sách dự kiến (VNĐ/Khách)</label>
                      <Input
                        type="number"
                        min="0"
                        step="100000"
                        value={form.ngan_sach_du_kien}
                        onChange={(event) => updateField("ngan_sach_du_kien", event.target.value)}
                        placeholder="Để trống nếu chưa xác định"
                        className="bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[14px] font-semibold text-slate-700 mb-2">Yêu cầu thêm về dịch vụ</label>
                      <Textarea
                        value={form.yeu_cau_khac}
                        onChange={(event) => updateField("yeu_cau_khac", event.target.value)}
                        placeholder="Bạn có yêu cầu đặc biệt về khách sạn, ăn uống, tổ chức team building, gala dinner..."
                        rows={5}
                        className="bg-slate-50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border-t border-border p-4 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm text-text-secondary text-center sm:text-left max-w-md">
                Bằng cách gửi yêu cầu, bạn đồng ý để nhân viên tư vấn của WebTour liên hệ hỗ trợ.
              </p>
              <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto px-8 shadow-xl shadow-primary-600/20 hover:-translate-y-0.5 transition-all text-[16px]" disabled={submitting}>
                <Send size={18} className="mr-2" />
                {submitting ? "Đang gửi yêu cầu..." : "Gửi yêu cầu ngay"}
              </Button>
            </div>
          </form>
          
          <div className="mt-5 text-center text-sm text-text-secondary">
            Cần hỗ trợ gấp? Gọi ngay hotline: <strong className="text-primary-700">1900 1234</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

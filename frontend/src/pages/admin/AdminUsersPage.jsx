import { Lock, Search, Shield, Unlock, User as UserIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { adminUserApi } from "../../api/adminUserApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import Button from "../../components/common/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import Select from "../../components/common/Select";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage, getItems, getPagination } from "../../utils/apiResponse";
import { formatDate } from "../../utils/formatters";

const USER_STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "Hoạt động", label: "Hoạt động" },
  { value: "Bị khóa", label: "Bị khóa" },
];

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [pendingRoleChange, setPendingRoleChange] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadUsers(nextPage = page) {
    try {
      setLoading(true);
      setError("");

      const [usersResponse, rolesResponse] = await Promise.all([
        adminUserApi.getUsers({
          page: nextPage,
          limit: pagination.limit,
          keyword: keyword || undefined,
          ma_quyen: roleId || undefined,
          trang_thai: status || undefined,
        }),
        roles.length ? Promise.resolve(null) : adminUserApi.getRoles(),
      ]);

      setUsers(getItems(usersResponse));
      setPagination(getPagination(usersResponse));
      if (rolesResponse) setRoles(getItems(rolesResponse));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách người dùng."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers(page);
  }, [page, keyword, roleId, status]);

  const summary = useMemo(() => {
    return users.reduce(
      (acc, user) => {
        if (user.trang_thai === "Hoạt động") acc.active += 1;
        if (user.trang_thai === "Bị khóa") acc.locked += 1;
        if (user.ten_quyen === "Admin" || user.ten_quyen === "Quản trị viên") acc.admin += 1;
        return acc;
      },
      { active: 0, locked: 0, admin: 0 }
    );
  }, [users]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  }

  async function updateStatus(user, nextStatus) {
    if (!nextStatus || nextStatus === user.trang_thai) return;

    try {
      setActionLoading(`status-${user.ma_nguoi_dung}`);
      setError("");
      setMessage("");
      await adminUserApi.updateUserStatus(user.ma_nguoi_dung, { trang_thai: nextStatus });
      setMessage(`Đã cập nhật trạng thái ${user.ho_ten}.`);
      await loadUsers(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể cập nhật trạng thái người dùng."));
    } finally {
      setActionLoading("");
    }
  }

  async function updateRole(user, nextRoleId) {
    if (!nextRoleId || Number(nextRoleId) === Number(user.ma_quyen)) return;

    try {
      setActionLoading(`role-${user.ma_nguoi_dung}`);
      setError("");
      setMessage("");
      await adminUserApi.updateUserRole(user.ma_nguoi_dung, { ma_quyen: Number(nextRoleId) });
      setMessage(`Đã cập nhật quyền ${user.ho_ten}.`);
      await loadUsers(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể cập nhật quyền người dùng."));
    } finally {
      setActionLoading("");
    }
  }

  function requestStatusChange(user, nextStatus) {
    setPendingStatusChange({ user, nextStatus });
  }

  function requestRoleChange(user, nextRoleId) {
    const role = roles.find((item) => Number(item.ma_quyen) === Number(nextRoleId));
    setPendingRoleChange({ user, nextRoleId, roleName: role?.ten_quyen || nextRoleId });
  }

  async function confirmStatusChange() {
    if (!pendingStatusChange) return;
    const { user, nextStatus } = pendingStatusChange;
    setPendingStatusChange(null);
    await updateStatus(user, nextStatus);
  }

  async function confirmRoleChange() {
    if (!pendingRoleChange) return;
    const { user, nextRoleId } = pendingRoleChange;
    setPendingRoleChange(null);
    await updateRole(user, nextRoleId);
  }

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Quản lý Người Dùng</h1>
        </div>
        <Button variant="outline" className="bg-white" onClick={() => loadUsers(page)}>
          Tải lại
        </Button>
      </div>

      {(error || message) && (
        <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${
          error ? "border-error/20 bg-error/5 text-error" : "border-success/20 bg-success/5 text-success"
        }`}>
          {error || message}
        </div>
      )}

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Tổng tài khoản</p>
          <p className="text-xl font-black text-text-primary mt-1">{pagination.total}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Hoạt động trang này</p>
          <p className="text-xl font-black text-success mt-1">{summary.active}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Bị khóa trang này</p>
          <p className="text-xl font-black text-error mt-1">{summary.locked}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Admin trang này</p>
          <p className="text-xl font-black text-primary-600 mt-1">{summary.admin}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-50">
          <h2 className="text-base font-bold text-text-primary">Tài khoản hệ thống</h2>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <form onSubmit={handleSearch} className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <Input
                placeholder="Tìm email, họ tên..."
                className="pl-10 h-9 bg-white"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </form>
            <Select
              className="h-9 py-2 min-w-44"
              options={[{ value: "", label: "Tất cả quyền" }, ...roles.map((role) => ({ value: role.ma_quyen, label: role.ten_quyen }))]}
              value={roleId}
              onChange={(e) => {
                setPage(1);
                setRoleId(e.target.value);
              }}
            />
            <Select
              className="h-9 py-2 min-w-44"
              options={USER_STATUS_OPTIONS}
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
            />
            <Button variant="primary" className="h-9 px-4" onClick={handleSearch}>
              Tìm kiếm
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="py-10">
            <LoadingSpinner label="Đang tải người dùng..." />
          </div>
        ) : users.length === 0 ? (
          <div className="py-10">
            <EmptyState title="Chưa có tài khoản" description="Không tìm thấy người dùng phù hợp bộ lọc hiện tại." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Họ và tên</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Ngày tạo</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Phân quyền</th>
                  <th className="px-4 py-3 text-right">Khóa/Mở</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {users.map((user) => {
                  const isAdminRole = user.ten_quyen === "Admin" || user.ten_quyen === "Quản trị viên";
                  const nextStatus = user.trang_thai === "Hoạt động" ? "Bị khóa" : "Hoạt động";
                  const isCurrentUser = Number(user.ma_nguoi_dung) === Number(currentUser?.ma_nguoi_dung || currentUser?.id || currentUser?.userId);

                  return (
                    <tr key={user.ma_nguoi_dung} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center font-bold">
                            {(user.ho_ten || user.email || "?").charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-text-primary">{user.ho_ten}</p>
                            <p className="text-[13px] text-text-secondary">{user.so_dien_thoai || "-"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{user.email}</td>
                      <td className="px-4 py-3 text-text-secondary">{formatDate(user.ngay_tao)}</td>
                      <td className="px-4 py-3">
                        <BadgeStatus status={user.trang_thai} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-52">
                          {isAdminRole ? <Shield size={16} className="text-primary-600" /> : <UserIcon size={16} className="text-slate-400" />}
                          <Select
                            className="h-9 py-1.5 text-sm"
                            options={roles.map((role) => ({ value: role.ma_quyen, label: role.ten_quyen }))}
                            value={user.ma_quyen}
                            disabled={actionLoading === `role-${user.ma_nguoi_dung}` || isCurrentUser}
                            onChange={(e) => requestRoleChange(user, e.target.value)}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className={`h-9 px-3 ${nextStatus === "Bị khóa" ? "text-error border-error/20 hover:bg-error/5" : "text-success border-success/20 hover:bg-success/5"}`}
                          disabled={actionLoading === `status-${user.ma_nguoi_dung}` || isCurrentUser}
                          onClick={() => requestStatusChange(user, nextStatus)}
                          title={isCurrentUser ? "Không thể khóa tài khoản đang đăng nhập" : nextStatus === "Bị khóa" ? "Khóa tài khoản" : "Mở khóa tài khoản"}
                        >
                          {nextStatus === "Bị khóa" ? <Lock size={16} /> : <Unlock size={16} />}
                          {nextStatus === "Bị khóa" ? "Khóa" : "Mở khóa"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 border-t border-border bg-slate-50">
          <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
        </div>
      </div>
      <ConfirmModal
        open={Boolean(pendingStatusChange)}
        title={pendingStatusChange?.nextStatus === "Bị khóa" ? "Khóa tài khoản" : "Mở khóa tài khoản"}
        description={`Bạn có chắc muốn ${pendingStatusChange?.nextStatus === "Bị khóa" ? "khóa" : "mở khóa"} tài khoản "${pendingStatusChange?.user?.ho_ten || pendingStatusChange?.user?.email || ""}" không?`}
        confirmText={pendingStatusChange?.nextStatus === "Bị khóa" ? "Khóa" : "Mở khóa"}
        cancelText="Hủy"
        confirmVariant={pendingStatusChange?.nextStatus === "Bị khóa" ? "danger" : "primary"}
        loading={Boolean(actionLoading)}
        onCancel={() => {
          if (!actionLoading) setPendingStatusChange(null);
        }}
        onConfirm={confirmStatusChange}
      />
      <ConfirmModal
        open={Boolean(pendingRoleChange)}
        title="Đổi quyền người dùng"
        description={`Bạn có chắc muốn đổi quyền của "${pendingRoleChange?.user?.ho_ten || pendingRoleChange?.user?.email || ""}" thành "${pendingRoleChange?.roleName || ""}" không?`}
        confirmText="Đổi quyền"
        cancelText="Hủy"
        confirmVariant="primary"
        loading={Boolean(actionLoading)}
        onCancel={() => {
          if (!actionLoading) setPendingRoleChange(null);
        }}
        onConfirm={confirmRoleChange}
      />
    </div>
  );
}


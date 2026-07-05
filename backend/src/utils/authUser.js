function getCurrentUserId(user) {
  return (
    user?.ma_nguoi_dung ||
    user?.id ||
    user?.userId ||
    user?.maNguoiDung ||
    null
  );
}

module.exports = {
  getCurrentUserId,
};

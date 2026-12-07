import api from "../lib/api";
export const getCurrentUser = async () => (await api.get("/auth/me")).data;
export function destination(user) {
  const p = user?.profile;
  if (!p) return "/register/complete";
  if (p.account_status !== "approved") return "/pending-approval";
  return (
    {
      admin: "/dashboard",
      student: "/student/dashboard",
      teacher:"/faculty-portal/dashboard",
    }[p.role] || "/pending-approval"
  );
}

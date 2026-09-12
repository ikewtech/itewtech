import { redirect } from "next/navigation";
import { requireAdminUser } from "@/lib/supabase-admin";
import AdminNavShell from "./nav-shell";
import AdminUserInfo from "./UserInfo";

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Defense in depth — independent of the middleware, every admin page also
  // verifies the session + admin allowlist server-side before rendering. A
  // missing or invalid session (e.g. a dead `sb-*-auth-token` cookie) must
  // bounce cleanly to the login page, never surface a raw error page.
  try {
    await requireAdminUser();
  } catch {
    redirect("/admin/login");
  }
  return (
    <AdminNavShell userInfo={<AdminUserInfo />}>{children}</AdminNavShell>
  );
}
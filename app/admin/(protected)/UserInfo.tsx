import { createAdminServerClient, isSupabaseConfigured } from "@/lib/supabase-server";

export default async function AdminUserInfo() {
  let email: string | null = null;

  if (isSupabaseConfigured) {
    try {
      const supabase = createAdminServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      email = user?.email ?? null;
    } catch {
      email = null;
    }
  }

  const label = email ?? "Utilisateur";
  const initial = (email ?? "A")[0].toUpperCase();

  return (
    <div className="flex items-center gap-2 border-l border-border pl-4">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
        {initial}
      </span>
      <span className="hidden text-sm font-medium text-foreground sm:block">
        {label}
      </span>
    </div>
  );
}

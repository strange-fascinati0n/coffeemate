// Admin area: friendly 404 for non-admins, plus the admin tabs.
import { AdminTabs } from "@/features/admin/components/admin-tabs";
import { requirePermission } from "@/server/authz";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("admin.dashboard");
  return (
    <>
      <AdminTabs />
      {children}
    </>
  );
}

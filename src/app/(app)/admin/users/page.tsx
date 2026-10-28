// Admin users: search, roles, joined date, orders and level.
import { Search } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AddAdminDialog } from "@/features/accounts/components/add-admin-dialog";
import { RoleAction } from "@/features/accounts/components/role-action";
import { countAdmins, listUsers } from "@/features/accounts/queries";
import { canChangeRole, ROLE_LABEL } from "@/features/accounts/service";
import { levelForExp } from "@/features/rewards/levels";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/server/authz";
import { can } from "@/server/permissions";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const actor = await requirePermission("admin.users.view");
  const { q } = await searchParams;
  const search = typeof q === "string" ? q : undefined;
  const [users, adminCount] = await Promise.all([listUsers(search), countAdmins()]);
  const canManage = can(actor.role, "admin.users.manageAdmins");

  return (
    <>
      <PageHeader
        title="Users"
        subtitle={`${users.length} ${users.length === 1 ? "person" : "people"}${search ? ` matching "${search}"` : ""} · ${adminCount} ${adminCount === 1 ? "admin" : "admins"}`}
        actions={canManage ? <AddAdminDialog /> : null}
      />
      <form role="search" className="relative mb-4 max-w-md">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          name="q"
          defaultValue={search}
          placeholder="Search by name or email"
          aria-label="Search users"
          className="h-11 pl-9 text-base"
          type="search"
        />
      </form>

      {users.length === 0 ? (
        <p className="glass rounded-3xl border p-6 text-muted-foreground">
          No users match that search.
        </p>
      ) : (
        <ul className="glass divide-y overflow-hidden rounded-3xl border">
          {users.map((u) => {
            const check = canChangeRole(
              actor,
              u,
              u.role === "admin" ? "user" : "admin",
              adminCount,
            );
            const level = levelForExp(u.exp);
            return (
              <li
                key={u.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium">{u.name}</span>
                    <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                      {ROLE_LABEL[u.role]}
                    </Badge>
                    {u.id === actor.id ? (
                      <span className="text-xs text-muted-foreground">(you)</span>
                    ) : null}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                  <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <div>
                      <dt className="inline">Joined </dt>
                      <dd className="inline">{formatDate(u.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="inline">Orders </dt>
                      <dd className="inline tabular-nums">{u.orderCount}</dd>
                    </div>
                    <div>
                      <dt className="inline">Level </dt>
                      <dd className="inline tabular-nums">{level.level}</dd>
                    </div>
                  </dl>
                </div>
                {canManage ? (
                  <RoleAction
                    userId={u.id}
                    name={u.name}
                    role={u.role}
                    disabledReason={check.allowed ? null : check.reason}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

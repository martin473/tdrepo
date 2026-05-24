import { desc } from "drizzle-orm";

import { banUserAction } from "@/app/admin/actions";
import { users } from "@/db/schema";
import { getDb } from "@/lib/db";

export default async function AdminUsersPage() {
  const rows = await getDb()
    .select({
      id: users.id,
      email: users.email,
      username: users.username,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  return (
    <div>
      <h1 className="text-3xl font-bold">Users</h1>
      <p className="mt-2 text-zinc-400">{rows.length} registered accounts</p>
      <div className="mt-8 overflow-x-auto rounded-lg border border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Username</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {rows.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3">@{user.username}</td>
                <td className="px-4 py-3 text-zinc-400">{user.email}</td>
                <td className="px-4 py-3 capitalize">{user.role}</td>
                <td className="px-4 py-3 text-zinc-500">
                  {user.createdAt.toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  {user.role === "admin" ? (
                    <span className="text-zinc-600">—</span>
                  ) : (
                    <form action={banUserAction.bind(null, user.id)}>
                      <button
                        type="submit"
                        className="rounded border border-red-900 px-3 py-1 text-xs text-red-300 hover:border-red-700 hover:bg-red-950"
                      >
                        Ban
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

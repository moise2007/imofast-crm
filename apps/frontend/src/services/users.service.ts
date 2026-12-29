import { apiFetch } from "../hooks/useFetchStore";
export interface ManagedUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
}
export const usersService = {
  async listActive(): Promise<ManagedUser[]> {
    const rows: ManagedUser[] = [];
    let page = 1;
    while (true) {
      const result = await apiFetch<ManagedUser[]>({
        path: `users?status=active&limit=100&page=${page}`,
      });
      rows.push(...result.data);
      if (!result.meta || page >= result.meta.totalPages) return rows;
      page++;
    }
  },
  list: (status: string, page = 1) =>
    apiFetch<ManagedUser[]>({
      path: `users?page=${page}&limit=20${status ? `&status=${encodeURIComponent(status)}` : ""}`,
    }),
  approve: (id: string, status: "active" | "suspended") =>
    apiFetch<ManagedUser>({
      path: `users/${encodeURIComponent(id)}/approval`,
      method: "PATCH",
      body: { status },
    }),
};

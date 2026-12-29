import { useCallback, useEffect, useRef, useState } from "react";
import {
  usersService,
  type ManagedUser,
} from "../../../services/users.service";
import { useSnackBarStore } from "../../../store/snackbarStore";

export function useUsers(authorized: boolean) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [filter, changeFilter] = useState("pending");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const generation = useRef(0);
  const setFilter = (value: string) => {
    changeFilter(value);
    setPage(1);
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!authorized) return;
    const current = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const result = await usersService.list(filter, page);
      if (current !== generation.current) return;
      setUsers(result.data);
      setTotalPages(Math.max(1, result.meta?.totalPages ?? 1));
    } catch (e) {
      if (current !== generation.current) return;
      setError(
        e instanceof Error ? e.message : "Impossible de charger les comptes.",
      );
    } finally {
      if (current === generation.current) setBusy(false);
    }
  }, [authorized, filter, page]);
  useEffect(() => {
    void load();
    return () => {
      generation.current++;
    };
  }, [load]);
  async function approve(user: ManagedUser, status: "active" | "suspended") {
    if (
      status === "suspended" &&
      !window.confirm(`Refuser la demande de ${user.email} ?`)
    )
      return;
    setBusy(true);
    setError("");
    try {
      await usersService.approve(user.id, status);
      useSnackBarStore.getState().add({
        type: "success",
        title: status === "active" ? "Compte approuvé" : "Demande refusée",
        duree: 4000,
      });
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Impossible de modifier le compte.",
      );
    } finally {
      setBusy(false);
    }
  }
  return {
    users,
    filter,
    setFilter,
    busy,
    error,
    load,
    approve,
    page,
    setPage,
    totalPages,
  };
}

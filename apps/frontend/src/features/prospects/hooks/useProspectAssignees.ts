import { useEffect, useState } from "react";
import { useSession } from "../../../store/auth.store";
import {
  usersService,
  type ManagedUser,
} from "../../../services/users.service";
export function useProspectAssignees(enabled: boolean) {
  const role = useSession((s) => s.user?.role);
  const canAssign =
    role === "super_admin" || role === "admin" || role === "manager";
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled || !canAssign) return;
    let current = true;
    usersService
      .listActive()
      .then((rows) => {
        if (current) {
          setUsers(rows);
          setError("");
        }
      })
      .catch(() => {
        if (current)
          setError("Liste des responsables indisponible. Réessayez.");
      });
    return () => {
      current = false;
    };
  }, [enabled, canAssign]);
  return { canAssign, users, error };
}

import { Navigate } from "react-router-dom";
import { useSession } from "../../../store/auth.store";

export default function AccessGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = useSession((state) => state.token);
  const ready = useSession((state) => state.ready);
  const unlocked = useSession((state) => state.unlocked);
  if (!ready) return <Navigate to="/" replace />;
  if (token && !unlocked) return <Navigate to="/code-access" replace />;
  return token ? <>{children}</> : <Navigate to="/auth" replace />;
}

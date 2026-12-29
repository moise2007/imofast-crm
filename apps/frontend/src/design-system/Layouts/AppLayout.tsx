import { useSession } from "../../store/auth.store";

import { Outlet } from "react-router-dom";

import Sidebar from "../patterns/Sidebar";
import SyncStatus from "../patterns/SyncStatus";
import Header from "../patterns/Header";

export default function AppLayout() {
    const role = useSession(state => state.user?.role);
    return (
        <div className="flex h-full w-full overflow-hidden bg-background">
            <div className="h-full shrink-0">
                <Sidebar showUsers={role === "admin" || role === "super_admin"} />
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
                <Header />
                <SyncStatus />

                <main className="min-h-0 flex-1 overflow-y-auto p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

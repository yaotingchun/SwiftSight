import { Outlet } from "react-router-dom";
import { useSidebarCollapsed } from "../../../hooks/useSidebarCollapsed";
import { Sidebar } from "../Sidebar";
import styles from "./AppLayout.module.css";

export function AppLayout() {
  const { collapsed, toggle } = useSidebarCollapsed();
  return (
    <div className={styles.shell}>
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

import { Outlet } from "react-router-dom";
import { useSidebarCollapsed } from "../../../hooks/useSidebarCollapsed";
import { COPYRIGHT } from "../../../config/navigation";
import { Sidebar } from "../Sidebar";
import styles from "./AppLayout.module.css";

export function AppLayout() {
  const { collapsed, toggle } = useSidebarCollapsed();
  return (
    <div className={styles.shell}>
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <main className={styles.main}>
        <Outlet />
        <footer className={styles.copyright}>{COPYRIGHT}</footer>
      </main>
    </div>
  );
}

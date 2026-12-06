import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { DECK_ITEM, FINAL_ITEM, NAV_SECTIONS, REPORT_ITEM } from "../../../config/navigation";
import { SidebarBrand } from "./SidebarBrand";
import { SidebarFooter } from "./SidebarFooter";
import { SidebarNavItem } from "./SidebarNavItem";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ""}`}>
      <div className={styles.header}>
        <SidebarBrand collapsed={collapsed} />
      </div>

      <nav className={styles.nav} aria-label="Main">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className={styles.section}>
            {!collapsed && <span className={styles.sectionTitle}>{section.title}</span>}
            <ul className={styles.list}>
              {section.items.map((item) => (
                <li key={item.path}>
                  <SidebarNavItem item={item} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className={styles.bottom}>
        <SidebarNavItem item={REPORT_ITEM} collapsed={collapsed} />
        <SidebarNavItem item={DECK_ITEM} collapsed={collapsed} />
        <SidebarNavItem item={FINAL_ITEM} collapsed={collapsed} />
        <SidebarFooter collapsed={collapsed} />
        <button
          type="button"
          className={styles.toggle}
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ToggleIcon size={18} strokeWidth={1.75} aria-hidden />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}

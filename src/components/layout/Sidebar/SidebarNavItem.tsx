import { NavLink } from "react-router-dom";
import type { NavItem } from "../../../config/navigation";
import styles from "./SidebarNavItem.module.css";

interface SidebarNavItemProps {
  item: NavItem;
  collapsed: boolean;
}

export function SidebarNavItem({ item, collapsed }: SidebarNavItemProps) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) => [styles.item, isActive && styles.active, collapsed && styles.collapsed].filter(Boolean).join(" ")}
    >
      <Icon className={styles.icon} size={18} strokeWidth={1.75} aria-hidden />
      {!collapsed && <span className={styles.label}>{item.label}</span>}
    </NavLink>
  );
}

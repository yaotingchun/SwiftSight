import logo from "../../../assets/swift-logo.png";
import styles from "./SidebarBrand.module.css";

interface SidebarBrandProps {
  collapsed: boolean;
}

export function SidebarBrand({ collapsed }: SidebarBrandProps) {
  return (
    <div className={styles.brand}>
      <img className={styles.logo} src={logo} alt="" />
      {!collapsed && (
        <div className={styles.text}>
          <span className={styles.name}>SwiftSight</span>
          <span className={styles.tagline}>Swift Transaction Dashboard</span>
        </div>
      )}
    </div>
  );
}

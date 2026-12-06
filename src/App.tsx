import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { NAV_ITEMS } from "./config/navigation";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { DeckPage } from "./pages/Deck/DeckPage";
import { FinalPage } from "./pages/Final/FinalPage";
import { ReportPage } from "./pages/Report/ReportPage";
import { PAGE_COMPONENTS } from "./pages/registry";

export default function App() {
  return (
    <Routes>
      <Route path="/report" element={<ReportPage />} />
      <Route path="/deck" element={<DeckPage />} />
      <Route path="/final" element={<FinalPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to={NAV_ITEMS[0].path} replace />} />
        {NAV_ITEMS.map((item) => {
          const Page = PAGE_COMPONENTS[item.path];
          return <Route key={item.path} path={item.path} element={Page ? <Page /> : <PlaceholderPage item={item} />} />;
        })}
        <Route path="*" element={<Navigate to={NAV_ITEMS[0].path} replace />} />
      </Route>
    </Routes>
  );
}

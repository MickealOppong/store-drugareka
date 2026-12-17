import { Outlet } from "react-router";
import {
  AppDownloadNavbar,
  MobileNav,
  NavHeader
} from "../components";

import "../css/SharedLayout.css";

const SharedLayout = () => {
  return (
    <section className="mkt-shared-layout">

      <div className="mkt-shared-layout__header">
        <AppDownloadNavbar />
        <NavHeader />
        <MobileNav />
      </div>

      <main className="mkt-shared-layout__main">
        <Outlet />
      </main>

    </section>
  );
};

export default SharedLayout;
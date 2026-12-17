import { Outlet } from "react-router";
import { MobileNav, NavHeader } from "../components";
import '../css/SharedLayout.css';

const SharedLayout = () => {
  return (

    <section className="mkt-shared-layout">
      <NavHeader />
      <MobileNav />
      <main className="mkt-shared-layout__main">
        <Outlet />
      </main>
    </section>
  );
};

export default SharedLayout;

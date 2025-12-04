import { useEffect, useState } from "react";
import Header from "./components/Header/Header";
import Particles from "./components/Particles/Particles";
import CartPage from "./Pages/Cart/Cart";
import Main from "./Pages/Main/Main";
import OrdersPage from "./Pages/Orders/Orders"; // ← импортируем

export default function App() {
  const [currentPage, setCurrentPage] = useState("main");
  const [searchQuery, setSearchQuery] = useState("");

  // Поддержка #cart / #orders / #main
  useEffect(() => {
    const saved = localStorage.getItem("searchQuery");
    if (saved) setSearchQuery(saved);

    const handleHash = () => {
      const hash = window.location.hash;
      if (hash === "#cart") {
        setCurrentPage("cart");
      } else if (hash === "#orders") {
        setCurrentPage("orders");
      } else {
        setCurrentPage("main");
      }
    };

    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  return (
    <>
      <Particles />
      <div className="wrapper">
        <Header
          onPageChange={setCurrentPage}
          searchQuery={searchQuery}
          onSearchChange={(e) => {
            const value = e.target.value;
            setSearchQuery(value);
            localStorage.setItem("searchQuery", value);
          }}
        />
        {currentPage === "main" ? (
          <Main searchQuery={searchQuery} onPageChange={setCurrentPage} />
        ) : currentPage === "cart" ? (
          <CartPage />
        ) : currentPage === "orders" ? (
          <OrdersPage />
        ) : null}
      </div>
    </>
  );
}

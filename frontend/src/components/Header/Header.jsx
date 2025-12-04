import { useEffect, useState } from "react";
import { api } from "../../api/client";
import "./Header.scss";

export default function Header({ searchQuery, onSearchChange }) {
  const [cartCount, setCartCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modal, setModal] = useState(null); // 'login' | 'register'
  const [isAuthenticated, setIsAuthenticated] = useState(false); // ← новое

  // Проверка токена при загрузке
  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    setIsAuthenticated(!!token);
  }, []);

  const updateCartCount = () => {
    const count = Object.keys(localStorage)
      .filter((key) => key.startsWith("cart_quantity_"))
      .reduce((sum, key) => sum + Number(localStorage.getItem(key)), 0);
    setCartCount(count);
  };

  useEffect(() => {
    updateCartCount();
    window.addEventListener("cartUpdate", updateCartCount);
    return () => window.removeEventListener("cartUpdate", updateCartCount);
  }, []);

  // Закрытие dropdown при клике вне
  useEffect(() => {
    const closeDropdown = (e) => {
      if (!e.target.closest(".profile-container")) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", closeDropdown);
    return () => document.removeEventListener("click", closeDropdown);
  }, []);

  // Закрытие модалки по Esc
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setModal(null);
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

  const handleLogout = () => {
    api.logout();
    setIsAuthenticated(false);
    setDropdownOpen(false);
    window.location.hash = "#main";
    alert("Вы вышли из аккаунта");
  };

  return (
    <>
      <header className="header">
        <div className="container">
          <div className="header__row">
            <h1 className="header__logo">
              <span>Sky</span>Vape
            </h1>
            <div className="search-wrapper">
              <input
                type="text"
                id="searchInput"
                placeholder="Поиск..."
                value={searchQuery}
                onChange={onSearchChange}
                autoComplete="off"
              />
            </div>
            <div className="profile-container">
              <div
                className="header__profile"
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen((prev) => !prev);
                }}
                role="button"
                tabIndex="0"
                aria-label="Профиль"
              >
                <img
                  src="images/profile.svg"
                  alt="Иконка профиля"
                  width="30"
                  height="30"
                />
              </div>
              {dropdownOpen && (
                <div className="profile-dropdown active">
                  {isAuthenticated ? (
                    <>
                      <button
                        className="dropdown-item"
                        onClick={() => {
                          window.location.hash = "#orders";
                          setDropdownOpen(false);
                        }}
                      >
                        Мои заказы
                      </button>
                      <button className="dropdown-item" onClick={handleLogout}>
                        Выйти
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="dropdown-item"
                        onClick={() => setModal("login")}
                      >
                        Войти
                      </button>
                      <button
                        className="dropdown-item"
                        onClick={() => setModal("register")}
                      >
                        Регистрация
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <div
              className="header__cart"
              onClick={() => {
                window.location.hash = "#cart";
              }}
              role="button"
              tabIndex="0"
              aria-label="Перейти в корзину"
            >
              <div className="header__image">
                <img
                  src="images/shopping_cart.svg"
                  alt="Иконка корзины"
                  width="30"
                  height="30"
                />
              </div>
              <div className="header__body">
                <p className="header__name">В корзине</p>
                <p className="header__count">
                  {cartCount === 0 ? "Нет товаров" : `${cartCount} шт.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Модалка: Вход */}
      {modal === "login" && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Вход</h3>
              <button className="modal__close" onClick={() => setModal(null)}>
                ×
              </button>
            </div>
            <form
              className="modal__form"
              onSubmit={async (e) => {
                e.preventDefault();
                const email = document.getElementById("loginEmail").value;
                const password = document.getElementById("loginPassword").value;

                try {
                  const data = await api.post("/users/login", {
                    email,
                    password,
                  });
                  api.setToken(data.auth_token);
                  setIsAuthenticated(true); // ← обновляем состояние
                  setModal(null);
                  alert("Успешный вход!");
                } catch (err) {
                  alert("Ошибка: " + err.message);
                }
              }}
            >
              <div className="form-group">
                <label htmlFor="loginEmail">Email</label>
                <input
                  type="email"
                  id="loginEmail"
                  placeholder="Введите email"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="loginPassword">Пароль</label>
                <input
                  type="password"
                  id="loginPassword"
                  placeholder="Введите пароль"
                  required
                />
              </div>
              <button type="submit" className="btn-primary">
                Войти
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Модалка: Регистрация */}
      {modal === "register" && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Регистрация</h3>
              <button className="modal__close" onClick={() => setModal(null)}>
                ×
              </button>
            </div>
            <form
              className="modal__form"
              onSubmit={async (e) => {
                e.preventDefault();
                const name = document.getElementById("regName").value;
                const email = document.getElementById("regEmail").value;
                const password = document.getElementById("regPassword").value;
                const tg_username = document
                  .getElementById("regTg")
                  .value.trim()
                  .replace(/^@/, "");

                try {
                  const data = await api.post("/users/register", {
                    name,
                    email,
                    password,
                    tg_username,
                  });
                  api.setToken(data.auth_token);
                  setIsAuthenticated(true);
                  setModal(null);
                  alert("Регистрация успешна!");
                } catch (err) {
                  alert("Ошибка: " + err.message);
                }
              }}
            >
              <div className="form-group">
                <label htmlFor="regName">Имя</label>
                <input
                  type="text"
                  id="regName"
                  placeholder="Ваше имя"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="regEmail">Email</label>
                <input
                  type="email"
                  id="regEmail"
                  placeholder="Введите email"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="regPassword">Пароль</label>
                <input
                  type="password"
                  id="regPassword"
                  placeholder="Придумайте пароль"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="regTg">Telegram (опционально)</label>
                <input type="text" id="regTg" placeholder="ваш_ник" />
                <small>Без @, например: ivan_vape</small>
              </div>
              <button type="submit" className="btn-primary">
                Зарегистрироваться
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

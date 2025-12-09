import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../../hooks/useToast";
import Toast from "../Toast/Toast";
import "./Header.scss";

export default function Header({ searchQuery, onSearchChange }) {
  const [cartCount, setCartCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { toast, hideToast, success, error } = useToast();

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

  useEffect(() => {
    const closeDropdown = (e) => {
      if (!e.target.closest(".profile-container")) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", closeDropdown);
    return () => document.removeEventListener("click", closeDropdown);
  }, []);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setModal(null);
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

  const parseError = (err) => {
    try {
      const parsed = JSON.parse(err.message);
      return parsed.detail || "Произошла ошибка";
    } catch {
      return err.message || "Произошла ошибка";
    }
  };

  const handleLogout = () => {
    api.logout();
    setIsAuthenticated(false);
    setDropdownOpen(false);
    window.location.hash = "#main";
    success("Вы вышли из аккаунта");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = await api.post("/users/login", {
        email: e.target.loginEmail.value,
        password: e.target.loginPassword.value,
      });
      api.setToken(data.auth_token);
      setIsAuthenticated(true);
      setModal(null);
      success("Добро пожаловать!");
    } catch (err) {
      error(parseError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = await api.post("/users/register", {
        name: e.target.regName.value,
        email: e.target.regEmail.value,
        password: e.target.regPassword.value,
        tg_username: e.target.regTg.value.trim().replace(/^@/, ""),
      });
      api.setToken(data.auth_token);
      setIsAuthenticated(true);
      setModal(null);
      success("Регистрация успешна!");
    } catch (err) {
      error(parseError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={hideToast} />
      )}

      <header className="header">
        <div className="container">
          <div className="header__row">
            <h1 className="header__logo">
              <span>Sky</span>Vape
            </h1>
            <div className="search-wrapper">
              <input
                type="text"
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
              >
                <img
                  src="images/profile.svg"
                  alt="Профиль"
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
              onClick={() => (window.location.hash = "#cart")}
            >
              <div className="header__image">
                <img
                  src="images/shopping_cart.svg"
                  alt="Корзина"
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

      {modal === "login" && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Вход</h3>
              <button className="modal__close" onClick={() => setModal(null)}>
                ×
              </button>
            </div>
            <form className="modal__form" onSubmit={handleLogin}>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="loginEmail"
                  placeholder="Введите email"
                  required
                />
              </div>
              <div className="form-group">
                <label>Пароль</label>
                <input
                  type="password"
                  name="loginPassword"
                  placeholder="Введите пароль"
                  required
                />
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={isLoading}
              >
                {isLoading ? "Вход..." : "Войти"}
              </button>
            </form>
          </div>
        </div>
      )}

      {modal === "register" && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Регистрация</h3>
              <button className="modal__close" onClick={() => setModal(null)}>
                ×
              </button>
            </div>
            <form className="modal__form" onSubmit={handleRegister}>
              <div className="form-group">
                <label>Имя</label>
                <input
                  type="text"
                  name="regName"
                  placeholder="Ваше имя"
                  required
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="regEmail"
                  placeholder="Введите email"
                  required
                />
              </div>
              <div className="form-group">
                <label>Пароль</label>
                <input
                  type="password"
                  name="regPassword"
                  placeholder="Придумайте пароль"
                  required
                />
              </div>
              <div className="form-group">
                <label>Telegram (опционально)</label>
                <input type="text" name="regTg" placeholder="ваш_ник" />
                <small>Без @, например: ivan_vape</small>
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={isLoading}
              >
                {isLoading ? "Регистрация..." : "Зарегистрироваться"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

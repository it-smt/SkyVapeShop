import { useEffect, useState } from "react";
import { api } from "../../api/client";
import Toast from "../../components/Toast/Toast";
import { useToast } from "../../hooks/useToast";
import "./Cart.scss";

export default function CartPage() {
  const [cartItems, setCartItems] = useState([]);
  const [productMap, setProductMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [contactTg, setContactTg] = useState("");
  const [isOrdering, setIsOrdering] = useState(false);

  const { toast, hideToast, success, error, warning } = useToast();

  // Загружаем товары с бэка
  useEffect(() => {
    const loadProducts = async () => {
      try {
        const data = await api.get("/main/products?limit=100");
        const map = {};
        data.products.forEach((p) => {
          map[p.id] = {
            id: p.id,
            name: p.name,
            article: p.article,
            price: p.price,
            img: p.img,
          };
        });
        setProductMap(map);
      } catch (err) {
        console.error("Ошибка загрузки товаров:", err);
        error("Не удалось загрузить товары");
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  // Загружаем корзину из localStorage
  useEffect(() => {
    if (loading) return;

    const items = [];
    Object.keys(localStorage)
      .filter((key) => key.startsWith("cart_quantity_"))
      .forEach((key) => {
        const id = Number(key.replace("cart_quantity_", ""));
        const quantity = Number(localStorage.getItem(key));
        if (quantity > 0 && productMap[id]) {
          items.push({
            ...productMap[id],
            quantity,
          });
        }
      });

    setCartItems(items);

    // Восстанавливаем Telegram из localStorage
    const savedTg = localStorage.getItem("contact_tg");
    if (savedTg) setContactTg(savedTg);
  }, [loading, productMap]);

  const updateQuantity = (id, newQty) => {
    const finalQty = Math.max(0, newQty);
    localStorage.setItem(`cart_quantity_${id}`, finalQty);
    window.dispatchEvent(new Event("cartUpdate"));

    setCartItems((prev) =>
      finalQty === 0
        ? prev.filter((item) => item.id !== id)
        : prev.map((item) =>
            item.id === id ? { ...item, quantity: finalQty } : item
          )
    );
  };

  const removeItem = (id) => {
    localStorage.removeItem(`cart_quantity_${id}`);
    window.dispatchEvent(new Event("cartUpdate"));
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    cartItems.forEach((item) => {
      localStorage.removeItem(`cart_quantity_${item.id}`);
    });
    window.dispatchEvent(new Event("cartUpdate"));
    setCartItems([]);
  };

  const parseError = (err) => {
    try {
      const parsed = JSON.parse(err.message);
      return parsed.detail || "Произошла ошибка";
    } catch {
      return err.message || "Произошла ошибка";
    }
  };

  const handleOrder = async () => {
    if (total < 5000) {
      warning(
        `Минимальная сумма заказа 5000 ₽. Добавьте ещё на ${(
          5000 - total
        ).toFixed(0)} ₽`
      );
      return;
    }

    if (!contactTg.trim()) {
      warning("Укажите Telegram для связи");
      return;
    }

    setIsOrdering(true);

    const items = cartItems.map((item) => ({
      product_id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    }));

    try {
      const data = await api.post("/main/orders", {
        items,
        total,
        contact_tg: contactTg.trim(),
      });

      // Сохраняем Telegram для следующего заказа
      localStorage.setItem("contact_tg", contactTg.trim());

      success(`Заказ оформлен! Номер: ${data.order_id}`);
      clearCart();
    } catch (err) {
      error(parseError(err));
    } finally {
      setIsOrdering(false);
    }
  };

  const total = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (loading) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="cart__loading">
            <div className="cart__spinner"></div>
            <p>Загрузка корзины...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={hideToast} />
      )}

      <div className="container">
        {/* Шапка */}
        <div className="cart__header">
          <button
            className="cart__back"
            onClick={() => (window.location.hash = "#main")}
          >
            ← Назад
          </button>
          <h1 className="cart__title">Корзина</h1>
          {cartItems.length > 0 && (
            <button className="cart__clear" onClick={clearCart}>
              Очистить
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="cart__empty">
            <div className="cart__empty-icon">🛒</div>
            <h2>Корзина пуста</h2>
            <p>Добавьте товары из каталога</p>
            <button
              className="cart__empty-btn"
              onClick={() => (window.location.hash = "#main")}
            >
              Перейти в каталог
            </button>
          </div>
        ) : (
          <>
            {/* Список товаров */}
            <div className="cart__list">
              {cartItems.map((item) => (
                <div key={item.id} className="cart__item">
                  <div className="cart__item-image">
                    <img src={item.img} alt={item.name} />
                  </div>

                  <div className="cart__item-info">
                    <h3 className="cart__item-name">{item.name}</h3>
                    <p className="cart__item-article">Арт: {item.article}</p>
                    <p className="cart__item-price-single">{item.price} ₽/шт</p>
                  </div>

                  <div className="cart__item-controls">
                    <div className="cart__counter">
                      <button
                        className="cart__counter-btn"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                      >
                        −
                      </button>
                      <span className="cart__counter-value">
                        {item.quantity}
                      </span>
                      <button
                        className="cart__counter-btn"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>

                    <p className="cart__item-total">
                      {(item.price * item.quantity).toFixed(0)} ₽
                    </p>

                    <button
                      className="cart__item-remove"
                      onClick={() => removeItem(item.id)}
                      aria-label="Удалить"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Форма оформления */}
            <div className="cart__checkout">
              <div className="cart__contact">
                <label className="cart__label">
                  <span>Telegram для связи</span>
                  <input
                    type="text"
                    className="cart__input"
                    placeholder="@username или номер"
                    value={contactTg}
                    onChange={(e) => setContactTg(e.target.value)}
                  />
                </label>
                <p className="cart__hint">
                  Менеджер свяжется с вами для подтверждения заказа
                </p>
              </div>

              <div className="cart__summary">
                <div className="cart__summary-row">
                  <span>Товаров:</span>
                  <span>
                    {cartItems.reduce((sum, i) => sum + i.quantity, 0)} шт
                  </span>
                </div>
                <div className="cart__summary-row cart__summary-total">
                  <span>Итого:</span>
                  <span>{total.toFixed(0)} ₽</span>
                </div>
                {total < 5000 && (
                  <p className="cart__min-order">
                    Минимальная сумма заказа: 5000 ₽
                    <br />
                    <span>Добавьте ещё на {(5000 - total).toFixed(0)} ₽</span>
                  </p>
                )}
              </div>

              <button
                className={`cart__order-btn ${
                  total >= 5000 && contactTg.trim()
                    ? ""
                    : "cart__order-btn--disabled"
                }`}
                disabled={total < 5000 || !contactTg.trim() || isOrdering}
                onClick={handleOrder}
              >
                {isOrdering
                  ? "Оформление..."
                  : total < 5000
                  ? `Минимум 5000 ₽`
                  : !contactTg.trim()
                  ? "Укажите Telegram"
                  : "Оформить заказ"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

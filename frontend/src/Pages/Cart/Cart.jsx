// src/Pages/Cart/Cart.jsx
import { useEffect, useState } from "react";
import { api } from "../../api/client";
import "./Cart.scss";

export default function CartPage() {
  const [cartItems, setCartItems] = useState([]); // { id, quantity, name, article, price, img }
  const [productMap, setProductMap] = useState({}); // кэш товаров
  const [loading, setLoading] = useState(true);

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
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  // Загружаем только ID и quantity из localStorage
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

  const total = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (loading) {
    return <div className="container">Загрузка корзины...</div>;
  }

  return (
    <div className="cart-page">
      <div className="container">
        <button
          className="cart__back-button"
          onClick={() => (window.location.hash = "#main")}
          aria-label="Вернуться назад"
        >
          ← Назад
        </button>
        <h2 className="cart__title">Корзина</h2>

        {cartItems.length === 0 ? (
          <p className="cart__empty">Ваша корзина пуста</p>
        ) : (
          <>
            <ul className="cart__list">
              {cartItems.map((item) => (
                <li key={item.id} className="cart__item">
                  <div className="cart__image">
                    <img
                      src={item.img}
                      alt={item.name}
                      width="60"
                      height="60"
                    />
                  </div>
                  <div className="cart__info">
                    <h3 className="cart__name">{item.name}</h3>
                    <p className="cart__article">Арт: {item.article}</p>
                  </div>
                  <p className="cart__price">
                    <span>{item.price} ₽</span>
                  </p>
                  <div className="cart__controls">
                    <button
                      className="counter-btn"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      −
                    </button>
                    <span className="counter-value">{item.quantity}</span>
                    <button
                      className="counter-btn"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <p className="cart__total">
                    {(item.price * item.quantity).toFixed(2)} ₽
                  </p>
                </li>
              ))}
            </ul>

            <div className="cart__footer">
              <strong>Итого: {total.toFixed(2)} ₽</strong>
            </div>

            {cartItems.length > 0 && (
              <div className="cart__order">
                <button
                  className={`btn-order ${
                    total >= 5000 ? "" : "btn-order--disabled"
                  }`}
                  disabled={total < 5000}
                  onClick={async () => {
                    if (total < 5000) return;

                    const items = cartItems.map((item) => ({
                      product_id: item.id,
                      article: item.article,
                      name: item.name,
                      price: item.price,
                      quantity: item.quantity,
                    }));

                    try {
                      const data = await api.post("/main/orders", {
                        items,
                        total,
                      });
                      alert(`Заказ оформлен! Номер: ${data.order_id}`);

                      // Очистка корзины
                      cartItems.forEach((item) => {
                        localStorage.removeItem(`cart_quantity_${item.id}`);
                      });
                      window.dispatchEvent(new Event("cartUpdate"));
                      setCartItems([]);
                    } catch (err) {
                      alert("Ошибка при оформлении заказа: " + err.message);
                    }
                  }}
                >
                  {total >= 5000
                    ? "Оформить заказ"
                    : `Минимальная сумма заказа: 5000 ₽`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { api } from "../../api/client";
import "./Orders.scss";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const data = await api.get("/main/orders");
        setOrders(data.orders);
      } catch (err) {
        console.error("Ошибка загрузки заказов:", err);
        alert("Не удалось загрузить заказы. Возможно, вы не авторизованы.");
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) return <div className="container">Загрузка заказов...</div>;

  return (
    <div className="orders-page">
      <div className="container">
        <button
          className="orders__back-button"
          onClick={() => (window.location.hash = "#main")}
        >
          ← Назад
        </button>
        <h2 className="orders__title">Мои заказы</h2>
        {orders.length === 0 ? (
          <p>У вас пока нет заказов</p>
        ) : (
          <ul className="orders__list">
            {orders.map((order) => (
              <li key={order.order_id} className="orders__item">
                <strong>{order.order_id}</strong>
                <p>{new Date(order.created_at).toLocaleString()}</p>
                <p>
                  {order.items_count} товар(ов) на {order.total} ₽
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { api } from "../../api/client";
import Toast from "../../components/Toast/Toast";
import { useToast } from "../../hooks/useToast";
import "./Orders.scss";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast, hideToast, error } = useToast();

  useEffect(() => {
    // Проверяем авторизацию
    if (!api.isAuthenticated()) {
      setLoading(false);
      return;
    }

    const fetchOrders = async () => {
      try {
        const data = await api.get("/main/orders");
        setOrders(data.orders || []);
      } catch (err) {
        console.error("Ошибка загрузки заказов:", err);
        error("Не удалось загрузить заказы");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  // Не авторизован
  if (!api.isAuthenticated()) {
    return (
      <div className="orders-page">
        <div className="container">
          <div className="orders__empty">
            <div className="orders__empty-icon">🔐</div>
            <h2>Требуется авторизация</h2>
            <p>Войдите в аккаунт, чтобы просмотреть заказы</p>
            <button
              className="orders__empty-btn"
              onClick={() => (window.location.hash = "#main")}
            >
              На главную
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="orders-page">
        <div className="container">
          <div className="orders__loading">
            <div className="orders__spinner"></div>
            <p>Загрузка заказов...</p>
          </div>
        </div>
      </div>
    );
  }

  const getStatusInfo = (status) => {
    const statuses = {
      new: { label: "Новый", color: "#3b82f6" },
      processing: { label: "В обработке", color: "#f59e0b" },
      completed: { label: "Завершён", color: "#22c55e" },
      cancelled: { label: "Отменён", color: "#ef4444" },
    };
    return statuses[status] || { label: status, color: "#6b7280" };
  };

  return (
    <div className="orders-page">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={hideToast} />
      )}

      <div className="container">
        <div className="orders__header">
          <button
            className="orders__back"
            onClick={() => (window.location.hash = "#main")}
          >
            ← Назад
          </button>
          <h1 className="orders__title">Мои заказы</h1>
        </div>

        {orders.length === 0 ? (
          <div className="orders__empty">
            <div className="orders__empty-icon">📦</div>
            <h2>Заказов пока нет</h2>
            <p>Оформите первый заказ в каталоге</p>
            <button
              className="orders__empty-btn"
              onClick={() => (window.location.hash = "#main")}
            >
              Перейти в каталог
            </button>
          </div>
        ) : (
          <div className="orders__list">
            {orders.map((order) => {
              const statusInfo = getStatusInfo(order.status);
              return (
                <div key={order.order_id} className="orders__item">
                  <div className="orders__item-header">
                    <span className="orders__item-id">{order.order_id}</span>
                    <span
                      className="orders__item-status"
                      style={{ background: statusInfo.color }}
                    >
                      {statusInfo.label}
                    </span>
                  </div>

                  <div className="orders__item-body">
                    <div className="orders__item-row">
                      <span>Дата:</span>
                      <span>
                        {new Date(order.created_at).toLocaleDateString(
                          "ru-RU",
                          {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </span>
                    </div>
                    <div className="orders__item-row">
                      <span>Товаров:</span>
                      <span>{order.items_count} шт</span>
                    </div>
                    <div className="orders__item-row orders__item-total">
                      <span>Сумма:</span>
                      <span>{order.total} ₽</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

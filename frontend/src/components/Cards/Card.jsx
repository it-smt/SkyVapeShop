import React, { useEffect, useState } from "react";
import "./Card.scss";

export default React.memo(function Card({
  id,
  img,
  name,
  article,
  price,
  onOpenModal, // ← будет извне
}) {
  const itemKey = `cart_quantity_${id}`;
  const [quantity, setQuantity] = useState(() => {
    const saved = localStorage.getItem(itemKey);
    return saved ? Number(saved) : 0;
  });

  useEffect(() => {
    setQuantity(() => {
      const saved = localStorage.getItem(itemKey);
      return saved ? Number(saved) : 0;
    });
  }, [id, itemKey]);

  const updateQuantity = (newQty) => {
    const finalQty = Math.max(0, newQty);
    setQuantity(finalQty);
    localStorage.setItem(itemKey, finalQty);
    window.dispatchEvent(new Event("cartUpdate"));
  };

  const handleClick = (e) => {
    // Блокируем клик, если попали по кнопке или изображению
    if (e.target.closest(".card__btn") || e.target.closest("img")) return;
    onOpenModal(); // ← передаётся извне
  };

  return (
    <div
      className="content__card card"
      onClick={handleClick}
      role="button"
      tabIndex="0"
      aria-label={`Просмотреть товар ${name}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onOpenModal();
        }
      }}
    >
      <div className="card__image">
        <img src={img} width="60" height="60" alt={name} />
      </div>
      <div className="card__info">
        <h3 className="card__name">{name}</h3>
        <p className="card__article">Арт: {article}</p>
      </div>
      <p className="card__price">
        <span>{price}</span>
        <span>₽/шт</span>
      </p>
      <div className="card__btn">
        {quantity === 0 ? (
          <button
            className="btn-add"
            onClick={() => updateQuantity(1)}
            aria-label="Добавить в корзину"
          >
            <img src="images/add.svg" alt="Добавить" width="35" height="35" />
          </button>
        ) : (
          <div className="card__counter">
            <button
              className="counter-btn"
              onClick={() => updateQuantity(quantity - 1)}
              aria-label="Уменьшить количество"
            >
              −
            </button>
            <span className="counter-value">{quantity}</span>
            <button
              className="counter-btn"
              onClick={() => updateQuantity(quantity + 1)}
              aria-label="Увеличить количество"
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

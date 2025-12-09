import React, { useEffect, useState } from "react";
import "./Card.scss";

export default React.memo(function Card({
  id,
  img,
  name,
  article,
  price,
  onOpenModal,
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
    if (e.target.closest(".card__btn")) return;
    onOpenModal();
  };

  return (
    <div
      className="card"
      onClick={handleClick}
      role="button"
      tabIndex="0"
      aria-label={`Просмотреть товар ${name}`}
    >
      <div className="card__image">
        <img src={img} alt={name} loading="lazy" />
      </div>

      <div className="card__info">
        <h3 className="card__name">{name}</h3>
        <p className="card__article">Арт: {article}</p>
      </div>

      <div className="card__footer">
        <div className="card__price">
          <span className="card__price-value">{price} ₽</span>
          <span className="card__price-label">за шт.</span>
        </div>

        <div className="card__btn">
          {quantity === 0 ? (
            <button
              className="btn-add"
              onClick={(e) => {
                e.stopPropagation();
                updateQuantity(1);
              }}
              aria-label="Добавить в корзину"
            >
              <img src="images/add.svg" alt="Добавить" />
            </button>
          ) : (
            <div className="card__counter">
              <button
                className="counter-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  updateQuantity(quantity - 1);
                }}
              >
                −
              </button>
              <span className="counter-value">{quantity}</span>
              <button
                className="counter-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  updateQuantity(quantity + 1);
                }}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

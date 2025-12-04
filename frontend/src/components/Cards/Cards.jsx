import { useEffect, useState } from "react";
import Card from "./Card";
import "./Cards.scss";

export default function Cards({
  products = [],
  activeProductArticle,
  onCloseModal,
}) {
  const [modalProduct, setModalProduct] = useState(null);

  // Открываем модалку
  const openModal = (product) => {
    setModalProduct(product);
    window.history.pushState(null, "", `?product=${product.article}`);
  };

  // Закрываем
  const closeModal = () => {
    setModalProduct(null);
    onCloseModal?.();
  };

  // Синхронизация с activeProductArticle
  useEffect(() => {
    if (activeProductArticle) {
      const product = products.find((p) => p.article === activeProductArticle);
      if (product) setModalProduct(product);
    }
  }, [activeProductArticle, products]);

  // Копирование ссылки
  const copyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?product=${modalProduct.article}`;
    navigator.clipboard.writeText(url).then(() => {
      alert(`Ссылка скопирована:\n${url}`);
    });
  };

  return (
    <>
      <div className="content__cards">
        {products.map((product) => (
          <div
            key={product.id}
            className="card-wrapper"
            style={{
              animation: "fadeInUp 0.6s ease forwards",
              opacity: 0,
              transform: "translateY(20px)",
            }}
          >
            <Card {...product} onOpenModal={() => openModal(product)} />
          </div>
        ))}
      </div>

      {/* Модалка — вынесена отдельно */}
      {modalProduct && (
        <div className="modal-product-overlay" onClick={closeModal}>
          <div className="modal-product" onClick={(e) => e.stopPropagation()}>
            <button
              className="btn-copy"
              onClick={(e) => {
                e.stopPropagation();
                copyLink();
              }}
              aria-label="Скопировать ссылку"
            >
              <img
                src="images/copy.svg"
                alt="Копировать"
                width="20"
                height="20"
              />
            </button>

            <button className="modal-product__close" onClick={closeModal}>
              ×
            </button>

            <div className="modal-product__image">
              <img src={modalProduct.img} alt={modalProduct.name} />
            </div>
            <div className="modal-product__info">
              <h2>{modalProduct.name}</h2>
              <p className="modal-product__article">
                Арт: {modalProduct.article}
              </p>
              <p className="modal-product__price">
                {modalProduct.price} ₽ / шт
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

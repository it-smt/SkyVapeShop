import "./Actions.scss";

export default function Actions({ productCount = 0, onCategoryClick }) {
  return (
    <div className="actions">
      <h2 className="actions__title">
        {productCount} товар
        {productCount % 10 === 1 && productCount % 100 !== 11 ? "а" : "ов"} в
        категории
      </h2>
      <div className="actions__btn" onClick={onCategoryClick}>
        <img
          src="images/sort.svg"
          alt="Иконка сортировки"
          width="30"
          height="30"
        />
        Категория
      </div>
    </div>
  );
}

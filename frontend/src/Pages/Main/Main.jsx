import { useEffect, useState } from "react";
import { api } from "../../api/client";
import Actions from "../../components/Actions/Actions";
import Cards from "../../components/Cards/Cards";
import Segments from "../../components/Segments/Segments";
import "./Main.scss";

export default function Main({ searchQuery = "" }) {
  const [selectedBrand, setSelectedBrand] = useState("Все бренды");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeProductArticle, setActiveProductArticle] = useState("");

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);

  // Загрузка данных с бэка
  useEffect(() => {
    const loadData = async () => {
      try {
        const cats = await api.get("/main/categories");
        setCategories(cats);

        const prods = await api.get("/main/products?limit=100");
        setProducts(prods.products);

        const brnds = await api.get(
          "/main/brands?category=" + selectedCategory
        );
        setBrands(brnds);
      } catch (err) {
        console.error("Ошибка загрузки данных:", err);
      }
    };
    loadData();
  }, [selectedCategory]);

  useEffect(() => {
    const savedCategory = localStorage.getItem("selectedCategory");
    if (savedCategory && categories.some((cat) => cat.id === savedCategory)) {
      setSelectedCategory(savedCategory);
    } else if (categories.length > 0) {
      // Если нет сохранённой — ставим первую
      setSelectedCategory(categories[0].id);
      localStorage.setItem("selectedCategory", categories[0].id);
    }
  }, [categories]);

  // При смене категории — обновляем бренды
  useEffect(() => {
    if (selectedCategory) {
      api
        .get(`/main/brands?category=${selectedCategory}`)
        .then(setBrands)
        .catch(console.error);
    }
  }, [selectedCategory]);

  // Сохранение категории
  const handleCategorySelect = (categoryId) => {
    setSelectedCategory(categoryId);
    localStorage.setItem("selectedCategory", categoryId);
    setIsModalOpen(false);
  };

  // Фильтрация
  const getFilteredProducts = () => {
    let filtered = products.filter((p) => p.category_id === selectedCategory);

    switch (selectedBrand) {
      case "Все бренды":
        break;
      case "Популярные":
        filtered = filtered.filter((p) => p.is_popular); // если будет
        break;
      case "Новинки":
        filtered = filtered.filter((p) => p.is_new);
        break;
      default:
        filtered = filtered.filter(
          (p) => p.brand_id === brands.find((b) => b.name === selectedBrand)?.id
        );
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) => p.name.toLowerCase().includes(q) || p.article.includes(q)
      );
    }

    return filtered;
  };

  const filteredProducts = getFilteredProducts();

  return (
    <div className="container">
      <Actions
        productCount={filteredProducts.length}
        onCategoryClick={() => setIsModalOpen(true)}
      />
      <main className="content">
        <Segments
          selected={selectedBrand}
          onSelect={setSelectedBrand}
          brands={brands}
        />
        <Cards
          products={filteredProducts}
          activeProductArticle={activeProductArticle}
          onCloseModal={() => {
            setActiveProductArticle("");
            window.history.replaceState(null, "", window.location.pathname);
          }}
        />
      </main>

      {/* Модалка категорий */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Выберите категорию</h3>
              <button
                className="modal__close"
                onClick={() => setIsModalOpen(false)}
                aria-label="Закрыть"
              >
                ×
              </button>
            </div>
            <ul className="modal__list">
              {categories.map((cat) => (
                <li className="modal__item" key={cat.id}>
                  <button
                    className="modal__btn"
                    onClick={() => handleCategorySelect(cat.id)}
                    aria-pressed={selectedCategory === cat.id}
                  >
                    {cat.name} {selectedCategory === cat.id && "✓"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

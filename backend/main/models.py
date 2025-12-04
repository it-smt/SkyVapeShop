from django.db import models


class Brand(models.Model):
    name = models.CharField("Название", max_length=255, unique=True)
    slug = models.SlugField("Slug", unique=True, blank=True)

    class Meta:
        verbose_name = "Бренд"
        verbose_name_plural = "Бренды"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self.name.lower().replace(" ", "-")
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Category(models.Model):
    id = models.CharField("ID", max_length=255, primary_key=True)
    name = models.CharField("Название", max_length=255)

    class Meta:
        verbose_name = "Категория"
        verbose_name_plural = "Категории"

    def __str__(self):
        return self.name


class Product(models.Model):
    img = models.ImageField("Изображение", upload_to="images/", null=True, blank=True)
    name = models.CharField("Название", max_length=255)
    brand = models.ForeignKey(
        Brand, on_delete=models.CASCADE, verbose_name="Бренд", related_name="products"
    )
    category = models.ForeignKey(
        Category, on_delete=models.CASCADE, verbose_name="Категория"
    )
    article = models.CharField("Артикул", max_length=255, unique=True)
    price = models.DecimalField("Цена", max_digits=8, decimal_places=2)
    in_stock = models.BooleanField("В наличии", default=True)
    created_at = models.DateTimeField("Создан", auto_now_add=True)
    updated_at = models.DateTimeField("Обновлён", auto_now=True)

    class Meta:
        verbose_name = "Товар"
        verbose_name_plural = "Товары"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["category", "brand"]),  # Фильтрация
            models.Index(fields=["in_stock"]),  # Фильтр по наличию
            models.Index(fields=["-created_at"]),  # Сортировка
            models.Index(fields=["name"]),  # Поиск
        ]

    def __str__(self):
        return f"{self.name} ({self.article})"


class Order(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "Новый"
        PROCESSING = "processing", "В обработке"
        COMPLETED = "completed", "Завершён"
        CANCELLED = "cancelled", "Отменён"

    user = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,  # ← Теперь необязательно
        verbose_name="Пользователь",
        related_name="orders",
    )
    contact_tg = models.CharField(
        "Telegram для связи",
        max_length=255,
        help_text="Username, ссылка или @username",
    )
    status = models.CharField(
        "Статус",
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
    )
    total = models.DecimalField("Сумма", max_digits=10, decimal_places=2)
    admin_notes = models.TextField("Заметки админа", blank=True)
    created_at = models.DateTimeField("Создан", auto_now_add=True)
    updated_at = models.DateTimeField("Обновлён", auto_now=True)

    class Meta:
        verbose_name = "Заказ"
        verbose_name_plural = "Заказы"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"]),  # Заказы юзера
            models.Index(fields=["status"]),  # Фильтр по статусу
            models.Index(fields=["-created_at"]),  # Сортировка
        ]

    def __str__(self):
        return f"Заказ #{self.id} — {self.get_status_display()}"

    @property
    def telegram_link(self) -> str:
        """Нормализует контакт в кликабельную ссылку"""
        tg = self.contact_tg.strip()

        # Уже ссылка
        if tg.startswith("https://t.me/") or tg.startswith("http://t.me/"):
            return tg

        # Убираем @ если есть
        if tg.startswith("@"):
            tg = tg[1:]

        return f"https://t.me/{tg}"


class OrderItem(models.Model):
    """Позиция в заказе — снимок товара на момент покупки"""

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        verbose_name="Заказ",
        related_name="items",
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        verbose_name="Товар",
    )
    name = models.CharField("Название", max_length=255)
    price = models.DecimalField("Цена", max_digits=8, decimal_places=2)
    quantity = models.PositiveIntegerField("Количество", default=1)

    class Meta:
        verbose_name = "Позиция заказа"
        verbose_name_plural = "Позиции заказов"

    @property
    def subtotal(self):
        return self.price * self.quantity

    def __str__(self):
        return f"{self.name} x{self.quantity}"

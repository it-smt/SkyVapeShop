import json
from decimal import Decimal

from django.test import Client, TestCase

from main.models import Brand, Category, Order, OrderItem, Product
from users.models import User


class ProductsTestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.brand = Brand.objects.create(name="TestBrand", slug="testbrand")
        self.category = Category.objects.create(id="liquid", name="Жидкости")
        self.product = Product.objects.create(
            name="Test Product",
            brand=self.brand,
            category=self.category,
            article="TEST-001",
            price=Decimal("999.99"),
            in_stock=True,
        )

    def test_get_products(self):
        response = self.client.get("/api/v1/main/products")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total"], 1)
        self.assertEqual(len(data["products"]), 1)

    def test_get_products_filter_by_category(self):
        response = self.client.get("/api/v1/main/products?category=liquid")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total"], 1)

    def test_get_products_filter_by_nonexistent_category(self):
        response = self.client.get("/api/v1/main/products?category=nonexistent")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total"], 0)

    def test_get_categories(self):
        response = self.client.get("/api/v1/main/categories")
        self.assertEqual(response.status_code, 200)
        categories = response.json()
        self.assertEqual(len(categories), 1)
        self.assertEqual(categories[0]["id"], "liquid")

    def test_get_brands(self):
        response = self.client.get("/api/v1/main/brands")
        self.assertEqual(response.status_code, 200)
        brands = response.json()
        self.assertEqual(len(brands), 1)


class OrdersTestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.user = User.objects.create_user(
            email="order@example.com",
            first_name="OrderUser",
            password="password123",
        )
        self.token = self.user.generate_token()
        self.brand = Brand.objects.create(name="TestBrand", slug="testbrand")
        self.category = Category.objects.create(id="liquid", name="Жидкости")
        self.product = Product.objects.create(
            name="Test Product",
            brand=self.brand,
            category=self.category,
            article="TEST-001",
            price=Decimal("999.99"),
            in_stock=True,
        )

    def test_create_order_as_guest(self):
        """Гость может создать заказ с Telegram контактом"""
        response = self.client.post(
            "/api/v1/main/orders",
            data=json.dumps(
                {
                    "items": [
                        {
                            "product_id": self.product.id,
                            "name": "Test Product",
                            "price": 999.99,
                            "quantity": 1,
                        }
                    ],
                    "total": 999.99,
                    "contact_tg": "@testuser",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("order_id", data)
        self.assertEqual(data["contact_tg"], "@testuser")
        self.assertEqual(data["status"], "new")

        # Проверяем что заказ создан без юзера
        order = Order.objects.first()
        self.assertIsNone(order.user)

    def test_create_order_as_authenticated_user(self):
        """Авторизованный пользователь создаёт заказ"""
        response = self.client.post(
            "/api/v1/main/orders",
            data=json.dumps(
                {
                    "items": [
                        {
                            "product_id": self.product.id,
                            "name": "Test Product",
                            "price": 999.99,
                            "quantity": 2,
                        }
                    ],
                    "total": 1999.98,
                    "contact_tg": "https://t.me/authuser",
                }
            ),
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {self.token}",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("order_id", data)
        self.assertEqual(data["items_count"], 1)

        # Проверяем что заказ привязан к юзеру
        order = Order.objects.first()
        self.assertEqual(order.user, self.user)

    def test_create_order_without_telegram_fails(self):
        """Заказ без Telegram контакта — ошибка"""
        response = self.client.post(
            "/api/v1/main/orders",
            data=json.dumps(
                {
                    "items": [
                        {
                            "product_id": self.product.id,
                            "name": "Test",
                            "price": 100,
                            "quantity": 1,
                        }
                    ],
                    "total": 100,
                    # contact_tg отсутствует!
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 422)  # Validation error

    def test_get_orders_unauthorized(self):
        """Получение своих заказов требует авторизации"""
        response = self.client.get("/api/v1/main/orders")
        self.assertEqual(response.status_code, 401)

    def test_get_orders_authorized(self):
        """Авторизованный юзер видит свои заказы"""
        order = Order.objects.create(
            user=self.user,
            contact_tg="@testuser",
            total=Decimal("500.00"),
        )
        OrderItem.objects.create(
            order=order,
            product=self.product,
            name="Test",
            price=Decimal("500.00"),
            quantity=1,
        )

        response = self.client.get(
            "/api/v1/main/orders",
            HTTP_AUTHORIZATION=f"Bearer {self.token}",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total"], 1)

    def test_telegram_link_normalization(self):
        """Проверка нормализации Telegram ссылок"""
        order = Order.objects.create(
            contact_tg="testuser",
            total=Decimal("100.00"),
        )
        self.assertEqual(order.telegram_link, "https://t.me/testuser")

        order2 = Order.objects.create(
            contact_tg="@another",
            total=Decimal("100.00"),
        )
        self.assertEqual(order2.telegram_link, "https://t.me/another")

        order3 = Order.objects.create(
            contact_tg="https://t.me/existing",
            total=Decimal("100.00"),
        )
        self.assertEqual(order3.telegram_link, "https://t.me/existing")

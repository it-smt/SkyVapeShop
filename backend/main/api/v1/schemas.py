import datetime
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class CategorySchema(BaseModel):
    id: str
    name: str


class ProductSchema(BaseModel):
    id: int
    img: Optional[str] = None
    name: str
    brand_id: int
    category_id: str
    article: str
    price: float
    in_stock: bool


class ProductListSchema(BaseModel):
    products: List[ProductSchema]
    total: int


class OrderItemInputSchema(BaseModel):
    """Входящие данные для создания позиции заказа"""

    product_id: int
    name: str
    price: float = Field(gt=0)
    quantity: int = Field(gt=0)


class CreateOrderSchema(BaseModel):
    items: List[OrderItemInputSchema] = Field(min_length=1)
    total: float = Field(gt=0)
    contact_tg: str = Field(min_length=2, max_length=255)

    @field_validator("contact_tg")
    @classmethod
    def validate_telegram(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Telegram контакт обязателен")
        return v


class OrderItemOutSchema(BaseModel):
    """Выходящие данные позиции заказа"""

    product_id: Optional[int] = None
    name: str
    price: float
    quantity: int
    subtotal: float


class OrderOutSchema(BaseModel):
    order_id: str
    status: str
    items_count: int
    total: float
    contact_tg: str
    created_at: datetime.datetime


class OrderDetailSchema(BaseModel):
    """Детальная информация о заказе"""

    order_id: str
    status: str
    items: List[OrderItemOutSchema]
    total: float
    contact_tg: str
    created_at: datetime.datetime


class OrdersListSchema(BaseModel):
    orders: List[OrderOutSchema]
    total: int
    limit: int
    offset: int


class BrandSchema(BaseModel):
    id: int
    name: str
    slug: str

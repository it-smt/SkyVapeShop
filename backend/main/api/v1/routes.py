from functools import wraps
from typing import List, Optional

from django.core.cache import cache
from django.db.models import Count, Q
from ninja import Router
from ninja.errors import HttpError

from main.api.v1.schemas import (
    BrandSchema,
    CategorySchema,
    CreateOrderSchema,
    OrderOutSchema,
    OrdersListSchema,
    ProductListSchema,
    ProductSchema,
)
from main.models import Brand, Category, Order, OrderItem, Product

router = Router()


def cache_api(timeout=600, per_user=False):
    def decorator(func):
        @wraps(func)
        def wrapper(request, *args, **kwargs):
            user_part = ""
            if per_user:
                user_id = getattr(getattr(request, "user", None), "id", "anon")
                user_part = f"_user_{user_id}"

            kwargs_part = "_".join(f"{k}={v}" for k, v in sorted(kwargs.items()))
            cache_key = f"api_{func.__name__}{user_part}_{kwargs_part}"

            cached = cache.get(cache_key)
            if cached is not None:
                return cached

            result = func(request, *args, **kwargs)
            cache.set(cache_key, result, timeout)
            return result

        return wrapper

    return decorator


@router.get("/categories", response=List[CategorySchema])
@cache_api(timeout=600)
def get_categories(request):
    return list(Category.objects.values("id", "name"))


@router.get("/products", response=ProductListSchema)
@cache_api(timeout=600)
def get_products(
    request,
    category: Optional[str] = None,
    brand: Optional[int] = None,
    search: Optional[str] = None,
    in_stock: Optional[bool] = None,
    limit: int = 10,
    offset: int = 0,
):
    qs = Product.objects.select_related("brand", "category")

    if category:
        qs = qs.filter(category_id=category)
    if brand:
        qs = qs.filter(brand_id=brand)
    if search:
        qs = qs.filter(Q(name__icontains=search) | Q(article__icontains=search))
    if in_stock is not None:
        qs = qs.filter(in_stock=in_stock)

    total = qs.count()
    qs = qs[offset : offset + limit]

    products = [
        ProductSchema(
            id=p.id,
            img=request.build_absolute_uri(p.img.url) if p.img else None,
            name=p.name,
            brand_id=p.brand_id,  # ← Без доп. запроса
            category_id=p.category_id,  # ← Без доп. запроса
            article=p.article,
            price=float(p.price),
            in_stock=p.in_stock,
        )
        for p in qs
    ]

    return ProductListSchema(products=products, total=total)


@router.get("/brands", response=List[BrandSchema])
@cache_api(timeout=600)
def get_brands(request, category: Optional[str] = None):
    brands = Brand.objects.all()

    if category:
        brands = brands.filter(products__category_id=category).distinct()

    return [BrandSchema(id=b.id, name=b.name, slug=b.slug) for b in brands]


@router.post("/orders", response=OrderOutSchema)
def create_order(request, data: CreateOrderSchema):
    user = getattr(request, "user", None)
    if user and not user.is_authenticated:
        user = None

    # Валидация product_id за один запрос
    product_ids = [item.product_id for item in data.items]
    existing_ids = set(
        Product.objects.filter(id__in=product_ids).values_list("id", flat=True)
    )
    missing = set(product_ids) - existing_ids
    if missing:
        raise HttpError(400, f"Товары не найдены: {list(missing)}")

    order = Order.objects.create(
        user=user,
        contact_tg=data.contact_tg,
        total=data.total,
    )

    OrderItem.objects.bulk_create(
        [
            OrderItem(
                order=order,
                product_id=item.product_id,
                name=item.name,
                price=item.price,
                quantity=item.quantity,
            )
            for item in data.items
        ]
    )

    # Инвалидируем кэш
    if user:
        cache.clear()  # Для LocMem; для Redis — delete_pattern

    return OrderOutSchema(
        order_id=f"ORD-{order.id:05d}",
        status=order.status,
        items_count=len(data.items),
        total=float(order.total),
        contact_tg=order.contact_tg,
        created_at=order.created_at,
    )


@router.get("/orders", response=OrdersListSchema)
@cache_api(timeout=300, per_user=True)
def get_orders(request, limit: int = 10, offset: int = 0):
    user = getattr(request, "user", None)
    if not user or not user.is_authenticated:
        raise HttpError(401, "Неавторизован")

    qs = (
        Order.objects.filter(user=user)
        .annotate(items_count=Count("items"))  # ← Один запрос вместо N+1
        .order_by("-created_at")
    )

    total = qs.count()
    orders = qs[offset : offset + limit]

    return OrdersListSchema(
        orders=[
            OrderOutSchema(
                order_id=f"ORD-{o.id:05d}",
                status=o.status,
                items_count=o.items_count,
                total=float(o.total),
                contact_tg=o.contact_tg,
                created_at=o.created_at,
            )
            for o in orders
        ],
        total=total,
        limit=limit,
        offset=offset,
    )

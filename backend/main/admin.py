from django.contrib import admin
from django.core.cache import cache
from django.db.models import Count
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver
from django.utils.html import format_html

from main.models import Brand, Category, Order, OrderItem, Product


@receiver([post_save, post_delete], sender=Product)
@receiver([post_save, post_delete], sender=Brand)
@receiver([post_save, post_delete], sender=Category)
@receiver([post_save, post_delete], sender=Order)
@receiver([post_save, post_delete], sender=OrderItem)
def clear_cache_on_change(sender, **kwargs):
    cache.clear()


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ["name", "slug"]
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["id", "name"]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "article", "price", "brand", "category", "in_stock"]
    list_filter = ["brand", "category", "in_stock"]
    search_fields = ["name", "article"]


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["product", "name", "price", "quantity", "subtotal_display"]
    can_delete = False

    def subtotal_display(self, obj):
        return f"{obj.subtotal} ₽"

    subtotal_display.short_description = "Сумма"

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = [
        "order_id",
        "status_badge",
        "user_display",
        "telegram_link_display",
        "total_display",
        "items_count",
        "created_at",
    ]
    list_filter = ["status", "created_at"]
    search_fields = ["id", "contact_tg", "user__email", "user__first_name"]
    readonly_fields = [
        "order_id",
        "user",
        "telegram_link_display",
        "total",
        "items_count",
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        ("Заказ", {"fields": ("order_id", "status", "total", "items_count")}),
        ("Контакт", {"fields": ("user", "contact_tg", "telegram_link_display")}),
        ("Админ", {"fields": ("admin_notes",)}),
        ("Даты", {"fields": ("created_at", "updated_at"), "classes": ("collapse",)}),
    )
    inlines = [OrderItemInline]
    list_editable = ["status_badge"]  # Убираем, т.к. это метод
    list_per_page = 25
    date_hierarchy = "created_at"
    ordering = ["-created_at"]

    # Убираем list_editable для status_badge и добавляем actions
    list_editable = []

    actions = ["mark_processing", "mark_completed", "mark_cancelled"]

    list_select_related = ["user"]

    def order_id(self, obj):
        if obj.id is None:
            return "—"
        return f"ORD-{obj.id:05d}"

    order_id.short_description = "№ Заказа"
    order_id.admin_order_field = "id"

    def status_badge(self, obj):
        colors = {
            "new": "#3498db",  # синий
            "processing": "#f39c12",  # оранжевый
            "completed": "#27ae60",  # зелёный
            "cancelled": "#e74c3c",  # красный
        }
        color = colors.get(obj.status, "#95a5a6")
        return format_html(
            '<span style="background:{}; color:white; padding:3px 10px; '
            'border-radius:3px; font-size:11px;">{}</span>',
            color,
            obj.get_status_display(),
        )

    status_badge.short_description = "Статус"
    status_badge.admin_order_field = "status"

    def user_display(self, obj):
        if obj.user:
            return format_html(
                '<a href="/admin/users/user/{}/change/">{}</a>',
                obj.user.id,
                obj.user.email,
            )
        return format_html('<span style="color:#999;">Гость</span>')

    user_display.short_description = "Пользователь"

    def telegram_link_display(self, obj):
        return format_html(
            '<a href="{}" target="_blank" style="color:#0088cc;">' "📱 {}</a>",
            obj.telegram_link,
            obj.contact_tg,
        )

    telegram_link_display.short_description = "Telegram"

    def total_display(self, obj):
        return f"{obj.total} ₽"

    total_display.short_description = "Сумма"
    total_display.admin_order_field = "total"

    def items_count(self, obj):
        return obj.items.count()

    items_count.short_description = "Товаров"

    # Массовые действия
    @admin.action(description="✅ Отметить как 'В обработке'")
    def mark_processing(self, request, queryset):
        updated = queryset.update(status=Order.Status.PROCESSING)
        self.message_user(request, f"Обновлено заказов: {updated}")

    @admin.action(description="✅ Отметить как 'Завершён'")
    def mark_completed(self, request, queryset):
        updated = queryset.update(status=Order.Status.COMPLETED)
        self.message_user(request, f"Обновлено заказов: {updated}")

    @admin.action(description="❌ Отметить как 'Отменён'")
    def mark_cancelled(self, request, queryset):
        updated = queryset.update(status=Order.Status.CANCELLED)
        self.message_user(request, f"Обновлено заказов: {updated}")

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .prefetch_related("items")
            .annotate(items_count=Count("items"))
        )


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = ["order", "name", "price", "quantity", "subtotal"]
    list_filter = ["order__status"]
    search_fields = ["name", "order__id"]

    def subtotal(self, obj):
        return f"{obj.subtotal} ₽"

    subtotal.short_description = "Сумма"

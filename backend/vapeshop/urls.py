from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path
from ninja import NinjaAPI

from main.api.v1.routes import router as main_router
from users.api.v1.routes import router as users_router

api_v1 = NinjaAPI(
    version="1.0.0",
    urls_namespace="api_v1",
    title="VapeShop API",
    description="API для магазина вейпов",
)
api_v1.add_router("main", main_router, tags=["Products"])
api_v1.add_router("users", users_router, tags=["Auth"])

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", api_v1.urls),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

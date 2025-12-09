from django.contrib.auth.models import AnonymousUser
from django.http import JsonResponse

from users.models import User


class AuthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # ВАЖНО: Для API игнорируем сессионную авторизацию Django!
        # Принудительно сбрасываем user
        if request.path.startswith("/api/"):
            request.user = AnonymousUser()
            request._force_auth_user = None  # На случай DRF

        # Пути, не требующие авторизации
        public_paths = [
            "/api/v1/main/products",
            "/api/v1/main/categories",
            "/api/v1/main/brands",
            "/api/v1/users/login",
            "/api/v1/users/register",
            "/api/v1/docs",
            "/admin",
            "/api/v1/openapi.json",
            "/media/",
            "/static/",
        ]

        # Создание заказа доступно всем (POST /api/v1/main/orders)
        if request.path == "/api/v1/main/orders" and request.method == "POST":
            self._try_authenticate(request)
            return self.get_response(request)

        if any(request.path.startswith(path) for path in public_paths):
            return self.get_response(request)

        # Для остальных защищённых роутов — требуем токен
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return JsonResponse({"detail": "Требуется токен авторизации"}, status=401)

        token = auth_header.split(" ")[1]

        try:
            user = User.objects.get(auth_token=token)
            request.user = user
        except User.DoesNotExist:
            return JsonResponse({"detail": "Неверный или устаревший токен"}, status=401)

        return self.get_response(request)

    def _try_authenticate(self, request):
        """Пытаемся аутентифицировать, но не требуем"""
        auth_header = request.headers.get("Authorization")

        if not auth_header or not auth_header.startswith("Bearer "):
            return  # Остаётся AnonymousUser

        token = auth_header.split(" ")[1]

        if not token or token in ("null", "undefined", ""):
            return

        try:
            request.user = User.objects.get(auth_token=token)
        except User.DoesNotExist:
            pass

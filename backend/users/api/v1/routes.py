from django.contrib.auth import authenticate
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from ninja import Router
from ninja.errors import HttpError

from users.api.v1.schemas import (
    AuthResponseSchema,
    LoginSchema,
    RegisterSchema,
    UserOutSchema,
)
from users.models import User

router = Router(tags=["Auth"])


@router.post("/register", response=AuthResponseSchema)
def register(request, data: RegisterSchema):
    # Валидация email
    try:
        validate_email(data.email)
    except ValidationError:
        raise HttpError(400, "Некорректный email")

    if User.objects.filter(email=data.email).exists():
        raise HttpError(400, "Пользователь с таким email уже существует")

    # Создаём пользователя
    user = User.objects.create_user(  # type: ignore
        email=data.email,
        first_name=data.name,
        password=data.password,
        tg_username=data.tg_username,
    )

    token = user.generate_token()

    return AuthResponseSchema(
        auth_token=token,
        user=UserOutSchema(
            id=user.id,
            name=user.first_name,
            email=user.email,
            tg_username=user.tg_username,
        ),
    )


@router.post("/login", response=AuthResponseSchema)
def login(request, data: LoginSchema):
    user: User = authenticate(email=data.email, password=data.password)  # type: ignore
    if not user:
        raise HttpError(401, "Неверные учётные данные")

    if not user.auth_token:
        user.generate_token()

    return AuthResponseSchema(
        auth_token=user.auth_token,
        user=UserOutSchema(
            id=user.id,  # type: ignore
            name=user.first_name,
            email=user.email,
            tg_username=user.tg_username,
        ),
    )

import json

from django.test import Client, TestCase

from users.models import User


class AuthTestCase(TestCase):
    def setUp(self):
        self.client = Client()

    def test_register_success(self):
        response = self.client.post(
            "/api/v1/users/register",
            data=json.dumps(
                {
                    "name": "Тест",
                    "email": "test@example.com",
                    "password": "securepassword123",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("auth_token", data)
        self.assertEqual(data["user"]["email"], "test@example.com")

    def test_register_duplicate_email(self):
        User.objects.create_user(
            email="existing@example.com",
            first_name="Existing",
            password="password123",
        )
        response = self.client.post(
            "/api/v1/users/register",
            data=json.dumps(
                {
                    "name": "Тест",
                    "email": "existing@example.com",
                    "password": "password123",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)

    def test_register_invalid_email(self):
        response = self.client.post(
            "/api/v1/users/register",
            data=json.dumps(
                {
                    "name": "Тест",
                    "email": "not-an-email",
                    "password": "password123",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)

    def test_login_success(self):
        User.objects.create_user(
            email="login@example.com",
            first_name="Login",
            password="password123",
        )
        response = self.client.post(
            "/api/v1/users/login",
            data=json.dumps(
                {
                    "email": "login@example.com",
                    "password": "password123",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("auth_token", response.json())

    def test_login_wrong_password(self):
        User.objects.create_user(
            email="wrong@example.com",
            first_name="Wrong",
            password="password123",
        )
        response = self.client.post(
            "/api/v1/users/login",
            data=json.dumps(
                {
                    "email": "wrong@example.com",
                    "password": "wrongpassword",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 401)

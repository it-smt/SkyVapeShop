const API_BASE = "/api/v1";

export const api = {
  // Без авторизации
  get: async (endpoint) => {
    const response = await fetch(`${API_BASE}${endpoint}`);
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },

  post: async (endpoint, data) => {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...api.getAuthHeader(),
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },

  // Получаем заголовок с токеном, если есть
  getAuthHeader: () => {
    const token = localStorage.getItem("auth_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  },

  // Установка токена
  setToken: (token) => {
    localStorage.setItem("auth_token", token);
  },

  // Выход
  logout: () => {
    localStorage.removeItem("auth_token");
  },
};

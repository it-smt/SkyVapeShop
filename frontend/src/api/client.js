const API_BASE = "/api/v1";

export const api = {
  get: async (endpoint) => {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        ...api.getAuthHeader(),
      },
    });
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

  getAuthHeader: () => {
    const token = localStorage.getItem("auth_token");
    // Возвращаем пустой объект если токена нет
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  },

  setToken: (token) => {
    localStorage.setItem("auth_token", token);
  },

  logout: () => {
    localStorage.removeItem("auth_token");
    // Принудительно очищаем любой кеш
    window.dispatchEvent(new Event("authChange"));
  },

  isAuthenticated: () => {
    const token = localStorage.getItem("auth_token");
    return !!token && token !== "null" && token !== "undefined";
  },
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

async function request(path, options = {}) {
  const token = localStorage.getItem("foodly_token");
  const headers = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await response.text();

  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && data.message) ||
      (typeof data === "string" && data) ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") p.set(key, value);
  });
  const result = p.toString();
  return result ? `?${result}` : "";
};

export const api = {
  auth: {
    register: (payload) => request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
    login: (payload) => request("/auth/login", { method: "POST", body: JSON.stringify(payload) })
  },
  foods: {
    all: () => request("/foods"),
    byId: (id) => request(`/foods/${id}`),
    filter: (params) => request(`/foods/filter${qs(params)}`),
    search: (name) => request(`/foods/search?name=${encodeURIComponent(name)}`),
    byCategory: (categoryId) => request(`/foods/filter/category?categoryId=${categoryId}`)
  },
  categories: {
    all: () => request("/categories"),
    byId: (id) => request(`/categories/${id}`)
  },
  restaurants: {
    all: () => request("/restaurants"),
    byId: (id) => request(`/restaurants/${id}`)
  },
  cart: {
    all: () => request("/cart"),
    add: (foodId, quantity) => request(`/cart/add?foodId=${foodId}&quantity=${quantity}`, { method: "POST" }),
    update: (itemId, quantity) => request(`/cart/update/${itemId}?quantity=${quantity}`, { method: "PUT" }),
    remove: (itemId) => request(`/cart/remove/${itemId}`, { method: "DELETE" }),
    clear: () => request("/cart/clear", { method: "DELETE" })
  },
  addresses: {
    all: () => request("/addresses"),
    get: (id) => request(`/addresses/${id}`),
    add: (payload) => request("/addresses", { method: "POST", body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/addresses/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
    remove: (id) => request(`/addresses/${id}`, { method: "DELETE" })
  },
  orders: {
    create: (email, addressId) =>
      request(`/orders/create?email=${encodeURIComponent(email)}&addressId=${addressId}`, { method: "POST" }),
    mine: () => request("/orders/my-orders"),
    byId: (id) => request(`/orders/${id}`)
  },
  payments: {
    create: (orderId, amount, paymentMethod) =>
      request(`/payments?orderId=${orderId}&amount=${amount}&paymentMethod=${encodeURIComponent(paymentMethod)}`, { method: "POST" }),
    byId: (id) => request(`/payments/${id}`)
  },
  reviews: {
    byFood: (foodId) => request(`/reviews/food/${foodId}`),
    add: (foodId, rating, comment) =>
      request(`/reviews/add?foodId=${foodId}&rating=${rating}&comment=${encodeURIComponent(comment)}`, { method: "POST" })
  },
  admin: {
    orders: () => request("/admin/orders"),
    order: (id) => request(`/admin/orders/${id}`),
    status: (id, status) => request(`/admin/orders/${id}/status?status=${status}`, { method: "PUT" })
  }
};

export { API_BASE };
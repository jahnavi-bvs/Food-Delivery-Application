// One service object per backend controller. Paths mirror the Spring Boot mappings exactly.
import { http, query } from "./http";

export const authService = {
  register: (payload) => http.post("/auth/register", payload, { auth: false }),
  login: (payload) => http.post("/auth/login", payload, { auth: false }), // returns the raw JWT string
  me: () => http.get("/auth/me")
};

export const foodService = {
  all: () => http.get("/foods", { auth: false }),
  byId: (id) => http.get(`/foods/${id}`, { auth: false }),
  // name, categoryId, minPrice, maxPrice, available, sort ("asc" | "desc")
  filter: (params) => http.get(`/foods/filter${query(params)}`, { auth: false }),
  create: (restaurantId, categoryId, food) => http.post(`/foods${query({ restaurantId, categoryId })}`, food),
  update: (id, food, restaurantId, categoryId) => http.put(`/foods/${id}${query({ restaurantId, categoryId })}`, food),
  remove: (id) => http.delete(`/foods/${id}`)
};

export const categoryService = {
  all: () => http.get("/categories", { auth: false }),
  create: (category) => http.post("/categories", category),
  update: (id, category) => http.put(`/categories/${id}`, category),
  remove: (id) => http.delete(`/categories/${id}`)
};

export const restaurantService = {
  all: () => http.get("/restaurants", { auth: false }),
  byId: (id) => http.get(`/restaurants/${id}`, { auth: false }),
  create: (restaurant) => http.post("/restaurants", restaurant),
  update: (id, restaurant) => http.put(`/restaurants/${id}`, restaurant),
  remove: (id) => http.delete(`/restaurants/${id}`)
};

export const cartService = {
  get: () => http.get("/cart"),
  add: (foodId, quantity) => http.post(`/cart/add${query({ foodId, quantity })}`),
  update: (itemId, quantity) => http.put(`/cart/update/${itemId}${query({ quantity })}`),
  remove: (itemId) => http.delete(`/cart/remove/${itemId}`),
  clear: () => http.delete("/cart/clear")
};

export const addressService = {
  mine: () => http.get("/addresses"),
  create: (address) => http.post("/addresses", address),
  update: (id, address) => http.put(`/addresses/${id}`, address),
  remove: (id) => http.delete(`/addresses/${id}`)
};

export const orderService = {
  // The customer is taken from the JWT on the server
  create: (addressId) => http.post(`/orders/create${query({ addressId })}`),
  mine: () => http.get("/orders/my-orders"),
  byId: (id) => http.get(`/orders/${id}`)
};

export const paymentService = {
  config: () => http.get("/payments/config"),
  createRazorpayOrder: (orderId) => http.post(`/payments/razorpay/order${query({ orderId })}`),
  verify: (payload) => http.post("/payments/razorpay/verify", payload),
  reportFailure: (payload) => http.post("/payments/razorpay/failure", payload),
  byOrder: (orderId) => http.get(`/payments/order/${orderId}`)
};

export const reviewService = {
  byFood: (foodId) => http.get(`/reviews/food/${foodId}`, { auth: false }),
  summary: () => http.get("/reviews/summary", { auth: false }),
  eligibility: (foodId) => http.get(`/reviews/eligibility/${foodId}`),
  mine: () => http.get("/reviews/mine"),
  add: (foodId, rating, comment) => http.post(`/reviews/add${query({ foodId, rating, comment })}`)
};

export const adminService = {
  orders: () => http.get("/admin/orders"),
  order: (id) => http.get(`/admin/orders/${id}`),
  updateStatus: (id, status) => http.put(`/admin/orders/${id}/status${query({ status })}`)
};

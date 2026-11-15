// Fallback imagery used when a food/restaurant has no image or its URL fails to load.
const u = (id, w = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

const FOOD_BY_KEYWORD = [
  [/biryani|pulao|rice/i, "1589302168068-964664d93dc0"],
  [/pizza/i, "1513104890138-7c749659a591"],
  [/burger|sandwich/i, "1568901346375-23c9450c58cd"],
  [/curry|paneer|masala|dal|thali|indian/i, "1585937421612-70a008356fbe"],
  [/chicken|wing|grill|tandoor|kebab/i, "1555939594-58d7cb561ad1"],
  [/noodle|ramen|chinese|manchurian|hakka/i, "1569718212165-3a8278d5f624"],
  [/pasta|spaghetti/i, "1621996346565-e3dbc646d9a9"],
  [/salad|healthy|bowl/i, "1512621776951-a57141f2eefd"],
  [/cake|dessert|sweet|ice cream|brownie/i, "1565958011703-44f9829ba187"],
  [/samosa|snack|starter|chaat/i, "1601050690597-df0568f70950"],
  [/drink|juice|shake|coffee|tea|beverage/i, "1544025162-d76694265947"]
];

const FOOD_DEFAULTS = [
  "1565299624946-b28f40a0ae38",
  "1563379926898-05f4575a45d8",
  "1546069901-ba9599a7e63c",
  "1540189549336-e6e99c3679fe",
  "1567620905732-2d1ec7ab7445",
  "1504674900247-0877df9cc836"
];

const RESTAURANT_IMAGES = [
  "1517248135467-4c7edcad34c4",
  "1414235077428-338989a2e8c0",
  "1555396273-367ea4eb4db5",
  "1559339352-11d035aa65de"
];

export function fallbackFoodImage(food = {}, width) {
  const text = `${food.name || ""} ${food.category?.name || ""}`;
  const match = FOOD_BY_KEYWORD.find(([pattern]) => pattern.test(text));
  const id = match ? match[1] : FOOD_DEFAULTS[(Number(food.id) || 0) % FOOD_DEFAULTS.length];
  return u(id, width);
}

export function foodImage(food = {}, width) {
  return food.imageUrl && /^https?:\/\//.test(food.imageUrl) ? food.imageUrl : fallbackFoodImage(food, width);
}

export function restaurantImage(restaurant = {}, width = 600) {
  if (restaurant.imageUrl && /^https?:\/\//.test(restaurant.imageUrl)) return restaurant.imageUrl;
  return u(RESTAURANT_IMAGES[(Number(restaurant.id) || 0) % RESTAURANT_IMAGES.length], width);
}

export function categoryImage(category = {}, width = 240) {
  if (category.imageUrl && /^https?:\/\//.test(category.imageUrl)) return category.imageUrl;
  return fallbackFoodImage({ id: category.id, name: category.name }, width);
}

// <img onError={onImageError(food)} /> swaps a broken URL for a fallback exactly once
export const onImageError = (food, width) => (event) => {
  const img = event.currentTarget;
  if (img.dataset.fallback) return;
  img.dataset.fallback = "1";
  img.src = fallbackFoodImage(food, width);
};

export const HERO_IMAGE = u("1504674900247-0877df9cc836", 1400);

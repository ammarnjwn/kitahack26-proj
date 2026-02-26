// All route paths in one place
// Use these with router.push(ROUTES.LOGIN)

export const ROUTES = {
  WELCOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  HOME: "/(tabs)",
  PROFILE: "/(tabs)/profile",
  PRODUCTS: "/products",
  PRODUCT_DETAIL: (id: string) => `/products/${id}`,
  GAME_SETUP: "/game-setup",
  STORY: "/story",
  ROOM: "/room",
  SHOP: "/shop",
  ACHIEVEMENTS: "/achievements",
  FRIENDS: "/friends",
} as const;

# 🏗️ Project Architecture - Simple Guide

## What You Need to Know

This app has **2 main folders**:
1. **`src/modules/`** - Where you build features (90% of your work)
2. **`app/`** - Where Expo Router creates routes (file-based routing)

**All route paths in ONE file:** `src/navigation/routes.ts` (for easy navigation)

Everything is organized by **features**. Each feature is a separate folder.

## 📁 Simple Folder Structure

```
kitahack26-kn/
│
├── src/modules/          ← BUILD YOUR FEATURES HERE (90% of work)
│   ├── products/
│   ├── auth/
│   └── cart/
│
├── app/                  ← FILE-BASED ROUTING (Expo Router)
│   ├── index.tsx         ← Your screens live here
│   ├── login.tsx
│   └── cart.tsx
│
└── src/navigation/
    └── routes.ts         ← ALL ROUTE PATHS ✅ (for navigation)
```

---

## 🎯 3 Simple Rules

### Rule 1: One Feature = One Folder
Create a new folder in `src/modules/` for each feature (e.g., cart, orders, profile)

### Rule 2: Expo Router = File-based Routing
The `app/` folder structure creates your routes automatically. `app/cart.tsx` = `/cart` route

### Rule 3: Navigate Simply
Add route paths to `routes.ts`, then use `router.push(ROUTES.CART)` anywhere

---

## 🚀 How to Add a New Feature (3 Steps)

### **Step 1: Build Your Module**

Create your feature in `src/modules/cart/`:

```bash
mkdir -p src/modules/cart/{models,repositories,views,hooks}
```

```typescript
// src/modules/cart/models/Cart.ts
export interface Cart {
  items: CartItem[];
  total: number;
}

// src/modules/cart/repositories/CartRepository.ts
export class CartRepository {
  static async getCart(): Promise<Cart> {
    const response = await fetch('https://api.example.com/cart');
    return response.json();
  }
}

// src/modules/cart/hooks/useCart.ts
export function useCart() {
  const [cart, setCart] = useState<Cart | null>(null);
  // ... your logic
  return { cart, loading };
}

// src/modules/cart/views/CartScreen.tsx
export default function CartScreen() {
  const { cart, loading } = useCart();
  return <View>...</View>;
}

// src/modules/cart/index.ts
export { default as CartScreen } from './views/CartScreen';
export { useCart } from './hooks/useCart';
```

---

### **Step 2: Create Route File**

Create `app/cart.tsx`:

```typescript
// Option 1: Export from module
export { CartScreen as default } from '../src/modules/cart';

// Option 2: Define screen here
import { View, Text } from 'react-native';
import { useCart } from '../src/modules/cart';

export default function CartScreen() {
  const { cart } = useCart();
  return <View>...</View>;
}
```

**Expo Router automatically creates `/cart` route!**

---

### **Step 3: Add Route Path**

Add to `src/navigation/routes.ts`:

```typescript
export const ROUTES = {
  WELCOME: '/',
  LOGIN: '/login',
  CART: '/cart',  // ← Add this
} as const;
```

---

### ✅ Navigate Anywhere

```typescript
import { router } from 'expo-router';
import { ROUTES } from '../src/navigation';

<TouchableOpacity onPress={() => router.push(ROUTES.CART)}>
  <Text>Go to Cart</Text>
</TouchableOpacity>
```
## ✅ Checklist

When adding a new feature:
- [ ] Create module in `src/modules/yourfeature/` with 5 files
- [ ] Create route file `app/yourfeature.tsx` 
- [ ] Add route path to `routes.ts`
- [ ] Navigate with `router.push(ROUTES.YOURFEATURE)`

---

## 📱 Quick Navigation Reference

```typescript
import { router } from 'expo-router';
import { ROUTES } from '../src/navigation';

// Navigate to a screen
router.push(ROUTES.CART);

// Navigate with parameter
router.push(ROUTES.PRODUCT_DETAIL('123'));

// Go back
router.back();

// Replace current screen
router.replace(ROUTES.LOGIN);
```

---

## 🎯 Summary

**3-Step Pattern for Every Feature:**
1. Build module in `src/modules/yourfeature/` (models, repos, hooks, views)
2. Create `app/yourfeature.tsx` (Expo Router auto-creates route)
3. Add path to `routes.ts` (for easy navigation)

**That's it!** 🚀
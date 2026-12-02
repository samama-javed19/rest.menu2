"use client";

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  type ReactNode,
} from "react";

import { useSession } from "@/lib/auth-client";

// ==========================================
// TYPES
// ==========================================

export type CartDish = {
  id: number;
  name: string;
  price: number;
  image: string | null;
  category: string;
};

export type CartItem = CartDish & {
  quantity: number;
};

type CartState = {
  ownerId: string | null;
  items: CartItem[];
};

type CartContextType = {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  addToCart: (dish: CartDish) => void;
  removeFromCart: (id: number) => void;
  increaseQuantity: (id: number) => void;
  decreaseQuantity: (id: number) => void;
  clearCart: () => void;
  canOrder: boolean;
};

const CartContext =
  createContext<CartContextType | undefined>(
    undefined
  );

const emptyItems: CartItem[] = [];

// ==========================================
// CART PROVIDER
// ==========================================

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { data: session, isPending, error } =
    useSession();

  const user = session?.user as
    | {
        id: string;
        role?: string;
        banned?: boolean;
      }
    | undefined;

  // ONLY ACTIVE CUSTOMER ACCOUNTS CAN ORDER

  const canOrder =
    !isPending &&
    !error &&
    !!user &&
    user.role === "user" &&
    !user.banned;

  const customerId =
    canOrder && user ? user.id : null;

  const [cart, setCart] = useState<CartState>({
    ownerId: null,
    items: [],
  });

  // ==========================================
  // CUSTOMER-SPECIFIC CART
  // ==========================================

  const items = useMemo(() => {
    if (
      !customerId ||
      cart.ownerId !== customerId
    ) {
      return emptyItems;
    }

    return cart.items;
  }, [customerId, cart]);

  // ==========================================
  // ADD DISH TO CART
  // ==========================================

  const addToCart = useCallback(
    (dish: CartDish) => {
      if (!customerId) return;

      const price = Number(dish.price);

      if (
        !Number.isSafeInteger(dish.id) ||
        dish.id <= 0 ||
        !Number.isFinite(price) ||
        price <= 0
      ) {
        return;
      }

      setCart((previous) => {
        const currentItems =
          previous.ownerId === customerId
            ? previous.items
            : [];

        const existingItem = currentItems.find(
          (item) => item.id === dish.id
        );

        if (existingItem) {
          return {
            ownerId: customerId,

            items: currentItems.map((item) =>
              item.id === dish.id
                ? {
                    ...item,
                    quantity: Math.min(
                      item.quantity + 1,
                      99
                    ),
                  }
                : item
            ),
          };
        }

        return {
          ownerId: customerId,

          items: [
            ...currentItems,
            {
              ...dish,
              price,
              quantity: 1,
            },
          ],
        };
      });
    },
    [customerId]
  );

  // ==========================================
  // REMOVE DISH FROM CART
  // ==========================================

  const removeFromCart = useCallback(
    (id: number) => {
      if (!customerId) return;

      setCart((previous) => {
        if (previous.ownerId !== customerId) {
          return previous;
        }

        return {
          ...previous,

          items: previous.items.filter(
            (item) => item.id !== id
          ),
        };
      });
    },
    [customerId]
  );

  // ==========================================
  // INCREASE QUANTITY
  // ==========================================

  const increaseQuantity = useCallback(
    (id: number) => {
      if (!customerId) return;

      setCart((previous) => {
        if (previous.ownerId !== customerId) {
          return previous;
        }

        return {
          ...previous,

          items: previous.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  quantity: Math.min(
                    item.quantity + 1,
                    99
                  ),
                }
              : item
          ),
        };
      });
    },
    [customerId]
  );

  // ==========================================
  // DECREASE QUANTITY
  // ==========================================

  const decreaseQuantity = useCallback(
    (id: number) => {
      if (!customerId) return;

      setCart((previous) => {
        if (previous.ownerId !== customerId) {
          return previous;
        }

        return {
          ...previous,

          items: previous.items
            .map((item) =>
              item.id === id
                ? {
                    ...item,
                    quantity: item.quantity - 1,
                  }
                : item
            )
            .filter((item) => item.quantity > 0),
        };
      });
    },
    [customerId]
  );

  // ==========================================
  // CLEAR SHOPPING CART
  // ==========================================

  const clearCart = useCallback(() => {
    setCart({
      ownerId: null,
      items: [],
    });
  }, []);

  // ==========================================
  // CALCULATE TOTAL QUANTITY
  // ==========================================

  const totalItems = useMemo(() => {
    return items.reduce(
      (total, item) => total + item.quantity,
      0
    );
  }, [items]);

  // ==========================================
  // CALCULATE TOTAL PRICE
  // ==========================================

  const totalPrice = useMemo(() => {
    const totalInPaisa = items.reduce(
      (total, item) =>
        total +
        Math.round(item.price * 100) *
          item.quantity,
      0
    );

    return totalInPaisa / 100;
  }, [items]);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const contextValue =
    useMemo<CartContextType>(
      () => ({
        items,
        totalItems,
        totalPrice,
        addToCart,
        removeFromCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
        canOrder,
      }),
      [
        items,
        totalItems,
        totalPrice,
        addToCart,
        removeFromCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
        canOrder,
      ]
    );

  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
}

// ==========================================
// CART HOOK
// ==========================================

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used within CartProvider."
    );
  }

  return context;
}
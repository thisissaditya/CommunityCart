import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const AppContext = createContext();

const USER_STORAGE_KEY = 'communitycart_user';
const TOKEN_STORAGE_KEY = 'communitycart_token';
const CART_STORAGE_KEY = 'communitycart_cart';
const VILLAGE_STORAGE_KEY = 'communitycart_village';

const VALID_TABS = ['marketplace', 'orders', 'complaints', 'events', 'dashboard'];

const safeReadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
};

const getTabFromHash = () => {
  const hash = window.location.hash.replace('#', '').trim();
  return VALID_TABS.includes(hash) ? hash : 'marketplace';
};

export const AppProvider = ({ children }) => {
  // Authentication & Token
  const [currentUser, setCurrentUser] = useState(() => safeReadJson(USER_STORAGE_KEY, null));

  // Village / Service Area (empty string = All Villages)
  const [selectedVillage, setSelectedVillageState] = useState(() => {
    try {
      return localStorage.getItem(VILLAGE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [availableVillages, setAvailableVillages] = useState([]);

  const setSelectedVillage = useCallback((village) => {
    setSelectedVillageState(village);
    try {
      if (village) {
        localStorage.setItem(VILLAGE_STORAGE_KEY, village);
      } else {
        localStorage.removeItem(VILLAGE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  // Hash-synced navigation tab
  const [activeTab, setActiveTabState] = useState(() => getTabFromHash());

  const setActiveTab = useCallback((tab) => {
    const nextTab = VALID_TABS.includes(tab) ? tab : 'marketplace';
    setActiveTabState(nextTab);
    if (window.location.hash !== `#${nextTab}`) {
      window.location.hash = nextTab;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveTabState(getTabFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Marketplace filters
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStore, setSelectedStore] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Cart state
  const [cart, setCart] = useState(() => safeReadJson(CART_STORAGE_KEY, []));
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [pendingCartProduct, setPendingCartProduct] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage failures
    }
  }, [cart]);

  // Modals
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Toast notifications
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Activity / SMS notification banner (only populated by real messages)
  const [smsAlert, setSmsAlert] = useState(null);
  const smsTimerRef = useRef(null);

  const triggerSmsAlert = useCallback((payload) => {
    if (!payload?.message) return;
    if (smsTimerRef.current) clearTimeout(smsTimerRef.current);
    setSmsAlert({
      phone: payload.phone || '',
      message: payload.message,
      title: payload.title || 'Community Notification',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    smsTimerRef.current = setTimeout(() => setSmsAlert(null), 6000);
  }, []);

  // Order refresh trigger
  const [orderRefreshKey, setOrderRefreshKey] = useState(0);
  const refreshOrders = useCallback(() => setOrderRefreshKey((k) => k + 1), []);

  const loginUser = useCallback(
    (userData, token = '') => {
      if (!userData) return;
      setCurrentUser(userData);
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
        if (token) {
          localStorage.setItem(TOKEN_STORAGE_KEY, token);
        }
      } catch {
        // Ignore storage failures
      }
      if (userData.village && !selectedVillage) {
        setSelectedVillage(userData.village);
      }
      setIsAuthModalOpen(false);
      showToast(`Welcome back, ${userData.name}!`);
    },
    [selectedVillage, setSelectedVillage, showToast]
  );

  const logoutUser = useCallback(() => {
    setCurrentUser(null);
    setCart([]);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
    if (activeTab === 'dashboard') {
      setActiveTab('marketplace');
    }
    showToast('Signed out successfully', 'info');
  }, [activeTab, setActiveTab, showToast]);

  // Cart operations with stock & single-store consistency checks
  const addToCart = useCallback(
    (product) => {
      if (!product) return;
      if (product.inStock === false) {
        showToast(`${product.name} is currently out of stock.`, 'error');
        return;
      }

      const incomingStore = product.storeName || product.storeId || '';
      const existingStore = cart.length > 0 ? cart[0].storeName || cart[0].storeId || '' : '';

      if (cart.length > 0 && incomingStore && existingStore && incomingStore !== existingStore) {
        setPendingCartProduct(product);
        return;
      }

      setCart((prev) => {
        const existing = prev.find((item) => item.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [...prev, { ...product, quantity: 1 }];
      });
      showToast(`Added ${product.name} to cart!`);
    },
    [cart, showToast]
  );

  const confirmReplaceCart = useCallback(() => {
    if (!pendingCartProduct) return;
    setCart([{ ...pendingCartProduct, quantity: 1 }]);
    showToast(`Started new cart from ${pendingCartProduct.storeName || 'selected store'}`);
    setPendingCartProduct(null);
  }, [pendingCartProduct, showToast]);

  const cancelReplaceCart = useCallback(() => {
    setPendingCartProduct(null);
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const updateCartQuantity = useCallback((productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartSubtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        loginUser,
        logoutUser,
        selectedVillage,
        setSelectedVillage,
        availableVillages,
        setAvailableVillages,
        activeTab,
        setActiveTab,
        selectedCategory,
        setSelectedCategory,
        selectedStore,
        setSelectedStore,
        searchQuery,
        setSearchQuery,
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        pendingCartProduct,
        confirmReplaceCart,
        cancelReplaceCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        isEmergencyModalOpen,
        setIsEmergencyModalOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        isProfileModalOpen,
        setIsProfileModalOpen,
        toast,
        showToast,
        smsAlert,
        setSmsAlert,
        triggerSmsAlert,
        orderRefreshKey,
        refreshOrders,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);

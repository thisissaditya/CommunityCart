import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Truck,
  Store,
  UserCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PrescriptionUpload } from './PrescriptionUpload';
import { createOrderApi } from '../../services/api';

export const CartDrawer = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    clearCart,
    cartSubtotal,
    selectedVillage,
    currentUser,
    setIsAuthModalOpen,
    showToast,
    triggerSmsAlert,
    refreshOrders,
    setActiveTab,
    pendingCartProduct,
    confirmReplaceCart,
    cancelReplaceCart,
  } = useApp();

  const [orderPlacedData, setOrderPlacedData] = useState(null);
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerVillage, setCustomerVillage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [prescriptionUrl, setPrescriptionUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync customer fields with authenticated user & selected service area
  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name || '');
      setCustomerPhone((prev) => prev || currentUser.phone || '');
      setCustomerVillage((prev) => prev || currentUser.village || selectedVillage || '');
    } else if (selectedVillage) {
      setCustomerVillage((prev) => prev || selectedVillage);
    }
  }, [currentUser, selectedVillage]);

  const hasPharmacyItems = cart.some((item) => item.category === 'pharmacy');
  const deliveryFee = cartSubtotal > 150 ? 0 : cartSubtotal > 0 ? 15 : 0;
  const platformCommunityFee = cartSubtotal > 0 ? 2 : 0;
  const totalPayable = cartSubtotal + deliveryFee + platformCommunityFee;

  const primaryStoreName = cart.length > 0 ? cart[0].storeName : '';
  const primaryStoreId = cart.length > 0 ? cart[0].storeId : '';

  const handleClose = () => {
    setOrderPlacedData(null);
    setIsCartOpen(false);
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0 || isSubmitting) return;

    if (!currentUser) {
      showToast('Please sign in to place and track your order.', 'info');
      setIsCartOpen(false);
      setIsAuthModalOpen(true);
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      showToast('Please enter your name, mobile number, and delivery landmark.', 'error');
      return;
    }

    if (hasPharmacyItems && !prescriptionUrl) {
      showToast('Please upload a valid prescription for pharmacy items.', 'error');
      return;
    }

    setIsSubmitting(true);

    const orderPayload = {
      customer: {
        name: customerName.trim(),
        phone: customerPhone.trim(),
        email: currentUser.email,
        address: customerAddress.trim(),
        village: customerVillage.trim() || selectedVillage || currentUser.village || '',
      },
      storeId: primaryStoreId,
      storeName: primaryStoreName,
      items: cart.map((it) => ({
        productId: it.id,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        unit: it.unit || '1 item',
        category: it.category || 'food',
        isVeg: it.isVeg,
        image: it.image,
      })),
      subtotal: cartSubtotal,
      deliveryFee,
      platformFee: platformCommunityFee,
      totalAmount: totalPayable,
      paymentMethod,
      prescriptionUrl,
    };

    const res = await createOrderApi(orderPayload);
    setIsSubmitting(false);

    if (res.success && res.order) {
      setOrderPlacedData(res.order);
      setPrescriptionUrl(null);
      clearCart();
      refreshOrders();
      showToast('Order placed successfully!');

      if (res.order.smsNotification?.lastMessage) {
        triggerSmsAlert({
          phone: customerPhone.trim(),
          title: 'Order Confirmation',
          message: res.order.smsNotification.lastMessage,
        });
      }
    } else {
      showToast(res.message || 'Failed to place order. Please try again.', 'error');
    }
  };

  const handleTrackOrder = () => {
    setOrderPlacedData(null);
    setIsCartOpen(false);
    setActiveTab('orders');
  };

  return (
    <>
      {/* Store Switch Confirmation Modal */}
      <AnimatePresence>
        {pendingCartProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={cancelReplaceCart}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              className="modal-card max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-lg bg-primary-50 text-primary flex items-center justify-center">
                  <Store size={18} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Replace cart items?</h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-5">
                Your cart currently contains items from <strong>{primaryStoreName}</strong>. Would
                you like to clear your current cart and start a new one from{' '}
                <strong>{pendingCartProduct.storeName}</strong>?
              </p>
              <div className="flex justify-end gap-2.5">
                <button type="button" className="btn-secondary" onClick={cancelReplaceCart}>
                  Keep Current Cart
                </button>
                <button type="button" className="btn-primary" onClick={confirmReplaceCart}>
                  Start Fresh Cart
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-over Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="cart-drawer-overlay"
            onClick={handleClose}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="cart-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cart-header">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag size={20} className="text-primary" />
                  <h3 className="text-lg font-bold">Your Cart</h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn static"
                  aria-label="Close cart"
                  onClick={handleClose}
                >
                  <X size={16} />
                </button>
              </div>

              {orderPlacedData ? (
                <div className="flex flex-col items-center justify-center flex-1 p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4 text-emerald-600">
                    <CheckCircle2 size={36} />
                  </div>

                  {orderPlacedData.orderNumber && (
                    <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide mb-3">
                      {orderPlacedData.orderNumber}
                    </span>
                  )}

                  <h3 className="text-xl font-bold mb-2">
                    Order Placed with {orderPlacedData.storeName}
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed mb-6 max-w-xs">
                    Your order has been sent to the local vendor for confirmation.
                  </p>

                  <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-6 text-left text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Payable:</span>
                      <span className="font-extrabold text-slate-900">
                        ₹{orderPlacedData.totalAmount} ({orderPlacedData.paymentMethod})
                      </span>
                    </div>
                    {orderPlacedData.customer?.village && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Area:</span>
                        <span className="font-semibold">{orderPlacedData.customer.village}</span>
                      </div>
                    )}
                    {orderPlacedData.customer?.address && (
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500">Address:</span>
                        <span className="font-semibold text-right">
                          {orderPlacedData.customer.address}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2.5 w-full">
                    <button
                      type="button"
                      className="btn-primary w-full justify-center"
                      onClick={handleTrackOrder}
                    >
                      <Truck size={17} />
                      <span>Track Live Order Status</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary w-full justify-center"
                      onClick={handleClose}
                    >
                      Continue Browsing
                    </button>
                  </div>
                </div>
              ) : cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center flex-1 p-8 text-center">
                  <ShoppingBag size={48} className="text-slate-300 mb-4" />
                  <h4 className="text-slate-700 font-bold mb-1">Your cart is empty</h4>
                  <p className="text-slate-400 text-sm">
                    Add meals, groceries, or pharmacy items from local stores to start an order.
                  </p>
                </div>
              ) : (
                <>
                  <div className="cart-items-body">
                    {primaryStoreName && (
                      <div className="flex items-center justify-between text-xs bg-primary-50 text-primary-800 px-3 py-2 rounded-lg font-semibold">
                        <span className="flex items-center gap-1.5">
                          <Store size={14} /> Ordering from: {primaryStoreName}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            clearCart();
                            setPrescriptionUrl(null);
                          }}
                          className="text-primary-700 hover:underline font-bold"
                        >
                          Clear
                        </button>
                      </div>
                    )}

                    <AnimatePresence initial={false}>
                      {cart.map((item) => (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 24 }}
                          className="cart-item-row"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="font-bold text-sm text-slate-900 truncate">
                              {item.name}
                            </div>
                            <div className="text-xs text-slate-400">
                              ₹{item.price} each{item.unit ? ` • ${item.unit}` : ''}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="qty-counter scale-90">
                              <button
                                type="button"
                                className="qty-btn"
                                onClick={() => updateCartQuantity(item.id, -1)}
                              >
                                <Minus size={12} />
                              </button>
                              <span className="qty-val">{item.quantity}</span>
                              <button
                                type="button"
                                className="qty-btn"
                                onClick={() => updateCartQuantity(item.id, 1)}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                            <span className="font-extrabold text-sm min-w-[48px] text-right">
                              ₹{item.price * item.quantity}
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {!currentUser && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-medium">
                          <UserCheck size={15} className="text-amber-700 flex-shrink-0" />
                          Sign in required to place and track orders.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCartOpen(false);
                            setIsAuthModalOpen(true);
                          }}
                          className="font-bold text-primary hover:underline flex-shrink-0"
                        >
                          Sign In
                        </button>
                      </div>
                    )}

                    {/* Delivery Details */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 mt-1 flex flex-col gap-3">
                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">
                          Village / Area
                        </label>
                        <input
                          type="text"
                          value={customerVillage}
                          onChange={(e) => setCustomerVillage(e.target.value)}
                          placeholder="Enter village or panchayat area"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">
                          Your Name *
                        </label>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Full name"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">
                          Mobile Number *
                        </label>
                        <input
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="10-digit mobile number"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">
                          Delivery Address / Landmark *
                        </label>
                        <input
                          type="text"
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          placeholder="House number, ward, or nearby landmark"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1.5">
                          Payment Mode
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {['Cash on Delivery', 'UPI on Delivery'].map((method) => (
                            <button
                              key={method}
                              type="button"
                              onClick={() => setPaymentMethod(method)}
                              className={`p-2 text-xs rounded-lg border transition-colors ${
                                paymentMethod === method
                                  ? 'font-bold bg-primary-50 border-primary text-primary'
                                  : 'font-medium bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              {method === 'Cash on Delivery' ? 'Cash on Delivery' : 'UPI on Handover'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                      <ShieldCheck size={16} className="text-emerald-600 flex-shrink-0" />
                      <span>Pay only upon delivery after inspecting your items.</span>
                    </div>

                    {hasPharmacyItems && (
                      <PrescriptionUpload
                        onUploadSuccess={(url) => setPrescriptionUrl(url)}
                        onClear={() => setPrescriptionUrl(null)}
                      />
                    )}
                  </div>

                  <div className="cart-footer">
                    <div className="flex flex-col gap-1.5 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <span>Items Subtotal</span>
                        <span>₹{cartSubtotal}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Delivery Fee</span>
                        <span>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Platform Fee</span>
                        <span>₹{platformCommunityFee}</span>
                      </div>
                      <div className="flex justify-between font-extrabold text-base text-slate-900 pt-2 border-t border-slate-200 mt-1">
                        <span>Total Payable</span>
                        <span>₹{totalPayable}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn-primary w-full py-3 justify-center"
                      onClick={handlePlaceOrder}
                      disabled={isSubmitting}
                    >
                      <span>
                        {isSubmitting
                          ? 'Placing Order...'
                          : currentUser
                          ? `Confirm Order (${paymentMethod})`
                          : 'Sign In to Place Order'}
                      </span>
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

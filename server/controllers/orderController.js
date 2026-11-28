import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { getDBStatus } from '../config/db.js';
import { memoryStore } from '../config/memoryStore.js';
import { buildCaseInsensitiveRegex, isValidObjectId } from '../utils/helpers.js';

const VALID_STATUSES = [
  'Placed',
  'Accepted',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];
const TERMINAL_STATUSES = ['Delivered', 'Cancelled'];
const VALID_PAYMENT_METHODS = ['Cash on Delivery', 'UPI on Delivery'];

const generateSmsMessage = (orderNumber, storeName, status, totalAmount, riderName = 'Raju') => {
  switch (status) {
    case 'Placed':
      return `[CommunityCart Rural Gateway] Order #${orderNumber} placed at ${storeName}. Total: ₹${totalAmount} (COD). Shopkeeper notified.`;
    case 'Accepted':
      return `[CommunityCart] Great news! ${storeName} accepted order #${orderNumber}. Preparing your fresh village order now.`;
    case 'Preparing':
      return `[CommunityCart] Order #${orderNumber} is being freshly cooked/packed at ${storeName}.`;
    case 'Out for Delivery':
      return `[CommunityCart] Order #${orderNumber} is OUT FOR DELIVERY! Village rider ${riderName} is en route to your doorstep.`;
    case 'Delivered':
      return `[CommunityCart] Order #${orderNumber} was DELIVERED successfully! Paid in cash. Thank you for supporting local village shops.`;
    case 'Cancelled':
      return `[CommunityCart] Order #${orderNumber} has been cancelled.`;
    default:
      return `[CommunityCart] Status update for order #${orderNumber}: ${status}`;
  }
};

const generateUniqueOrderNumber = () => {
  const rand = crypto.randomInt(10000, 99999);
  return `ORD-${rand}`;
};

const findCatalogProduct = async (productId, name) => {
  if (getDBStatus()) {
    if (productId && isValidObjectId(productId)) {
      const byId = await Product.findById(productId);
      if (byId) return byId;
    }
    if (name) {
      const byName = await Product.findOne({ name: buildCaseInsensitiveRegex(name, true) });
      if (byName) return byName;
    }
    return null;
  }

  if (productId) {
    const byId = memoryStore.products.find((p) => p.id === productId);
    if (byId) return byId;
  }
  if (name) {
    return memoryStore.products.find((p) => p.name.toLowerCase() === String(name).trim().toLowerCase()) || null;
  }
  return null;
};

export const createOrder = async (req, res) => {
  try {
    const { customer, storeId, storeName, items, paymentMethod = 'Cash on Delivery', prescriptionUrl } =
      req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart items are required to place an order.' });
    }

    if (!customer || !String(customer.name || '').trim() || !String(customer.phone || '').trim() || !String(customer.address || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Customer name, phone number, and delivery address are required.',
      });
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment method. Must be one of: ${VALID_PAYMENT_METHODS.join(', ')}.`,
      });
    }

    const resolvedItems = [];
    let resolvedStoreName = storeName ? String(storeName).trim() : '';
    let resolvedStoreId = storeId ? String(storeId).trim() : '';

    for (const rawItem of items) {
      const qty = Number(rawItem.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          success: false,
          message: `Invalid quantity for item "${rawItem.name || 'unknown'}".`,
        });
      }

      const catalogItem = await findCatalogProduct(rawItem.id || rawItem.productId, rawItem.name);
      if (catalogItem && catalogItem.inStock === false) {
        return res.status(400).json({
          success: false,
          message: `"${catalogItem.name}" is currently out of stock.`,
        });
      }

      const itemPrice = catalogItem ? Number(catalogItem.price) : Number(rawItem.price);
      if (Number.isNaN(itemPrice) || itemPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid price for item "${rawItem.name || 'unknown'}".`,
        });
      }

      if (catalogItem) {
        if (!resolvedStoreName) resolvedStoreName = catalogItem.storeName;
        if (!resolvedStoreId && catalogItem.storeId) resolvedStoreId = String(catalogItem.storeId);
        if (
          resolvedStoreName &&
          catalogItem.storeName &&
          catalogItem.storeName.toLowerCase() !== resolvedStoreName.toLowerCase()
        ) {
          return res.status(400).json({
            success: false,
            message: 'All items in a single order must belong to the same store.',
          });
        }
      }

      resolvedItems.push({
        productId: catalogItem
          ? String(catalogItem._id || catalogItem.id)
          : String(rawItem.id || rawItem.productId || `prod-${Date.now()}`),
        name: catalogItem ? catalogItem.name : String(rawItem.name).trim(),
        price: itemPrice,
        quantity: qty,
        unit: (catalogItem ? catalogItem.unit : rawItem.unit) || '1 item',
        category: (catalogItem ? catalogItem.category : rawItem.category) || 'food',
        isVeg: catalogItem ? catalogItem.isVeg !== false : rawItem.isVeg !== false,
        image: (catalogItem ? catalogItem.image : rawItem.image) || '',
      });
    }

    const hasPharmacyItems = resolvedItems.some((it) => it.category === 'pharmacy');
    if (hasPharmacyItems && !prescriptionUrl) {
      return res.status(400).json({
        success: false,
        message: 'A valid medical prescription is required for pharmacy orders.',
      });
    }

    const calcSubtotal = resolvedItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
    const calcDelivery = calcSubtotal > 150 ? 0 : 15;
    const calcPlatform = 2;
    const calcTotal = calcSubtotal + calcDelivery + calcPlatform;

    const finalStoreName = resolvedStoreName || 'Sharma Ji Ka Mess & Dhaba';
    const orderNumber = generateUniqueOrderNumber();
    const initialStatus = 'Placed';
    const smsText = generateSmsMessage(orderNumber, finalStoreName, initialStatus, calcTotal);
    const customerEmail = (req.user?.email || customer.email || 'guest@rampur.in').toLowerCase();

    const orderPayload = {
      orderNumber,
      customer: {
        name: String(customer.name).trim(),
        phone: String(customer.phone).trim(),
        email: customerEmail,
        address: String(customer.address).trim(),
        village: String(customer.village || req.user?.village || 'Rampur Panchayat').trim(),
      },
      storeId: resolvedStoreId || 'store-1',
      storeName: finalStoreName,
      items: resolvedItems,
      subtotal: calcSubtotal,
      deliveryFee: calcDelivery,
      platformFee: calcPlatform,
      totalAmount: calcTotal,
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          timestamp: new Date(),
          note: `Order placed via ${paymentMethod}`,
        },
      ],
      prescriptionUrl: prescriptionUrl || null,
      paymentMethod,
      paymentStatus: 'Pending',
      smsNotification: {
        sent: true,
        lastMessage: smsText,
        recipientPhone: String(customer.phone).trim(),
        timestamp: new Date(),
      },
    };

    if (getDBStatus()) {
      const newOrder = await Order.create(orderPayload);
      return res.status(201).json({ success: true, order: newOrder });
    }

    const mockOrder = {
      id: `ord-${Date.now()}`,
      ...orderPayload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    memoryStore.orders.unshift(mockOrder);
    return res.status(201).json({ success: true, order: mockOrder });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const { email } = req.params;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Customer email is required.' });
    }

    if (
      req.user.role !== 'admin' &&
      req.user.email.toLowerCase() !== email.trim().toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to view your own orders.',
      });
    }

    if (getDBStatus()) {
      const orders = await Order.find({
        'customer.email': buildCaseInsensitiveRegex(email, true),
      }).sort({ createdAt: -1 });
      return res.json({ success: true, count: orders.length, orders });
    }

    const userOrders = memoryStore.orders.filter(
      (o) => o.customer?.email?.toLowerCase() === email.trim().toLowerCase()
    );
    return res.json({ success: true, count: userOrders.length, orders: userOrders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getVendorOrders = async (req, res) => {
  try {
    const { storeName } = req.params;

    if (
      req.user.role === 'vendor' &&
      req.user.storeName &&
      storeName &&
      storeName !== 'all' &&
      req.user.storeName.toLowerCase() !== storeName.trim().toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to view orders for your assigned store.',
      });
    }

    const effectiveStore =
      req.user.role === 'vendor' && req.user.storeName ? req.user.storeName : storeName;

    if (getDBStatus()) {
      const query =
        effectiveStore && effectiveStore !== 'all'
          ? { storeName: buildCaseInsensitiveRegex(effectiveStore) }
          : {};
      const orders = await Order.find(query).sort({ createdAt: -1 });
      return res.json({ success: true, count: orders.length, orders });
    }

    let vendorOrders = [...memoryStore.orders];
    if (effectiveStore && effectiveStore !== 'all') {
      vendorOrders = vendorOrders.filter((o) =>
        o.storeName?.toLowerCase().includes(effectiveStore.trim().toLowerCase())
      );
    }
    return res.json({ success: true, count: vendorOrders.length, orders: vendorOrders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    if (getDBStatus()) {
      const orders = await Order.find().sort({ createdAt: -1 });
      return res.json({ success: true, count: orders.length, orders });
    }

    return res.json({ success: true, count: memoryStore.orders.length, orders: memoryStore.orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note, riderName } = req.body;

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    let order = null;
    if (getDBStatus()) {
      if (isValidObjectId(id)) {
        order = await Order.findById(id);
      } else {
        order = await Order.findOne({ orderNumber: id });
      }
    } else {
      order = memoryStore.orders.find((o) => o.id === id || o._id === id || o.orderNumber === id);
    }

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Role & ownership authorization
    if (req.user.role === 'citizen') {
      const isOwner = order.customer?.email?.toLowerCase() === req.user.email.toLowerCase();
      if (!isOwner || status !== 'Cancelled' || order.status !== 'Placed') {
        return res.status(403).json({
          success: false,
          message: 'Citizens can only cancel their own orders before acceptance.',
        });
      }
    } else if (req.user.role === 'vendor') {
      if (
        req.user.storeName &&
        order.storeName?.toLowerCase() !== req.user.storeName.toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: 'You can only update orders belonging to your own store.',
        });
      }
    }

    if (TERMINAL_STATUSES.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status of an order that is already ${order.status}.`,
      });
    }

    order.status = status;
    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status,
      timestamp: getDBStatus() ? new Date() : new Date().toISOString(),
      note: note || `Status changed to ${status}`,
    });

    const smsText = generateSmsMessage(
      order.orderNumber,
      order.storeName,
      status,
      order.totalAmount,
      riderName
    );
    order.smsNotification = {
      sent: true,
      lastMessage: smsText,
      recipientPhone: order.customer?.phone,
      timestamp: getDBStatus() ? new Date() : new Date().toISOString(),
    };

    if (status === 'Delivered') {
      order.paymentStatus = 'Completed';
    }

    if (getDBStatus()) {
      await order.save();
    }

    return res.json({ success: true, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

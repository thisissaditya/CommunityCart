import Store from '../models/Store.js';
import Product from '../models/Product.js';
import { getDBStatus } from '../config/db.js';
import { memoryStore } from '../config/memoryStore.js';
import { buildCaseInsensitiveRegex, isValidObjectId } from '../utils/helpers.js';

const VALID_PRODUCT_CATEGORIES = ['food', 'grocery', 'pharmacy', 'agro'];

const resolveStoreForProduct = async (storeName, storeId) => {
  if (getDBStatus()) {
    if (storeId && isValidObjectId(storeId)) {
      const byId = await Store.findById(storeId);
      if (byId) return byId;
    }
    if (storeName) {
      const byName = await Store.findOne({ name: buildCaseInsensitiveRegex(storeName, true) });
      if (byName) return byName;
    }
    return null;
  }

  if (storeId) {
    const byId = memoryStore.stores.find((s) => s.id === storeId);
    if (byId) return byId;
  }
  if (storeName) {
    const byName = memoryStore.stores.find(
      (s) => s.name.toLowerCase() === String(storeName).trim().toLowerCase()
    );
    if (byName) return byName;
  }
  return null;
};

const ensureStoreForProduct = async (storeName, storeId, category, user) => {
  const existing = await resolveStoreForProduct(storeName, storeId);
  if (existing) return existing;
  if (!storeName || !String(storeName).trim()) return null;

  const trimmedName = String(storeName).trim();
  const resolvedCategory = VALID_PRODUCT_CATEGORIES.includes(String(category || user?.storeCategory || '').toLowerCase())
    ? String(category || user?.storeCategory).toLowerCase()
    : 'food';
  const village = user?.village || 'Rampur Panchayat';
  const ownerName = user?.name || 'Local Vendor';
  const phone = user?.phone || '';

  if (getDBStatus()) {
    return await Store.create({
      name: trimmedName,
      category: resolvedCategory,
      description: `Verified local ${resolvedCategory} enterprise in ${village}.`,
      ownerName,
      phone,
      village,
      address: village,
      isOpen: true,
    });
  }

  const newStore = {
    id: `store-${Date.now()}`,
    name: trimmedName,
    category: resolvedCategory,
    description: `Verified local ${resolvedCategory} enterprise in ${village}.`,
    ownerName,
    phone,
    village,
    address: village,
    rating: 4.5,
    deliveryTime: '20-30 mins',
    deliveryFee: 0,
    minOrder: 40,
    openHours: '08:00 AM - 09:00 PM',
    isOpen: true,
    featuredBadge: 'Local Partner',
    image: '',
  };
  memoryStore.stores.unshift(newStore);
  return newStore;
};

export const getStores = async (req, res) => {
  try {
    const { category, village } = req.query;

    if (getDBStatus()) {
      const query = {};
      if (category && category !== 'all') {
        query.category = buildCaseInsensitiveRegex(category, true);
      }
      if (village && village !== 'all') {
        query.village = buildCaseInsensitiveRegex(village);
      }
      const stores = await Store.find(query);
      return res.json({ success: true, count: stores.length, stores });
    }

    let result = [...memoryStore.stores];
    if (category && category !== 'all') {
      result = result.filter((s) => s.category.toLowerCase() === category.toLowerCase());
    }
    if (village && village !== 'all') {
      result = result.filter((s) => s.village.toLowerCase().includes(village.toLowerCase()));
    }

    return res.json({ success: true, count: result.length, stores: result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getStoreById = async (req, res) => {
  try {
    const { id } = req.params;

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Store not found' });
      }
      const store = await Store.findById(id);
      if (!store) return res.status(404).json({ success: false, message: 'Store not found' });
      const products = await Product.find({ storeId: store._id });
      return res.json({ success: true, store, products });
    }

    const store = memoryStore.stores.find((s) => s.id === id);
    if (!store) return res.status(404).json({ success: false, message: 'Store not found' });
    const products = memoryStore.products.filter((p) => p.storeId === id);

    return res.json({ success: true, store, products });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getProducts = async (req, res) => {
  try {
    const { category, search, storeId, storeName } = req.query;

    if (getDBStatus()) {
      const query = {};
      if (category && category !== 'all') {
        query.category = buildCaseInsensitiveRegex(category, true);
      }
      if (storeId && isValidObjectId(storeId)) {
        query.storeId = storeId;
      }
      if (storeName && storeName.trim()) {
        query.storeName = buildCaseInsensitiveRegex(storeName, true);
      }
      if (search && search.trim()) {
        const searchRegex = buildCaseInsensitiveRegex(search);
        query.$or = [
          { name: searchRegex },
          { description: searchRegex },
          { subcategory: searchRegex },
          { storeName: searchRegex },
        ];
      }
      const products = await Product.find(query).sort({ createdAt: -1 });
      return res.json({ success: true, count: products.length, products });
    }

    let result = [...memoryStore.products];
    if (category && category !== 'all') {
      result = result.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (storeId) {
      result = result.filter((p) => p.storeId === storeId);
    }
    if (storeName && storeName.trim()) {
      const targetStore = storeName.trim().toLowerCase();
      result = result.filter((p) => p.storeName?.toLowerCase() === targetStore);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q) ||
          p.storeName?.toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, count: result.length, products: result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getSearchSuggestions = async (req, res) => {
  try {
    const rawQ = (req.query.q || '').trim();
    const q = rawQ.toLowerCase();
    const popularSearches = [
      'Shudh Ghee Thali',
      'Paneer Butter Masala',
      'Dal Makhani',
      'Khasta Samosa',
      'Desi Ghee Jalebi',
      'Chakki Atta',
      'Paracetamol 650mg',
      'Kulhad Chai',
      'Chole Bhature',
      'Mustard Oil',
      'Fresh Buffalo Milk',
      'Dal Baati Churma',
    ];

    if (!q) {
      return res.json({
        success: true,
        popularSearches,
        suggestions: popularSearches.slice(0, 5),
        products: [],
        stores: [],
      });
    }

    if (getDBStatus()) {
      const regex = buildCaseInsensitiveRegex(rawQ);
      const productMatches = await Product.find({
        $or: [{ name: regex }, { subcategory: regex }, { description: regex }],
      }).limit(5);

      const storeMatches = await Store.find({
        $or: [{ name: regex }, { category: regex }, { description: regex }],
      }).limit(3);

      const suggestions = [
        ...new Set([
          ...productMatches.map((p) => p.name),
          ...storeMatches.map((s) => s.name),
          ...popularSearches.filter((term) => term.toLowerCase().includes(q)),
        ]),
      ].slice(0, 6);

      return res.json({
        success: true,
        query: q,
        popularSearches,
        suggestions,
        products: productMatches,
        stores: storeMatches,
      });
    }

    const productMatches = memoryStore.products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const storeMatches = memoryStore.stores
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.category?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const suggestions = [
      ...new Set([
        ...productMatches.map((p) => p.name),
        ...storeMatches.map((s) => s.name),
        ...popularSearches.filter((term) => term.toLowerCase().includes(q)),
      ]),
    ].slice(0, 6);

    return res.json({
      success: true,
      query: q,
      popularSearches,
      suggestions,
      products: productMatches,
      stores: storeMatches,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      storeId,
      storeName: bodyStoreName,
      category,
      subcategory,
      price,
      originalPrice,
      unit,
      description,
      image,
      isVeg,
      inStock,
    } = req.body;

    if (!name || !String(name).trim() || price === undefined || !category) {
      return res.status(400).json({
        success: false,
        message: 'Please provide item name, price, and category.',
      });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid positive number.',
      });
    }

    const normalizedCategory = String(category).trim().toLowerCase();
    if (!VALID_PRODUCT_CATEGORIES.includes(normalizedCategory)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${VALID_PRODUCT_CATEGORIES.join(', ')}.`,
      });
    }

    const targetStoreName =
      req.user?.role === 'vendor'
        ? req.user.storeName || bodyStoreName
        : bodyStoreName || req.user?.storeName || 'Sharma Ji Ka Mess & Dhaba';

    if (!targetStoreName) {
      return res.status(400).json({
        success: false,
        message: 'No store assigned to this vendor account.',
      });
    }

    const matchedStore = await ensureStoreForProduct(targetStoreName, storeId, normalizedCategory, req.user);
    const resolvedOriginalPrice =
      originalPrice && !Number.isNaN(Number(originalPrice)) && Number(originalPrice) >= numericPrice
        ? Number(originalPrice)
        : numericPrice;

    if (getDBStatus()) {
      const newProd = await Product.create({
        name: String(name).trim(),
        storeId: matchedStore?._id || null,
        storeName: matchedStore?.name || targetStoreName.trim(),
        category: normalizedCategory,
        subcategory: subcategory ? String(subcategory).trim() : 'General',
        price: numericPrice,
        originalPrice: resolvedOriginalPrice,
        unit: unit ? String(unit).trim() : '1 item',
        description: description ? String(description).trim() : '',
        image: image ? String(image).trim() : '',
        inStock: inStock !== false,
        isVeg: isVeg !== false,
      });
      return res.status(201).json({ success: true, product: newProd });
    }

    const newProd = {
      id: `prod-${Date.now()}`,
      name: String(name).trim(),
      storeId: matchedStore?.id || storeId || 'store-1',
      storeName: matchedStore?.name || targetStoreName.trim(),
      category: normalizedCategory,
      subcategory: subcategory ? String(subcategory).trim() : 'General',
      price: numericPrice,
      originalPrice: resolvedOriginalPrice,
      unit: unit ? String(unit).trim() : '1 item',
      description: description ? String(description).trim() : 'Fresh locally provided item',
      image: image ? String(image).trim() : '',
      inStock: inStock !== false,
      isVeg: isVeg !== false,
    };

    memoryStore.products.unshift(newProd);
    return res.status(201).json({ success: true, product: newProd });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleProductStock = async (req, res) => {
  try {
    const { id } = req.params;

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      const product = await Product.findById(id);
      if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

      if (
        req.user?.role === 'vendor' &&
        req.user.storeName &&
        product.storeName?.toLowerCase() !== req.user.storeName.toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: 'You can only update inventory belonging to your own store.',
        });
      }

      product.inStock = !product.inStock;
      await product.save();
      return res.json({ success: true, product });
    }

    const product = memoryStore.products.find((p) => p.id === id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    if (
      req.user?.role === 'vendor' &&
      req.user.storeName &&
      product.storeName?.toLowerCase() !== req.user.storeName.toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only update inventory belonging to your own store.',
      });
    }

    product.inStock = !product.inStock;
    return res.json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, subcategory, price, originalPrice, unit, description, image, inStock, isVeg } =
      req.body;

    if (price !== undefined && (Number.isNaN(Number(price)) || Number(price) <= 0)) {
      return res.status(400).json({ success: false, message: 'Price must be greater than 0.' });
    }
    if (category && !VALID_PRODUCT_CATEGORIES.includes(String(category).toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Invalid product category.' });
    }

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      const product = await Product.findById(id);
      if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

      if (
        req.user?.role === 'vendor' &&
        req.user.storeName &&
        product.storeName?.toLowerCase() !== req.user.storeName.toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: 'You can only edit products belonging to your own store.',
        });
      }

      if (name !== undefined) product.name = String(name).trim();
      if (category !== undefined) product.category = String(category).toLowerCase();
      if (subcategory !== undefined) product.subcategory = String(subcategory).trim();
      if (price !== undefined) product.price = Number(price);
      if (originalPrice !== undefined) product.originalPrice = Number(originalPrice);
      if (unit !== undefined) product.unit = String(unit).trim();
      if (description !== undefined) product.description = String(description).trim();
      if (image !== undefined) product.image = String(image).trim();
      if (inStock !== undefined) product.inStock = Boolean(inStock);
      if (isVeg !== undefined) product.isVeg = Boolean(isVeg);

      await product.save();
      return res.json({ success: true, product });
    }

    const product = memoryStore.products.find((p) => p.id === id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    if (
      req.user?.role === 'vendor' &&
      req.user.storeName &&
      product.storeName?.toLowerCase() !== req.user.storeName.toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit products belonging to your own store.',
      });
    }

    if (name !== undefined) product.name = String(name).trim();
    if (category !== undefined) product.category = String(category).toLowerCase();
    if (subcategory !== undefined) product.subcategory = String(subcategory).trim();
    if (price !== undefined) product.price = Number(price);
    if (originalPrice !== undefined) product.originalPrice = Number(originalPrice);
    if (unit !== undefined) product.unit = String(unit).trim();
    if (description !== undefined) product.description = String(description).trim();
    if (image !== undefined) product.image = String(image).trim();
    if (inStock !== undefined) product.inStock = Boolean(inStock);
    if (isVeg !== undefined) product.isVeg = Boolean(isVeg);

    return res.json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      const product = await Product.findById(id);
      if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

      if (
        req.user?.role === 'vendor' &&
        req.user.storeName &&
        product.storeName?.toLowerCase() !== req.user.storeName.toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete products belonging to your own store.',
        });
      }

      await product.deleteOne();
      return res.json({ success: true, message: 'Product deleted successfully.' });
    }

    const index = memoryStore.products.findIndex((p) => p.id === id);
    if (index === -1) return res.status(404).json({ success: false, message: 'Product not found' });

    const product = memoryStore.products[index];
    if (
      req.user?.role === 'vendor' &&
      req.user.storeName &&
      product.storeName?.toLowerCase() !== req.user.storeName.toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete products belonging to your own store.',
      });
    }

    memoryStore.products.splice(index, 1);
    return res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const bulkCreateProducts = async (req, res) => {
  try {
    const { products } = req.body;
    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of products.' });
    }

    const sanitizedItems = [];
    for (const item of products) {
      const name = item?.name ? String(item.name).trim() : '';
      const numericPrice = Number(item?.price);
      const rawCat = String(item?.category || 'food').trim().toLowerCase();
      const category = VALID_PRODUCT_CATEGORIES.includes(rawCat) ? rawCat : 'food';

      if (!name || Number.isNaN(numericPrice) || numericPrice <= 0) {
        continue;
      }

      const targetStoreName =
        req.user?.role === 'vendor'
          ? req.user.storeName || item.storeName
          : item.storeName || req.user?.storeName || 'Sharma Ji Ka Mess & Dhaba';

      const matchedStore = await ensureStoreForProduct(targetStoreName, item.storeId, category, req.user);
      const origPrice =
        item.originalPrice && !Number.isNaN(Number(item.originalPrice)) && Number(item.originalPrice) >= numericPrice
          ? Number(item.originalPrice)
          : numericPrice;

      sanitizedItems.push({
        name,
        storeId: matchedStore?._id || matchedStore?.id || item.storeId || null,
        storeName: matchedStore?.name || targetStoreName || 'Sharma Ji Ka Mess & Dhaba',
        category,
        subcategory: item.subcategory ? String(item.subcategory).trim() : 'General',
        price: numericPrice,
        originalPrice: origPrice,
        unit: item.unit ? String(item.unit).trim() : '1 item',
        description: item.description ? String(item.description).trim() : 'Authentic local item',
        image: item.image ? String(item.image).trim() : '',
        inStock: item.inStock !== false,
        isVeg: item.isVeg !== false,
      });
    }

    if (sanitizedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid products found. Each item requires a valid name and positive price.',
      });
    }

    if (getDBStatus()) {
      const dbDocs = sanitizedItems.map(({ storeId, ...rest }) => ({
        ...rest,
        storeId: storeId && isValidObjectId(storeId) ? storeId : null,
      }));
      const created = await Product.insertMany(dbDocs);
      return res.status(201).json({ success: true, count: created.length, products: created });
    }

    const added = sanitizedItems.map((item, index) => ({
      id: `prod-${Date.now()}-${index}`,
      ...item,
      storeId: item.storeId || 'store-1',
    }));

    memoryStore.products.unshift(...added);
    return res.status(201).json({ success: true, count: added.length, products: added });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

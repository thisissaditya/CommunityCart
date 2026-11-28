import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Plus, Minus, Tag, ChevronDown, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const ProductCard = ({ product }) => {
  const { cart, addToCart, updateCartQuantity } = useApp();
  const [showDetails, setShowDetails] = useState(false);

  const cartItem = cart.find((item) => item.id === product.id);
  const qty = cartItem ? cartItem.quantity : 0;
  const isOutOfStock = product.inStock === false;

  const discountAmount =
    product.originalPrice && product.originalPrice > product.price
      ? product.originalPrice - product.price
      : 0;

  return (
    <motion.div
      layout
      whileHover={{ y: isOutOfStock ? 0 : -2 }}
      transition={{ duration: 0.18 }}
      className={`product-card ${isOutOfStock ? 'opacity-75' : ''}`}
    >
      <div className="product-img-wrap">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="product-img"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
            <Package size={28} />
          </div>
        )}

        {discountAmount > 0 && !isOutOfStock && (
          <div className="absolute top-2 left-2 bg-emerald-600 text-white text-[11px] font-extrabold px-2 py-0.5 rounded flex items-center gap-1">
            <Tag size={10} />
            SAVE ₹{discountAmount}
          </div>
        )}

        {isOutOfStock && (
          <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center">
            <span className="bg-white text-slate-900 text-xs font-extrabold px-2.5 py-1 rounded-full shadow-sm">
              OUT OF STOCK
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-1 gap-2">
        {typeof product.isVeg === 'boolean' ? (
          <div
            className="veg-indicator"
            style={{ borderColor: product.isVeg ? '#15803d' : '#b91c1c' }}
            title={product.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
          >
            <div
              className="veg-dot"
              style={{ backgroundColor: product.isVeg ? '#15803d' : '#b91c1c' }}
            />
          </div>
        ) : (
          <span className="text-[10px] font-bold uppercase text-slate-400">
            {product.category}
          </span>
        )}
        <span className="text-[11px] font-semibold text-slate-400 uppercase truncate">
          {product.storeName}
        </span>
      </div>

      <h4 className="product-name">{product.name}</h4>
      <div className="product-unit">{product.unit}</div>

      {(product.description || product.subcategory) && (
        <div className="mb-2">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            aria-expanded={showDetails}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-primary transition-colors"
          >
            <span>{showDetails ? 'Hide details' : 'More info'}</span>
            <motion.span
              animate={{ rotate: showDetails ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="inline-flex"
            >
              <ChevronDown size={12} />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {showDetails && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-1.5 p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-600 leading-relaxed">
                  {product.subcategory && (
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                      {product.subcategory}
                    </div>
                  )}
                  {product.description || 'Verified local store item.'}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="product-footer">
        <div className="price-row">
          <span className="curr-price">₹{product.price}</span>
          {product.originalPrice > product.price && (
            <span className="orig-price">₹{product.originalPrice}</span>
          )}
        </div>

        {isOutOfStock ? (
          <button
            type="button"
            disabled
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-400 cursor-not-allowed"
          >
            Sold Out
          </button>
        ) : qty === 0 ? (
          <button
            type="button"
            className="btn-add-item"
            onClick={() => addToCart(product)}
          >
            + ADD
          </button>
        ) : (
          <div className="qty-counter">
            <button
              type="button"
              className="qty-btn"
              aria-label={`Decrease quantity of ${product.name}`}
              onClick={() => updateCartQuantity(product.id, -1)}
            >
              <Minus size={13} />
            </button>
            <span className="qty-val">{qty}</span>
            <button
              type="button"
              className="qty-btn"
              aria-label={`Increase quantity of ${product.name}`}
              onClick={() => updateCartQuantity(product.id, 1)}
            >
              <Plus size={13} />
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

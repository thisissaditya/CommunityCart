import React, { useState } from 'react';
import { Star, Clock, MapPin, Truck, CheckCircle2, ChevronDown, Store } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const StoreCard = ({ store, isSelected = false, onSelect }) => {
  const [showMore, setShowMore] = useState(false);

  const toggleMore = (e) => {
    e.stopPropagation();
    setShowMore((prev) => !prev);
  };

  return (
    <motion.div
      layout
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className={`store-card cursor-pointer ${isSelected ? 'ring-2 ring-primary border-primary' : ''}`}
      onClick={onSelect}
    >
      <div className="store-img-wrap">
        {store.image ? (
          <img
            src={store.image}
            alt={store.name}
            className="store-img"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
            <Store size={36} />
          </div>
        )}
        {store.featuredBadge && (
          <span className="store-badge-top">{store.featuredBadge}</span>
        )}
        {store.deliveryTime && (
          <div className="store-delivery-time">
            <Clock size={12} className="text-primary" />
            <span>{store.deliveryTime}</span>
          </div>
        )}
      </div>

      <div className="store-body">
        <div className="store-name-row">
          <h3 className="store-title">{store.name}</h3>
          {store.rating !== undefined && store.rating !== null && (
            <div className="rating-badge">
              <Star size={11} fill="#ffffff" />
              <span>{store.rating}</span>
            </div>
          )}
        </div>

        {store.ownerName && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
            <CheckCircle2 size={13} className="text-emerald-600 flex-shrink-0" />
            <span>Managed by {store.ownerName}</span>
          </div>
        )}

        {store.description && <p className="store-desc">{store.description}</p>}

        <div className="store-meta-row">
          <div className="flex items-center gap-1 min-w-0">
            <MapPin size={13} className="text-slate-400 flex-shrink-0" />
            <span className="truncate">{store.address || store.village || 'Local Service Area'}</span>
          </div>
          <div className="flex items-center gap-1 font-bold text-emerald-700 flex-shrink-0">
            <Truck size={13} />
            <span>
              {store.deliveryFee === 0
                ? 'FREE'
                : store.deliveryFee !== undefined
                ? `₹${store.deliveryFee}`
                : 'Standard'}
            </span>
          </div>
        </div>

        {/* Smooth Expandable Details */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={toggleMore}
            aria-expanded={showMore}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-primary transition-colors"
          >
            <span>{showMore ? 'Hide store info' : 'More info'}</span>
            <motion.span
              animate={{ rotate: showMore ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="inline-flex"
            >
              <ChevronDown size={14} />
            </motion.span>
          </button>

          <span className="text-xs font-bold text-primary">
            {isSelected ? 'Filtering Menu' : 'Browse Menu →'}
          </span>
        </div>

        <AnimatePresence initial={false}>
          {showMore && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Category</span>
                  <span className="font-semibold capitalize text-slate-800">
                    {store.category || 'General'}
                  </span>
                </div>
                {store.village && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Village Area</span>
                    <span className="font-semibold text-slate-800">{store.village}</span>
                  </div>
                )}
                {store.phone && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Contact</span>
                    <a href={`tel:${store.phone}`} className="font-semibold text-primary hover:underline">
                      {store.phone}
                    </a>
                  </div>
                )}
                {store.openHours && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Hours</span>
                    <span className="font-semibold text-slate-800">{store.openHours}</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

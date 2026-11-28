import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Search,
  Utensils,
  ShoppingBasket,
  Pill,
  AlertOctagon,
  HeartHandshake,
  PhoneCall,
  TrendingUp,
  Store,
  X,
  ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchSearchSuggestionsApi } from '../../services/api';

export const HeroSection = () => {
  const {
    selectedCategory,
    setSelectedCategory,
    setSelectedStore,
    searchQuery,
    setSearchQuery,
    setActiveTab,
    setIsEmergencyModalOpen,
  } = useApp();

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [suggestionsData, setSuggestionsData] = useState({
    popularSearches: [],
    suggestions: [],
    products: [],
    stores: [],
  });
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const searchContainerRef = useRef(null);

  useEffect(() => {
    if (!isSearchFocused && !searchQuery.trim()) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      const res = await fetchSearchSuggestionsApi(searchQuery);
      if (!cancelled && res.success) {
        setSuggestionsData({
          popularSearches: res.popularSearches,
          suggestions: res.suggestions,
          products: res.products,
          stores: res.stores,
        });
      }
      if (!cancelled) {
        setLoadingSuggestions(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, isSearchFocused]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (term) => {
    setSearchQuery(term);
    setSelectedStore(null);
    setIsSearchFocused(false);
    setActiveTab('marketplace');
  };

  const handleSelectStore = (store) => {
    setSelectedStore(store);
    setSearchQuery('');
    setIsSearchFocused(false);
    setActiveTab('marketplace');
  };

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    setSelectedStore(null);
    setSearchQuery('');
    setIsSearchFocused(false);
    setActiveTab('marketplace');
  };

  const services = [
    {
      id: 'food',
      title: 'Food & Mess Meals',
      sub: 'Daily thalis, rotis & snacks',
      icon: <Utensils size={24} color="#EA580C" />,
      bgColor: '#FFF7ED',
      type: 'category',
    },
    {
      id: 'grocery',
      title: 'Kirana & Produce',
      sub: 'Atta, milk, spices & veggies',
      icon: <ShoppingBasket size={24} color="#059669" />,
      bgColor: '#ECFDF5',
      type: 'category',
    },
    {
      id: 'pharmacy',
      title: 'Local Pharmacy',
      sub: 'Medicines, first-aid & kits',
      icon: <Pill size={24} color="#2563EB" />,
      bgColor: '#EFF6FF',
      type: 'category',
    },
    {
      id: 'complaints',
      title: 'Civic Grievances',
      sub: 'Road, electricity, water repair',
      icon: <AlertOctagon size={24} color="#D97706" />,
      bgColor: '#FEF3C7',
      type: 'tab',
      tabName: 'complaints',
    },
    {
      id: 'events',
      title: 'Health Camps & Drives',
      sub: 'Screenings, blood & welfare camps',
      icon: <HeartHandshake size={24} color="#7C3AED" />,
      bgColor: '#F5F3FF',
      type: 'tab',
      tabName: 'events',
    },
    {
      id: 'sos',
      title: 'Emergency SOS',
      sub: 'Ambulance 108 & Police 112',
      icon: <PhoneCall size={24} color="#DC2626" />,
      bgColor: '#FEF2F2',
      type: 'sos',
    },
  ];

  const handleTileClick = (service) => {
    if (service.type === 'category') {
      setSelectedCategory(service.id);
      setSelectedStore(null);
      setActiveTab('marketplace');
    } else if (service.type === 'tab') {
      setActiveTab(service.tabName);
    } else if (service.type === 'sos') {
      setIsEmergencyModalOpen(true);
    }
  };

  const hasQuery = Boolean(searchQuery.trim());
  const hasAnyResults =
    suggestionsData.suggestions.length > 0 ||
    suggestionsData.products.length > 0 ||
    suggestionsData.stores.length > 0;

  return (
    <div>
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="hero-banner"
      >
        <div className="hero-glow-1" />
        <div className="hero-glow-2" />
        <div className="hero-content">
          <div className="hero-tag">
            <span>Empowering Rural &amp; Semi-Urban Communities</span>
          </div>
          <h1 className="hero-title">
            Village Essentials &amp; Civic Care, <span>Delivered Together.</span>
          </h1>
          <p className="hero-desc">
            Order meals from local kitchens, procure daily provisions from village kirana shops,
            upload prescriptions for pharmacy orders, and track civic complaints in one place.
          </p>

          {/* Search with Real-time Backend Recommendations */}
          <div ref={searchContainerRef} className="relative w-full max-w-[640px]">
            <div className="hero-search-box">
              <input
                type="text"
                className="hero-search-input"
                placeholder="Search meals, groceries, medicines, or local stores..."
                aria-label="Search marketplace"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setIsSearchFocused(false);
                    setActiveTab('marketplace');
                  } else if (e.key === 'Escape') {
                    setIsSearchFocused(false);
                  }
                }}
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="bg-transparent border-none text-slate-400 hover:text-slate-700 cursor-pointer p-1.5 mr-1 flex items-center transition-colors"
                >
                  <X size={16} />
                </button>
              )}

              <button
                type="button"
                className="hero-search-btn"
                onClick={() => {
                  setIsSearchFocused(false);
                  setActiveTab('marketplace');
                }}
              >
                <Search size={18} />
                <span>Search</span>
              </button>
            </div>

            <AnimatePresence>
              {isSearchFocused && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white rounded-2xl shadow-xl border border-slate-200 z-[200] overflow-hidden max-h-[440px] flex flex-col"
                >
                  {/* Category Shortcut Strip */}
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-extrabold text-slate-400 uppercase">
                      Categories:
                    </span>
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'food', label: 'Food & Mess' },
                      { id: 'grocery', label: 'Kirana' },
                      { id: 'pharmacy', label: 'Pharmacy' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectCategory(cat.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${
                          selectedCategory === cat.id
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Dropdown Body */}
                  <div className="overflow-y-auto p-4 flex flex-col gap-4">
                    {loadingSuggestions ? (
                      <div className="py-4 text-center text-xs text-slate-400 font-medium">
                        Searching catalogue...
                      </div>
                    ) : !hasQuery ? (
                      suggestionsData.popularSearches.length > 0 ? (
                        <div>
                          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-400 uppercase mb-2.5">
                            <TrendingUp size={13} className="text-primary" />
                            <span>Popular Searches</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {suggestionsData.popularSearches.map((term, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => handleSelectSuggestion(term)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-primary-50 hover:text-primary flex items-center gap-1.5 transition-colors"
                              >
                                <Search size={11} className="text-slate-400" />
                                <span>{term}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="py-3 text-center text-xs text-slate-400">
                          Start typing to search verified stores and products.
                        </div>
                      )
                    ) : (
                      <>
                        {suggestionsData.suggestions.length > 0 && (
                          <div>
                            <div className="text-[11px] font-extrabold text-slate-400 uppercase mb-1.5">
                              Suggestions
                            </div>
                            <div className="flex flex-col gap-1">
                              {suggestionsData.suggestions.map((sug, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => handleSelectSuggestion(sug)}
                                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-50 text-left transition-colors"
                                >
                                  <Search size={13} className="text-slate-400" />
                                  <span>{sug}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {suggestionsData.products.length > 0 && (
                          <div>
                            <div className="text-[11px] font-extrabold text-slate-400 uppercase mb-2">
                              Matching Products ({suggestionsData.products.length})
                            </div>
                            <div className="flex flex-col gap-1.5">
                              {suggestionsData.products.map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => handleSelectSuggestion(p.name)}
                                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-100 text-left transition-colors"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    {p.image && (
                                      <img
                                        src={p.image}
                                        alt={p.name}
                                        className="w-8 h-8 rounded-md object-cover flex-shrink-0"
                                      />
                                    )}
                                    <div className="min-w-0">
                                      <div className="text-sm font-bold text-slate-900 truncate">
                                        {p.name}
                                      </div>
                                      <div className="text-xs text-slate-400 truncate">
                                        {p.storeName}
                                        {p.unit ? ` • ${p.unit}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 flex-shrink-0">
                                    <strong className="text-sm text-slate-900">₹{p.price}</strong>
                                    <ArrowRight size={13} className="text-slate-400" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {suggestionsData.stores.length > 0 && (
                          <div>
                            <div className="text-[11px] font-extrabold text-slate-400 uppercase mb-2">
                              Matching Local Stores
                            </div>
                            <div className="flex flex-col gap-1.5">
                              {suggestionsData.stores.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => handleSelectStore(s)}
                                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-100 text-left transition-colors"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-md bg-primary-100 text-primary flex items-center justify-center flex-shrink-0">
                                      <Store size={16} />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-sm font-bold text-slate-900 truncate">
                                        {s.name}
                                      </div>
                                      <div className="text-xs text-slate-400 truncate">
                                        {s.category?.toUpperCase()}
                                        {s.village ? ` • ${s.village}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                  {s.rating && (
                                    <span className="text-xs font-bold text-primary flex-shrink-0">
                                      ★ {s.rating}
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {!hasAnyResults && (
                          <div className="py-4 text-center text-slate-400 text-xs">
                            Press Enter to search for "{searchQuery}"
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Press <strong>Enter</strong> to search
                    </span>
                    <span>
                      Press <strong>Esc</strong> to dismiss
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Services Grid */}
      <div className="services-section-title">
        <div>
          <h2>Essential Village Services</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Select a service to browse verified local providers and civic initiatives
          </p>
        </div>
      </div>

      <div className="service-tiles-grid">
        {services.map((s) => {
          const isSelected = s.type === 'category' && selectedCategory === s.id;
          return (
            <motion.button
              key={s.id}
              type="button"
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className={`service-tile-card text-left ${isSelected ? 'active' : ''}`}
              onClick={() => handleTileClick(s)}
            >
              <div className="service-icon-wrap" style={{ backgroundColor: s.bgColor }}>
                {s.icon}
              </div>
              <div className="service-tile-title">{s.title}</div>
              <div className="service-tile-sub">{s.sub}</div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

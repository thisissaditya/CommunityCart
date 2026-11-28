import React, { useState } from 'react';
import { PlusCircle, FileSpreadsheet, Package, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const InventoryPanel = ({
  products,
  defaultStoreName,
  onToggleStock,
  onAddProduct,
  onBulkImportCsv,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);

  // Single Product Form
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [category, setCategory] = useState('food');
  const [unit, setUnit] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // CSV Text
  const [csvText, setCsvText] = useState('');

  const handleSubmitSingle = async (e) => {
    e.preventDefault();
    if (!name.trim() || !price) return;

    setSubmitting(true);
    const ok = await onAddProduct({
      name: name.trim(),
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      category,
      unit: unit.trim() || '1 item',
      description: description.trim(),
      image: image.trim() || undefined,
      storeName: defaultStoreName,
    });
    setSubmitting(false);

    if (ok) {
      setShowAddModal(false);
      setName('');
      setPrice('');
      setOriginalPrice('');
      setUnit('');
      setDescription('');
      setImage('');
    }
  };

  const handleCsvFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setCsvText(ev.target.result);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmitCsv = async () => {
    if (!csvText.trim()) return;
    setSubmitting(true);
    const ok = await onBulkImportCsv(csvText);
    setSubmitting(false);
    if (ok) {
      setCsvText('');
      setShowCsvModal(false);
    }
  };

  return (
    <div className="data-table-card mb-8">
      <div className="table-header-row flex-wrap gap-3">
        <div>
          <h3 className="text-lg font-bold">Store Product Inventory &amp; Stock Control</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage catalogue items and real-time availability
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-secondary py-2 px-3.5 text-xs"
            onClick={() => setShowCsvModal(true)}
          >
            <FileSpreadsheet size={14} />
            <span>CSV Import</span>
          </button>
          <button
            type="button"
            className="btn-primary py-2 px-3.5 text-xs"
            onClick={() => setShowAddModal(true)}
          >
            <PlusCircle size={14} />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">
          No products in this catalogue yet. Add your first item or import via CSV.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Item Details</th>
                <th>Category</th>
                <th>Price</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-9 h-9 rounded-lg object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center flex-shrink-0">
                          <Package size={16} />
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-400">{p.storeName}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="capitalize font-semibold">{p.category}</span>
                  </td>
                  <td>
                    <strong className="text-slate-900">₹{p.price}</strong>
                  </td>
                  <td>{p.unit}</td>
                  <td>
                    {p.inStock !== false ? (
                      <span className="status-badge resolved">In Stock</span>
                    ) : (
                      <span className="status-badge critical">Out of Stock</span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary py-1.5 px-3 text-xs"
                      onClick={() => onToggleStock(p.id)}
                    >
                      {p.inStock !== false ? 'Mark Sold Out' : 'Mark Available'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CSV Bulk Import Modal */}
      <AnimatePresence>
        {showCsvModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setShowCsvModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="modal-card max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet size={20} className="text-primary" />
                  <h3 className="text-lg font-bold">Import Inventory via CSV</h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn static"
                  aria-label="Close CSV import modal"
                  onClick={() => setShowCsvModal(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-slate-500 text-xs mb-4">
                Upload a <code>.csv</code> file or paste rows using format:{' '}
                <code>Name, Price, Category, Unit, Description</code>
              </p>

              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileUpload}
                className="block w-full text-xs text-slate-600 mb-3 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
              />

              <textarea
                rows={5}
                placeholder="Name, Price, Category, Unit, Description"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-xs font-mono"
              />

              <div className="flex justify-end gap-2.5 mt-4">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowCsvModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={submitting}
                  onClick={handleSubmitCsv}
                >
                  <FileSpreadsheet size={15} />
                  <span>{submitting ? 'Importing...' : 'Parse & Import CSV'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Add Product Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-xl font-bold">Add Item to Catalogue</h3>
                <button
                  type="button"
                  className="modal-close-btn static"
                  aria-label="Close add item modal"
                  onClick={() => setShowAddModal(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <p className="text-slate-500 text-xs mb-5">
                Publish a new item to your store catalogue.
              </p>

              <form onSubmit={handleSubmitSingle} className="flex flex-col gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Product or meal name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="food">Food &amp; Mess</option>
                      <option value="grocery">Kirana &amp; Produce</option>
                      <option value="pharmacy">Pharmacy</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="0"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      MRP (Optional)
                    </label>
                    <input
                      type="number"
                      min="1"
                      placeholder="0"
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Package / Serving Unit
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 1 kg, 1 plate"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Image URL (Optional)
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Short Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Brief details for buyers..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 mt-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowAddModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={submitting}>
                    {submitting ? 'Publishing...' : 'Publish Item'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

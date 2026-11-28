import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, FileText, CheckCircle, X, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { uploadPrescriptionApi } from '../../services/api';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const VALID_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];

export const PrescriptionUpload = ({ onUploadSuccess, onClear }) => {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadComplete, setUploadComplete] = useState(false);
  const inputRef = useRef(null);
  const { showToast } = useApp();

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleFileSelection = (selectedFile) => {
    if (!VALID_TYPES.includes(selectedFile.type)) {
      showToast('Please upload a PNG, JPG, or PDF file', 'error');
      return;
    }
    if (selectedFile.size > MAX_FILE_BYTES) {
      showToast('File exceeds the 5 MB maximum limit', 'error');
      return;
    }
    setFile(selectedFile);
    setUploadComplete(false);
    if (onClear) onClear();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFileSelection(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setFile(null);
    setUploadComplete(false);
    if (inputRef.current) inputRef.current.value = '';
    if (onClear) onClear();
  };

  const uploadFile = async () => {
    if (!file || uploading) return;
    setUploading(true);

    const data = await uploadPrescriptionApi(file);
    setUploading(false);

    if (data.success && data.url) {
      setUploadComplete(true);
      onUploadSuccess(data.url);
      showToast('Prescription uploaded and attached to order.');
    } else {
      showToast(data.message || 'Upload failed. Please try again.', 'error');
    }
  };

  return (
    <div className="w-full my-4">
      <div className="flex items-center gap-2 mb-1.5">
        <FileText size={16} className="text-slate-600" />
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Valid Prescription Required
        </h4>
      </div>
      <p className="text-xs text-slate-500 mb-3">
        Your cart includes pharmacy items. Upload a doctor&apos;s prescription to proceed.
      </p>

      <AnimatePresence mode="wait">
        {!file ? (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className={`relative rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center transition-all duration-200 ${
              dragActive
                ? 'border-primary-500 bg-primary-50 shadow-sm'
                : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              aria-label="Upload prescription file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleChange}
              accept=".jpg,.jpeg,.png,.pdf"
            />
            <motion.div
              animate={{ y: dragActive ? -4 : 0 }}
              className="bg-white p-3 rounded-full shadow-sm mb-3 text-primary-600"
            >
              <UploadCloud size={22} />
            </motion.div>
            <p className="text-sm font-medium text-slate-700 text-center">
              <span className="text-primary-600 font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-400 mt-1">PNG, JPG, or PDF (max. 5 MB)</p>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="bg-primary-50 text-primary-600 p-2 rounded-lg flex-shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{file.name}</p>
                  <p className="text-xs text-slate-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>

              {!uploading && (
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove prescription file"
                  className="text-slate-400 hover:text-red-500 transition-colors p-1"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {uploading && (
              <div className="mt-4 w-full bg-primary-50 text-primary-700 rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                <span>Uploading prescription...</span>
              </div>
            )}

            {!uploading && !uploadComplete && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={uploadFile}
                className="mt-4 w-full bg-slate-900 text-white rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
              >
                <UploadCloud size={16} />
                <span>Upload Prescription</span>
              </motion.button>
            )}

            {uploadComplete && (
              <div className="mt-4 w-full bg-emerald-50 text-emerald-700 rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
                <CheckCircle size={16} />
                <span>Attached to Order</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

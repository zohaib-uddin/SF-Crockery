import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiArrowLeft,
  FiSave,
  FiUploadCloud,
  FiBox,
  FiCheck,
  FiTrash2,
  FiStar,
  FiLayers,
  FiDollarSign,
  FiPackage,
  FiEye,
  FiAlertCircle,
} from 'react-icons/fi';
import api from '../../utils/api.js';
import { useStore } from '../../../store/useStore.ts';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE, formatPrice } from '../../../utils/formatters.ts';

// Auto-generate slug helper
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
};

export const ProductFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingDetails, setFetchingDetails] = useState(isEditing);

  // Form State (completely empty on Add New Product)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    short_description: '',
    description: '',
    brand: '',
    origin: '',
    dishwasher_safe: '',
    microwave_safe: '',
    category_id: '',
    price: '',
    compare_price: '',
    stock_quantity: '',
    material: '',
    care_instructions: '',
    is_active: true,
    is_featured: false,
    is_bestseller: false,
  });

  // Key Highlights State
  const [keyHighlights, setKeyHighlights] = useState([]);
  const [highlightInput, setHighlightInput] = useState('');

  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [errors, setErrors] = useState({});

  // Media / Gallery State
  // List of string URLs (either already hosted or base64 / blob preview)
  const [images, setImages] = useState([]);
  const [newImageInputUrl, setNewImageInputUrl] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);

  // 1. Fetch Categories for dropdown
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await api.get('/categories');
        if (res.data?.success && Array.isArray(res.data.data)) {
          setCategories(res.data.data);
        }
      } catch (_) {}
    };
    loadCategories();
  }, []);

  // 2. Fetch existing product details on Edit
  useEffect(() => {
    if (!isEditing) return;

    const loadProduct = async () => {
      setFetchingDetails(true);
      try {
        const res = await api.get(`/products/${id}`);
        if (res.data?.success && res.data.data) {
          const p = res.data.data;
          setFormData({
            name: p.name || '',
            slug: p.slug || '',
            short_description: p.short_description || '',
            description: p.description || '',
            brand: p.brand || '',
            origin: p.origin || '',
            dishwasher_safe:
              p.dishwasher_safe === true || p.dishwasher_safe === 'yes'
                ? 'yes'
                : p.dishwasher_safe === false || p.dishwasher_safe === 'no'
                ? 'no'
                : '',
            microwave_safe:
              p.microwave_safe === true || p.microwave_safe === 'yes'
                ? 'yes'
                : p.microwave_safe === false || p.microwave_safe === 'no'
                ? 'no'
                : '',
            category_id: p.category_id ? String(p.category_id) : '',
            price: p.price !== undefined && p.price !== null ? String(p.price) : '',
            compare_price: p.compare_price ? String(p.compare_price) : '',
            stock_quantity: p.stock_quantity !== undefined && p.stock_quantity !== null ? String(p.stock_quantity) : '',
            material: p.material || '',
            care_instructions: p.care_instructions || '',
            is_active: p.is_active !== false,
            is_featured: Boolean(p.is_featured),
            is_bestseller: Boolean(p.is_bestseller),
          });

          if (Array.isArray(p.key_highlights)) {
            setKeyHighlights(p.key_highlights);
          } else if (typeof p.key_highlights === 'string') {
            try {
              const parsed = JSON.parse(p.key_highlights);
              if (Array.isArray(parsed)) setKeyHighlights(parsed);
            } catch (_) {}
          }

          if (Array.isArray(p.images)) {
            setImages(p.images);
          }
          setIsSlugManuallyEdited(true);
        } else {
          toast.error('Product not found.');
          navigate('/admin/products');
        }
      } catch (err) {
        toast.error('Failed to load product details.');
      } finally {
        setFetchingDetails(false);
      }
    };

    loadProduct();
  }, [id, isEditing, navigate]);

  // Key Highlights Helper Functions
  const handleAddHighlight = () => {
    if (!highlightInput.trim()) return;
    setKeyHighlights((prev) => [...prev, highlightInput.trim()]);
    setHighlightInput('');
    if (errors.keyHighlights) setErrors((prev) => ({ ...prev, keyHighlights: '' }));
  };

  const handleHighlightKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddHighlight();
    }
  };

  const handleRemoveHighlight = (idx) => {
    setKeyHighlights((prev) => prev.filter((_, i) => i !== idx));
  };

  const insertHighlightFormatting = (wrapper) => {
    if (!highlightInput.trim()) {
      setHighlightInput(`${wrapper}Sample Highlight${wrapper}`);
    } else {
      setHighlightInput(`${wrapper}${highlightInput}${wrapper}`);
    }
  };

  // Name Change & Slug Generator
  const handleNameChange = (e) => {
    const val = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: isSlugManuallyEdited ? prev.slug : slugify(val),
    }));

    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: '' }));
    }
  };


  // Image Upload Handling: Upload directly to Cloudinary (folder: sm-crockery/products) via /api/upload
  const handleFilesSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const validFiles = [];
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
        toast.error(`File "${file.name}" is not a supported image format.`);
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        toast.error(`File "${file.name}" exceeds 8MB size limit.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploadingImages(true);
    const toastId = toast.loading(`Uploading ${validFiles.length} image(s) to Cloudinary...`);

    try {
      const uploadFormData = new FormData();
      uploadFormData.append('folder', 'sm-crockery/products');
      validFiles.forEach((file) => {
        uploadFormData.append('images', file);
      });

      const res = await api.post('/upload', uploadFormData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.success && Array.isArray(res.data.data?.urls) && res.data.data.urls.length > 0) {
        setImages((prev) => [...prev, ...res.data.data.urls]);
        toast.success(`Successfully uploaded ${res.data.data.urls.length} image(s) to Cloudinary.`, { id: toastId });
        if (errors.images) setErrors((prev) => ({ ...prev, images: '' }));
      } else {
        throw new Error('Upload returned no URLs');
      }
    } catch (err) {
      console.warn('Direct Cloudinary upload notice, reading local preview:', err);
      // Fallback: Read as base64 data URLs
      let processed = 0;
      const newBase64Urls = [];
      validFiles.forEach((file) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) newBase64Urls.push(event.target.result);
          processed++;
          if (processed === validFiles.length) {
            setImages((prev) => [...prev, ...newBase64Urls]);
            toast.success(`Attached ${newBase64Urls.length} image(s) to gallery.`, { id: toastId });
            if (errors.images) setErrors((prev) => ({ ...prev, images: '' }));
          }
        };
        reader.onerror = () => {
          processed++;
        };
        reader.readAsDataURL(file);
      });
    } finally {
      setUploadingImages(false);
    }
  };

  // Add Direct Image URL
  const handleAddDirectUrl = () => {
    if (!newImageInputUrl.trim()) return;
    if (!newImageInputUrl.startsWith('http') && !newImageInputUrl.startsWith('data:') && !newImageInputUrl.startsWith('/')) {
      toast.error('Please enter a valid HTTP/HTTPS image URL.');
      return;
    }
    setImages((prev) => [...prev, newImageInputUrl.trim()]);
    setNewImageInputUrl('');
    if (errors.images) setErrors((prev) => ({ ...prev, images: '' }));
    toast.success('Image URL attached to gallery.');
  };

  // Set as Main Thumbnail (moves to index 0)
  const handleSetMainImage = (index) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.unshift(item);
      return copy;
    });
    toast.success('Main thumbnail set (moved to primary slot).');
  };

  // Remove Image from Gallery
  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Form Validation: Enforce strict required validation on ALL fields
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Product title / name is required.';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Product name must have at least 2 characters.';
    }

    if (!formData.slug.trim()) {
      newErrors.slug = 'Product slug (URL handle) is required.';
    }

    if (!formData.short_description.trim()) {
      newErrors.short_description = 'Short description (card teaser) is required.';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Full product overview and description is required.';
    }

    if (!formData.category_id) {
      newErrors.category_id = 'Please select a primary category for this product.';
    }

    if (!formData.price || isNaN(Number(formData.price)) || Number(formData.price) <= 0) {
      newErrors.price = 'Please provide a valid positive price in PKR.';
    }

    if (
      formData.compare_price &&
      (isNaN(Number(formData.compare_price)) || Number(formData.compare_price) < 0)
    ) {
      newErrors.compare_price = 'Compare price cannot be negative.';
    }

    if (
      formData.stock_quantity === '' ||
      isNaN(Number(formData.stock_quantity)) ||
      Number(formData.stock_quantity) < 0
    ) {
      newErrors.stock_quantity = 'Stock quantity must be a non-negative number.';
    }

    if (!formData.material.trim()) {
      newErrors.material = 'Material composition is required (e.g. Bone China, Stoneware).';
    }

    if (!formData.brand.trim()) {
      newErrors.brand = 'Brand / Collection name is required.';
    }

    if (!formData.origin.trim()) {
      newErrors.origin = 'Origin country is required.';
    }

    if (!formData.care_instructions.trim()) {
      newErrors.care_instructions = 'Care and cleaning instructions are required.';
    }

    if (formData.dishwasher_safe !== 'yes' && formData.dishwasher_safe !== 'no') {
      newErrors.dishwasher_safe = 'Please select whether this product is dishwasher safe.';
    }

    if (formData.microwave_safe !== 'yes' && formData.microwave_safe !== 'no') {
      newErrors.microwave_safe = 'Please select whether this product is microwave safe.';
    }

    if (keyHighlights.length === 0) {
      newErrors.keyHighlights = 'Please provide at least 1 key highlight bullet point.';
    }

    if (images.length === 0) {
      newErrors.images = 'Please upload at least 1 product image.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please review the required fields highlighted in the form.');
      return;
    }

    setLoading(true);
    try {
      let response;

      // Filter valid images (handles base64 data URLs, http/https URLs, and root-relative paths)
      const validImages = images.filter(
        (img) => img && (img.startsWith('http') || img.startsWith('data:') || img.startsWith('/'))
      );

      // Clean specifications payload
      const payload = {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        short_description: formData.short_description.trim(),
        description: formData.description.trim(),
        brand: formData.brand.trim(),
        origin: formData.origin.trim(),
        dishwasher_safe: formData.dishwasher_safe === 'yes',
        microwave_safe: formData.microwave_safe === 'yes',
        price: Number(formData.price),
        compare_price: formData.compare_price ? Number(formData.compare_price) : null,
        category_id: formData.category_id ? Number(formData.category_id) : null,
        stock_quantity: Number(formData.stock_quantity),
        material: formData.material.trim(),
        care_instructions: formData.care_instructions.trim(),
        key_highlights: keyHighlights,
        images: validImages,
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        is_bestseller: formData.is_bestseller,
      };

      if (isEditing) {
        response = await api.put(`/products/${id}`, payload);
      } else {
        response = await api.post('/products', payload);
      }

      if (response.data?.success) {
        useStore.getState().fetchCatalog();
        toast.success(
          isEditing
            ? `Product "${formData.name}" updated successfully.`
            : `Product "${formData.name}" published successfully.`
        );
        navigate('/admin/products');
      } else {
        toast.error(response.data?.message || 'Failed to save product.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error occurred while saving product.');
    } finally {
      setLoading(false);
    }
  };


  if (fetchingDetails) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center p-8">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-sm font-medium">Fetching product data from catalog...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl pb-20">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium">
        <Link to="/admin/dashboard" className="hover:text-blue-600 transition-colors">
          Dashboard
        </Link>
        <span>/</span>
        <Link to="/admin/products" className="hover:text-blue-600 transition-colors">
          Products
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">
          {isEditing ? 'Edit Product' : 'Add New Product'}
        </span>
      </nav>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="p-2 text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
            title="Back to Products"
          >
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {isEditing ? `Edit: ${formData.name}` : 'Add New Product'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {isEditing
                ? 'Update product details, pricing, inventory quantity, and image gallery.'
                : 'Create and publish a new dinnerware or kitchen product.'}
            </p>
          </div>
        </div>

        {isEditing && (
          <Link
            to={`/product/${formData.slug || id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-colors self-start sm:self-auto"
          >
            <FiEye className="w-4 h-4 text-blue-600" />
            <span>View on Storefront</span>
          </Link>
        )}
      </div>

      {/* Two-Column Form Layout (Left: 2/3, Right: 1/3) */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Main Product Details (2/3 Width) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Basic Information */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <FiBox className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Basic Information
              </h2>
            </div>

            {/* Product Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Product Title / Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={handleNameChange}
                placeholder="e.g. Imperial 72-Piece Bone China Dinner Set with 24K Gold Trim"
                className={`w-full px-3.5 py-2.5 text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.name
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1 font-medium">{errors.name}</p>}
            </div>

            {/* Slug */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Product Slug (URL Handle) <span className="text-red-500">*</span>
                </label>
                {isSlugManuallyEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, slug: slugify(prev.name) }));
                      setIsSlugManuallyEdited(false);
                    }}
                    className="text-[11px] text-blue-600 hover:underline"
                  >
                    Reset Auto-slug
                  </button>
                )}
              </div>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, slug: slugify(e.target.value) }));
                  setIsSlugManuallyEdited(true);
                  if (errors.slug) setErrors((prev) => ({ ...prev, slug: '' }));
                }}
                placeholder="e.g. imperial-72-piece-bone-china-dinner-set"
                className={`w-full px-3.5 py-2.5 text-sm font-mono border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.slug
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
              />
              {errors.slug && <p className="text-xs text-red-500 mt-1 font-medium">{errors.slug}</p>}
            </div>

            {/* Short Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Short Description (Card Teaser) <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                value={formData.short_description}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, short_description: e.target.value }));
                  if (errors.short_description) setErrors((prev) => ({ ...prev, short_description: '' }));
                }}
                placeholder="Summary snippet displayed on category grids and search results..."
                className={`w-full px-3.5 py-2.5 text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.short_description
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
              />
              {errors.short_description && <p className="text-xs text-red-500 mt-1 font-medium">{errors.short_description}</p>}
            </div>

            {/* Full Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Product Overview & Specifications <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={5}
                value={formData.description}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, description: e.target.value }));
                  if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
                }}
                placeholder="Describe material grading, pieces included (plates, bowls, platters), craftsmanship, heat resistance, and packaging specifications..."
                className={`w-full px-3.5 py-2.5 text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.description
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
              />
              {errors.description && <p className="text-xs text-red-500 mt-1 font-medium">{errors.description}</p>}
            </div>
          </div>

          {/* Card: Key Highlights Feature */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FiStar className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Key Highlights & Selling Points <span className="text-red-500">*</span>
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {keyHighlights.length} Highlight{keyHighlights.length === 1 ? '' : 's'}
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Add bullet-point highlights displayed under the product overview on the storefront. Press <strong>Enter</strong> or click Add to append to list.
            </p>

            {/* Formatting Helpers & Input Row */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="text-[11px] font-medium mr-1">Quick Formatting:</span>
                <button
                  type="button"
                  onClick={() => insertHighlightFormatting('**')}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 font-bold rounded text-slate-800 transition"
                  title="Wrap in bold markdown (**text**)"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => insertHighlightFormatting('*')}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 italic font-serif rounded text-slate-800 transition"
                  title="Wrap in italic markdown (*text*)"
                >
                  I
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  onKeyDown={handleHighlightKeyDown}
                  placeholder="e.g. 100% Food-grade safe, lead-free and cadmium-free glaze."
                  className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={handleAddHighlight}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
                >
                  Add Highlight
                </button>
              </div>
              {errors.keyHighlights && <p className="text-xs text-red-500 font-medium">{errors.keyHighlights}</p>}
            </div>

            {/* Rendered Highlights List */}
            {keyHighlights.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {keyHighlights.map((hl, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-800 group hover:border-blue-200 transition"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                      <span className="font-medium break-words">{hl}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveHighlight(idx)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded transition shrink-0"
                      title="Remove highlight"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>


          {/* Card 2: Media & Image Gallery */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FiUploadCloud className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Product Gallery
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-medium">
                {images.length} Image(s) Attached
              </span>
            </div>

            {/* Drag & Drop Upload Zone */}
            <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-6 text-center transition-colors bg-slate-50/50 hover:bg-blue-50/20">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                <FiUploadCloud className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Upload Product Images</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                Drag and drop multiple JPEG, PNG, or WebP files, or browse from your device (Max 5MB each).
              </p>
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer transition-colors">
                <span>Browse Local Files</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFilesSelect}
                  className="hidden"
                />
              </label>
            </div>

            {/* Direct URL input fallback */}
            <div className="flex gap-2">
              <input
                type="url"
                value={newImageInputUrl}
                onChange={(e) => setNewImageInputUrl(e.target.value)}
                placeholder="Or paste direct image URL (e.g. Unsplash or Cloudinary link)..."
                className="flex-1 px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={handleAddDirectUrl}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Add URL
              </button>
            </div>

            {/* Uploaded Images Grid */}
            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative group rounded-xl border border-slate-200 bg-slate-100 overflow-hidden aspect-square"
                  >
                    <img
                      src={img}
                      alt={`Product preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />

                    {/* Main image badge */}
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-blue-600 text-white font-bold text-[9px] uppercase tracking-wider rounded-md shadow-xs">
                        Main
                      </span>
                    )}

                    {/* Action Overlay */}
                    <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                      {idx !== 0 && (
                        <button
                          type="button"
                          onClick={() => handleSetMainImage(idx)}
                          className="p-1.5 bg-white text-slate-800 rounded-lg hover:bg-blue-600 hover:text-white transition-colors text-xs font-semibold"
                          title="Set as Main Thumbnail"
                        >
                          <FiStar className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="p-1.5 bg-white text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-colors"
                        title="Delete image"
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {errors.images && <p className="text-xs text-red-500 font-medium">{errors.images}</p>}
          </div>
        </div>

        {/* RIGHT COLUMN: Sidebar Settings (1/3 Width) */}
        <div className="space-y-6">
          {/* Card 1: Status & Visibility */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-100">
              Publishing & Visibility
            </h3>

            {/* Status Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Product Status
              </label>
              <select
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, is_active: e.target.value === 'active' }))
                }
                className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="active">Active (Visible on Storefront)</option>
                <option value="inactive">Inactive (Hidden Draft)</option>
              </select>
            </div>

            {/* Checkboxes: Featured & Bestseller */}
            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData((prev) => ({ ...prev, is_featured: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                />
                <span className="text-xs font-medium text-slate-700">
                  Featured Product (Spotlight on Homepage)
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_bestseller}
                  onChange={(e) => setFormData((prev) => ({ ...prev, is_bestseller: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                />
                <span className="text-xs font-medium text-slate-700">
                  Mark as Bestseller (Trending Ribbon)
                </span>
              </label>
            </div>
          </div>

          {/* Card 2: Categorization */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-100">
              Classification
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Primary Category <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, category_id: e.target.value }));
                  if (errors.category_id) setErrors((prev) => ({ ...prev, category_id: '' }));
                }}
                className={`w-full px-3 py-2 text-xs sm:text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                  errors.category_id
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500'
                }`}
              >
                <option value="">-- Select Category --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.category_id && <p className="text-xs text-red-500 mt-1 font-medium">{errors.category_id}</p>}
            </div>
          </div>

          {/* Card 3: Pricing */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-100">
              Pricing Details (PKR)
            </h3>

            {/* Price */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sale Price (PKR) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs font-bold text-slate-400">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, price: e.target.value }));
                    if (errors.price) setErrors((prev) => ({ ...prev, price: '' }));
                  }}
                  placeholder="48500"
                  className={`w-full pl-10 pr-3.5 py-2 text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-bold ${
                    errors.price
                      ? 'border-red-400 focus:ring-red-400'
                      : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                  }`}
                />
              </div>
              {errors.price && <p className="text-xs text-red-500 mt-1 font-medium">{errors.price}</p>}
            </div>

            {/* Compare Price */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Compare Price (Original MSRP)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs font-bold text-slate-400">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.compare_price}
                  onChange={(e) => setFormData((prev) => ({ ...prev, compare_price: e.target.value }))}
                  placeholder="58000"
                  className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Displays strikethrough price on storefront showing customer savings.
              </p>
            </div>

            {/* Storefront Delivery Charges Preview */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-medium">Storefront Delivery Charges</span>
                <span className="font-bold text-slate-900">
                  {Number(formData.price || 0) >= FREE_DELIVERY_THRESHOLD
                    ? 'FREE'
                    : formatPrice(STANDARD_DELIVERY_FEE)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Standard Rate (under {formatPrice(FREE_DELIVERY_THRESHOLD)}):</span>
                <span className="font-semibold text-slate-700">{formatPrice(STANDARD_DELIVERY_FEE)}</span>
              </div>
              {Number(formData.price || 0) > 0 && (
                <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between font-bold text-slate-900">
                  <span>Customer Total (1 Unit):</span>
                  <span className="text-blue-700">
                    {formatPrice(
                      Number(formData.price) +
                        (Number(formData.price) >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE)
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Card 4: Inventory & Material */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-100">
              Inventory & Specifications
            </h3>

            {/* Stock Quantity */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Stock Quantity (Units) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.stock_quantity}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, stock_quantity: e.target.value }));
                  if (errors.stock_quantity) setErrors((prev) => ({ ...prev, stock_quantity: '' }));
                }}
                className={`w-full px-3.5 py-2 text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-semibold ${
                  errors.stock_quantity
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
              />
              {errors.stock_quantity && (
                <p className="text-xs text-red-500 mt-1 font-medium">{errors.stock_quantity}</p>
              )}
            </div>

            {/* Material */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Material Composition <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.material}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, material: e.target.value }));
                  if (errors.material) setErrors((prev) => ({ ...prev, material: '' }));
                }}
                placeholder="e.g. Grade-A Bone China / Stoneware Ceramic"
                className={`w-full px-3.5 py-2 text-xs sm:text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 ${
                  errors.material
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {errors.material && <p className="text-xs text-red-500 mt-1 font-medium">{errors.material}</p>}
            </div>

            {/* Brand & Origin */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Brand / Collection <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.brand}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, brand: e.target.value }));
                    if (errors.brand) setErrors((prev) => ({ ...prev, brand: '' }));
                  }}
                  placeholder="e.g. SF Crockery / Royal Albert"
                  className={`w-full px-3 py-2 text-xs border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 ${
                    errors.brand
                      ? 'border-red-400 focus:ring-red-400'
                      : 'border-slate-200 focus:ring-blue-500'
                  }`}
                />
                {errors.brand && <p className="text-xs text-red-500 mt-1 font-medium">{errors.brand}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Origin Country <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.origin}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, origin: e.target.value }));
                    if (errors.origin) setErrors((prev) => ({ ...prev, origin: '' }));
                  }}
                  placeholder="e.g. Imported / Germany / Japan"
                  className={`w-full px-3 py-2 text-xs border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 ${
                    errors.origin
                      ? 'border-red-400 focus:ring-red-400'
                      : 'border-slate-200 focus:ring-blue-500'
                  }`}
                />
                {errors.origin && <p className="text-xs text-red-500 mt-1 font-medium">{errors.origin}</p>}
              </div>
            </div>

            {/* Dishwasher & Microwave Safe */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Dishwasher Safe <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.dishwasher_safe}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, dishwasher_safe: e.target.value }));
                    if (errors.dishwasher_safe) setErrors((prev) => ({ ...prev, dishwasher_safe: '' }));
                  }}
                  className={`w-full px-3 py-2 text-xs border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                    errors.dishwasher_safe
                      ? 'border-red-400 focus:ring-red-400'
                      : 'border-slate-200 focus:ring-blue-500'
                  }`}
                >
                  <option value="">-- Select Option --</option>
                  <option value="yes">Yes (Dishwasher Safe)</option>
                  <option value="no">No (Hand Wash Only)</option>
                </select>
                {errors.dishwasher_safe && (
                  <p className="text-xs text-red-500 mt-1 font-medium">{errors.dishwasher_safe}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Microwave Safe <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.microwave_safe}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, microwave_safe: e.target.value }));
                    if (errors.microwave_safe) setErrors((prev) => ({ ...prev, microwave_safe: '' }));
                  }}
                  className={`w-full px-3 py-2 text-xs border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                    errors.microwave_safe
                      ? 'border-red-400 focus:ring-red-400'
                      : 'border-slate-200 focus:ring-blue-500'
                  }`}
                >
                  <option value="">-- Select Option --</option>
                  <option value="yes">Yes (Microwave Safe)</option>
                  <option value="no">No (Not Microwave Safe)</option>
                </select>
                {errors.microwave_safe && (
                  <p className="text-xs text-red-500 mt-1 font-medium">{errors.microwave_safe}</p>
                )}
              </div>
            </div>

            {/* Care Instructions */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Care Instructions <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                value={formData.care_instructions}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, care_instructions: e.target.value }));
                  if (errors.care_instructions) setErrors((prev) => ({ ...prev, care_instructions: '' }));
                }}
                placeholder="e.g. Hand wash recommended; dishwasher safe on gentle cycle."
                className={`w-full px-3.5 py-2 text-xs sm:text-sm border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 ${
                  errors.care_instructions
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {errors.care_instructions && <p className="text-xs text-red-500 mt-1 font-medium">{errors.care_instructions}</p>}
            </div>
          </div>

        </div>

        {/* Sticky Full-Width Footer Actions */}
        <div className="lg:col-span-3 sticky bottom-0 z-20 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/90 shadow-lg flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            disabled={loading}
            className="px-5 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-blue-600/30 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving Product...</span>
                </>
              ) : (
                <>
                  <FiSave className="w-4 h-4" />
                  <span>{isEditing ? 'Update Product' : 'Publish Product'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ProductFormPage;

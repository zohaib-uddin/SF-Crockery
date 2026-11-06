import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiArrowLeft,
  FiSave,
  FiUploadCloud,
  FiGrid,
  FiCheckCircle,
  FiLayers,
  FiTrash2,
} from 'react-icons/fi';
import api from '../../utils/api.js';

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

export const CategoryFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    display_order: 1,
    icon: '',
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetchingDetails, setFetchingDetails] = useState(isEditing);
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  // Load existing category details on Edit mode
  useEffect(() => {
    if (!isEditing) return;

    const loadCategory = async () => {
      setFetchingDetails(true);
      try {
        const response = await api.get('/categories');
        if (response.data?.success && Array.isArray(response.data.data)) {
          const found = response.data.data.find((c) => String(c.id) === String(id));
          if (found) {
            setFormData({
              name: found.name || '',
              slug: found.slug || '',
              description: found.description || '',
              display_order: found.display_order ?? 1,
              icon: found.icon || found.image_url || '',
            });
            setPreviewUrl(found.icon || found.image_url || '');
            setIsSlugManuallyEdited(true);
          } else {
            toast.error('Category not found.');
            navigate('/admin/categories');
          }
        }
      } catch (err) {
        toast.error('Failed to retrieve category details.');
      } finally {
        setFetchingDetails(false);
      }
    };

    loadCategory();
  }, [id, isEditing, navigate]);

  // Handle Name Change with Auto-slug
  const handleNameChange = (e) => {
    const newName = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name: newName,
      slug: isSlugManuallyEdited ? prev.slug : slugify(newName),
    }));

    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: '' }));
    }
  };

  // Handle File Upload Preview
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type)) {
        toast.error('Please upload a valid image file (JPG, PNG, WebP, or SVG).');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size exceeds 5MB limit.');
        return;
      }

      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  // Form Validation
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Category name is required.';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Category name must contain at least 2 characters.';
    }

    if (!formData.slug.trim()) {
      newErrors.slug = 'Category slug is required.';
    }

    if (formData.display_order === '' || isNaN(Number(formData.display_order))) {
      newErrors.display_order = 'Please enter a valid display order number.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the errors in the form.');
      return;
    }

    setLoading(true);
    try {
      // Build payload or multipart form data
      let response;
      if (selectedFile) {
        const payload = new FormData();
        payload.append('name', formData.name.trim());
        payload.append('slug', formData.slug.trim());
        payload.append('description', formData.description.trim());
        payload.append('display_order', String(formData.display_order));
        payload.append('icon', selectedFile);

        if (isEditing) {
          response = await api.put(`/categories/${id}`, payload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        } else {
          response = await api.post('/categories', payload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
      } else {
        const payload = {
          name: formData.name.trim(),
          slug: formData.slug.trim(),
          description: formData.description.trim(),
          display_order: Number(formData.display_order),
          icon: formData.icon.trim() || undefined,
        };

        if (isEditing) {
          response = await api.put(`/categories/${id}`, payload);
        } else {
          response = await api.post('/categories', payload);
        }
      }

      if (response.data?.success) {
        toast.success(
          isEditing
            ? `Category "${formData.name}" updated successfully.`
            : `Category "${formData.name}" created successfully.`
        );
        navigate('/admin/categories');
      } else {
        toast.error(response.data?.message || 'Failed to save category.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'An error occurred while saving the category.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (fetchingDetails) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center p-8">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-sm font-medium">Loading category details...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl pb-16">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium">
        <Link to="/admin/dashboard" className="hover:text-blue-600 transition-colors">
          Dashboard
        </Link>
        <span>/</span>
        <Link to="/admin/categories" className="hover:text-blue-600 transition-colors">
          Categories
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">
          {isEditing ? 'Edit Category' : 'Add New Category'}
        </span>
      </nav>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/categories')}
            className="p-2 text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
            title="Back to Categories"
          >
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {isEditing ? `Edit Category: ${formData.name}` : 'Create New Category'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {isEditing
                ? 'Update classification name, slug, ordering, and icon preview.'
                : 'Define a new product category for catalog organization.'}
            </p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
            <FiLayers className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
              Category Information
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Category Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Category Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={handleNameChange}
                placeholder="e.g. Fine Bone China Dinner Sets"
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
                  Slug (URL Path) <span className="text-red-500">*</span>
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
                placeholder="e.g. fine-bone-china-dinner-sets"
                className={`w-full px-3.5 py-2.5 text-sm font-mono border rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.slug
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
              />
              {errors.slug && <p className="text-xs text-red-500 mt-1 font-medium">{errors.slug}</p>}
            </div>

            {/* Display Order */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Display Order Priority
              </label>
              <input
                type="number"
                min="0"
                value={formData.display_order}
                onChange={(e) => setFormData((prev) => ({ ...prev, display_order: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <p className="text-[11px] text-slate-400 mt-1">Lower numbers appear first on storefront.</p>
            </div>

            {/* Image Icon URL Fallback */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Direct Image / Icon URL (Optional)
              </label>
              <input
                type="url"
                value={formData.icon}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, icon: e.target.value }));
                  if (!selectedFile) setPreviewUrl(e.target.value);
                }}
                placeholder="https://images.unsplash.com/photo-..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Brief summary explaining products in this category..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          {/* File Upload / Cloudinary Sync */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Category Icon / Badge Graphic
            </label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {/* Preview Container */}
              <div className="w-20 h-20 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden shrink-0 relative group">
                {previewUrl ? (
                  <>
                    <img
                      src={previewUrl}
                      alt="Category Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl('');
                        setFormData((prev) => ({ ...prev, icon: '' }));
                      }}
                      className="absolute inset-0 bg-red-600/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Remove image"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <FiGrid className="w-6 h-6 text-slate-400" />
                )}
              </div>

              {/* Upload Input */}
              <div className="space-y-1">
                <label className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors shadow-xs">
                  <FiUploadCloud className="w-4 h-4 text-blue-600" />
                  <span>Choose Image File (JPG, PNG, WebP)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-slate-400">
                  Recommended size: 500x500px square icon. Max file size: 5MB.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Action Footer */}
        <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/90 shadow-lg flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/admin/categories')}
            disabled={loading}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-blue-600/30 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving Category...</span>
              </>
            ) : (
              <>
                <FiSave className="w-4 h-4" />
                <span>{isEditing ? 'Update Category' : 'Save Category'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CategoryFormPage;

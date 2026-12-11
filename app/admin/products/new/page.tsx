'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { ChevronLeft } from 'lucide-react'
import { ProductStockVariantEditor } from '@/components/admin/product-stock-variant-editor'
import type { EditableProductStockVariant } from '@/lib/product-variants'

const PRODUCT_IMAGE_BUCKET = 'prime-nex'
const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

async function prepareProductImage(file: File, index: number): Promise<File> {
  const extension = file.name.split('.').pop()?.toLowerCase() || ''
  const isHeic = ['image/heic', 'image/heif'].includes(file.type.toLowerCase()) || ['heic', 'heif'].includes(extension)
  const inferredType = file.type || ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[extension] ?? '')

  if (!isHeic && !SUPPORTED_IMAGE_TYPES.has(inferredType)) {
    throw new Error(`${file.name || 'This file'} is not a supported image. Choose a JPEG, PNG, or WebP photo.`)
  }

  if (!isHeic && file.size <= MAX_PRODUCT_IMAGE_BYTES && file.type) return file

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const preview = new Image()
      preview.onload = () => resolve(preview)
      preview.onerror = () => reject(new Error('This photo could not be read. On iPhone, choose Most Compatible in Camera settings or export the photo as JPEG.'))
      preview.src = objectUrl
    })

    for (const maxDimension of [2400, 2000, 1600]) {
      const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not prepare this photo for upload. Please try a JPEG image.')
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      for (const quality of [0.88, 0.78, 0.68]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
        if (blob && blob.size <= MAX_PRODUCT_IMAGE_BYTES) {
          return new File([blob], `product-image-${index + 1}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          })
        }
      }
    }

    throw new Error('This photo is still too large after compression. Choose a smaller image.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export default function NewProductPage() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  const [categories, setCategories] = useState<any[]>([])
  const [loading2, setLoading2] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [progressStep, setProgressStep] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    long_description: '',
    price: '',
    sale_price: '',
    stock: '',
    category_id: '',
    image_url: '',
    sku: '',
    is_featured: false,
    is_active: true,
  })
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [stockVariants, setStockVariants] = useState<EditableProductStockVariant[]>([])

  useEffect(() => {
    if (!loading && (!user || !profile?.is_admin)) {
      router.push('/auth/login')
      return
    }

    if (user && profile?.is_admin) {
      fetchCategories()
    }
  }, [user, profile, loading, router])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true })

      if (error) {
        console.error('Error fetching categories:', error)
      } else {
        setCategories(data || [])
      }
    } catch (err) {
      console.error('Exception fetching categories:', err)
    } finally {
      setLoading2(false)
    }
  }

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    
    if (type === 'checkbox') {
      setFormData(prev => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked
      }))
    } else if (type === 'file') {
      const files = Array.from((e.target as HTMLInputElement).files || [])
      setImageFiles(files)
      Promise.all(files.map((file) => new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(String(reader.result || ''))
        reader.readAsDataURL(file)
      }))).then(setImagePreviews)
    } else if (name === 'name') {
      setFormData(prev => ({
        ...prev,
        name: value,
        slug: generateSlug(value)
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    setProgressStep('Uploading image...')

    try {
      if (!formData.name || !formData.price || !formData.category_id) {
        setError('Please fill in all required fields: Name, Price, and Category')
        setSubmitting(false)
        setProgressStep('')
        return
      }

      if (imageFiles.length === 0) {
        setError('Please select a product image')
        setSubmitting(false)
        setProgressStep('')
        return
      }

      if (imageFiles.length > 10) {
        setError('You can upload up to 10 product images.')
        setSubmitting(false)
        setProgressStep('')
        return
      }

      const cleanedStockVariants = stockVariants
        .map((variant) => ({ color: variant.color.trim(), size: variant.size.trim(), quantity: Number.parseInt(variant.quantity, 10) }))
        .filter((variant) => variant.color || variant.size || variant.quantity > 0)
      if (cleanedStockVariants.some((variant) => !variant.color || !variant.size || !Number.isInteger(variant.quantity) || variant.quantity < 0)) {
        setError('Complete every colour, size, and non-negative quantity row, or remove the row.')
        setSubmitting(false)
        setProgressStep('')
        return
      }
      const duplicateCombination = new Set<string>()
      if (cleanedStockVariants.some((variant) => {
        const key = `${variant.color.toLowerCase()}::${variant.size.toLowerCase()}`
        if (duplicateCombination.has(key)) return true
        duplicateCombination.add(key)
        return false
      })) {
        setError('Each colour and size combination must be unique.')
        setSubmitting(false)
        setProgressStep('')
        return
      }

      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) throw new Error('Your session expired. Please sign in again.')

      setProgressStep('Preparing product images...')
      const preparedImages = await Promise.all(imageFiles.map(prepareProductImage))
      const imageUrls: string[] = []

      for (const [index, file] of preparedImages.entries()) {
        setProgressStep(`Uploading image ${index + 1} of ${preparedImages.length}...`)
        const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
        const filePath = `products/${Date.now()}-${index}-${Math.random().toString(36).slice(2, 10)}.${extension}`
        const { error: uploadError } = await supabase.storage
          .from(PRODUCT_IMAGE_BUCKET)
          .upload(filePath, file, { contentType: file.type, cacheControl: '3600', upsert: false })

        if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`)
        imageUrls.push(supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(filePath).data.publicUrl)
      }

      setProgressStep('Saving product details...')
      const { error: productError } = await supabase.from('products').insert({
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        long_description: formData.long_description || null,
        price: Number(formData.price),
        sale_price: formData.sale_price ? Number(formData.sale_price) : null,
        stock: cleanedStockVariants.length ? cleanedStockVariants.reduce((sum, variant) => sum + variant.quantity, 0) : Number.parseInt(formData.stock, 10) || 0,
        category_id: formData.category_id,
        image_url: imageUrls[0],
        gallery_urls: imageUrls,
        specifications: cleanedStockVariants.length ? { stockVariants: cleanedStockVariants } : null,
        sku: formData.sku || null,
        is_featured: formData.is_featured,
        is_active: formData.is_active,
        display_order: 0,
      })

      if (productError) throw new Error(`Failed to save product: ${productError.message}`)

      console.log('✅ Product created successfully!')
      setProgressStep('')
      setSubmitting(false)
      router.push('/admin/products')
    } catch (err: any) {
      console.error('❌ Exception:', err)
      let errorMessage = err.message || 'Unknown error'
      if (errorMessage.includes('timeout')) {
        errorMessage = 'Upload timed out. Your internet connection may be slow. Please try again.'
      } else if (errorMessage.includes('401') || errorMessage.includes('unauthorized')) {
        errorMessage = 'Authentication error. Please log out and log back in.'
      } else if (errorMessage.includes('400') || errorMessage.includes('Bad Request')) {
        errorMessage = 'File upload error. Try using a different image file.'
      }
      setError(`Error: ${errorMessage}`)
      setProgressStep('')
      setSubmitting(false)
    }
  }

  if (loading || loading2) {
    return null
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row items-start md:items-center gap-4 mb-6 md:mb-8">
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => router.back()}
          className="gap-2 text-[#0a192f] border-[#702538] hover:bg-[#702538]/10"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <h1 className="text-2xl md:text-3xl font-bold text-[#0a192f]">Add New Product</h1>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
                {error}
              </div>
            )}

            {/* Name */}
            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Product Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g., Everyday shoulder bag"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            {/* Slug */}
            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Slug (Auto-generated)</label>
              <input
                type="text"
                name="slug"
                value={formData.slug}
                disabled
                className="w-full px-4 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Category *</label>
              <select
                name="category_id"
                value={formData.category_id}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              >
                <option value="">Select a category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Short Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Brief product description"
                rows={2}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Long Description */}
            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Long Description</label>
              <textarea
                name="long_description"
                value={formData.long_description}
                onChange={handleInputChange}
                placeholder="Detailed product description"
                rows={4}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">Price *</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  placeholder="99.99"
                  step="0.01"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">Sale Price</label>
                <input
                  type="number"
                  name="sale_price"
                  value={formData.sale_price}
                  onChange={handleInputChange}
                  placeholder="Leave empty if no sale"
                  step="0.01"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {/* Stock & SKU */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">Stock Quantity</label>
                <p className="mb-2 text-xs text-slate-500">Used as total stock unless colour/size stock rows are added below.</p>
                <input
                  type="number"
                  name="stock"
                  value={formData.stock}
                  onChange={handleInputChange}
                  placeholder="0"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">SKU</label>
                <input
                  type="text"
                  name="sku"
                  value={formData.sku}
                  onChange={handleInputChange}
                  placeholder="e.g., PROD-001"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <ProductStockVariantEditor variants={stockVariants} onChange={setStockVariants} />

            {/* Image Upload */}
            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Product Images *</label>
              <div className="flex flex-col gap-3">
                <input
                  type="file"
                  name="product_image"
                  accept="image/*"
                  multiple
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
                <p className="text-xs text-slate-500">Upload up to 10 product images (5MB each). iPhone HEIC photos are converted to JPEG automatically.</p>
                {imagePreviews.length > 0 && (
                  <div className="mt-2 space-y-2">
                    <p className="text-sm text-slate-600">First image is the main product image.</p>
                    <div className="flex flex-wrap gap-3">
                      {imagePreviews.map((preview, index) => <img key={index} src={preview} alt={`Product image preview ${index + 1}`} className="h-24 w-24 rounded-lg border border-slate-200 object-cover" />)}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Checkboxes */}
            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="is_featured"
                  checked={formData.is_featured}
                  onChange={handleInputChange}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm font-medium text-[#0a192f]">Featured Product</span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm font-medium text-[#0a192f]">Active</span>
              </label>
            </div>

            {/* Submit */}
            <div className="flex gap-4 pt-6">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-[#702538] text-white hover:bg-[#541b2a] font-bold"
              >
                {submitting ? (progressStep ? `${progressStep}` : 'Creating...') : 'Create Product'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

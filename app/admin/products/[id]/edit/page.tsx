'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { ChevronLeft } from 'lucide-react'
import { ProductStockVariantEditor } from '@/components/admin/product-stock-variant-editor'
import type { EditableProductStockVariant } from '@/lib/product-variants'
import { parseProductStockVariants } from '@/lib/product-variants'

export default function EditProductPage() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  const params = useParams()
  const productId = params.id as string

  const [categories, setCategories] = useState<any[]>([])
  const [loading2, setLoading2] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [galleryUrlsText, setGalleryUrlsText] = useState('')
  const [stockVariants, setStockVariants] = useState<EditableProductStockVariant[]>([])
  const [existingSpecifications, setExistingSpecifications] = useState<Record<string, unknown>>({})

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

  useEffect(() => {
    if (!loading && (!user || !profile?.is_admin)) {
      router.push('/auth/login')
      return
    }

    if (user && profile?.is_admin) {
      fetchData()
    }
  }, [user, profile, loading, router])

  const fetchData = async () => {
    try {
      // Fetch categories
      const { data: categoriesData } = await supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true })

      if (categoriesData) {
        setCategories(categoriesData)
      }

      // Fetch product
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single()

      if (productError) {
        setError('Product not found')
        return
      }

      if (productData) {
        const specifications = productData.specifications && typeof productData.specifications === 'object'
          ? productData.specifications as Record<string, unknown>
          : {}
        setExistingSpecifications(specifications)
        setStockVariants(parseProductStockVariants(specifications).map((variant) => ({
          color: variant.color,
          size: variant.size,
          quantity: String(variant.quantity),
        })))
        setGalleryUrlsText((productData.gallery_urls || []).filter((url: string) => url && url !== productData.image_url).join('\n'))
        setFormData({
          name: productData.name,
          slug: productData.slug,
          description: productData.description || '',
          long_description: productData.long_description || '',
          price: productData.price.toString(),
          sale_price: productData.sale_price?.toString() || '',
          stock: productData.stock?.toString() || '',
          category_id: productData.category_id || '',
          image_url: productData.image_url || '',
          sku: productData.sku || '',
          is_featured: productData.is_featured || false,
          is_active: productData.is_active || true,
        })
      }
    } catch (err) {
      console.error('Exception fetching data:', err)
      setError('Error loading product')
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

    try {
      if (!formData.name || !formData.price || !formData.category_id) {
        setError('Please fill in all required fields: Name, Price, and Category')
        setSubmitting(false)
        return
      }

      const cleanedStockVariants = stockVariants
        .map((variant) => ({ color: variant.color.trim(), size: variant.size.trim(), quantity: Number.parseInt(variant.quantity, 10) }))
        .filter((variant) => variant.color || variant.size || variant.quantity > 0)
      if (cleanedStockVariants.some((variant) => !variant.color || !variant.size || !Number.isInteger(variant.quantity) || variant.quantity < 0)) {
        setError('Complete every colour, size, and non-negative quantity row, or remove the row.')
        setSubmitting(false)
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
        return
      }

      const galleryUrls = Array.from(new Set([formData.image_url.trim(), ...galleryUrlsText.split(/\r?\n/).map((url) => url.trim())].filter(Boolean)))
      const specifications = { ...existingSpecifications }
      if (cleanedStockVariants.length) specifications.stockVariants = cleanedStockVariants
      else delete specifications.stockVariants

      const { error: updateError } = await supabase
        .from('products')
        .update({
          name: formData.name,
          slug: formData.slug,
          description: formData.description,
          long_description: formData.long_description,
          price: parseFloat(formData.price),
          sale_price: formData.sale_price ? parseFloat(formData.sale_price) : null,
          stock: cleanedStockVariants.length ? cleanedStockVariants.reduce((sum, variant) => sum + variant.quantity, 0) : parseInt(formData.stock) || 0,
          category_id: formData.category_id,
          image_url: galleryUrls[0] || null,
          gallery_urls: galleryUrls,
          specifications: Object.keys(specifications).length ? specifications : null,
          sku: formData.sku,
          is_featured: formData.is_featured,
          is_active: formData.is_active,
        })
        .eq('id', productId)

      if (updateError) {
        console.error('Update error:', updateError)
        setError(`Error updating product: ${updateError.message}`)
      } else {
        console.log('✅ Product updated successfully')
        router.push('/admin/products')
      }
    } catch (err: any) {
      console.error('Exception:', err)
      setError(`Error: ${err.message}`)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || loading2) {
    return <div className="flex items-center justify-center p-8">Loading...</div>
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-8">
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => router.back()}
          className="gap-2 text-[#0a192f] border-[#702538] hover:bg-[#702538]/10"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <h1 className="text-3xl font-bold text-[#0a192f]">Edit Product</h1>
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
            <div className="grid grid-cols-2 gap-4">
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">Stock Quantity</label>
                <p className="mb-2 text-xs text-slate-500">Colour/size stock rows below calculate the total stock automatically.</p>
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

            {/* Image URL */}
            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Image URL</label>
              <input
                type="url"
                name="image_url"
                value={formData.image_url}
                onChange={handleInputChange}
                placeholder="https://example.com/image.jpg"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-2 text-[#0a192f]">Additional Image URLs</label>
              <textarea value={galleryUrlsText} onChange={(event) => setGalleryUrlsText(event.target.value)} placeholder="Add one image URL per line" rows={3} className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary" />
              <p className="mt-1 text-xs text-slate-500">The main image URL above is shown first. Add any extra image URLs here.</p>
            </div>

            <ProductStockVariantEditor variants={stockVariants} onChange={setStockVariants} />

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
                {submitting ? 'Saving...' : 'Save Changes'}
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

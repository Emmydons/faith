'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import Link from 'next/link'
import { Edit, Trash2, Plus, Eye } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'

export default function AdminProducts() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  const [products, setProducts] = useState<any[]>([])
  const [pageLoading, setPageLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [totalProducts, setTotalProducts] = useState(0)
  const itemsPerPage = 50

  useEffect(() => {
    if (!loading && (!user || !profile?.is_admin)) {
      router.push('/auth/login')
      return
    }

    if (user && profile?.is_admin) {
      fetchProducts()
    }
  }, [user, profile, loading, router, page])

  const fetchProducts = async () => {
    setPageLoading(true)
    try {
      const from = page * itemsPerPage
      const to = from + itemsPerPage - 1
      const { data, error, count } = await supabase
        .from('products')
        .select('id, name, slug, price, sale_price, stock, is_featured, is_active', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) {
        console.error('Error fetching products:', error)
      } else {
        setProducts(data || [])
        setTotalProducts(count || 0)
      }
    } catch (err) {
      console.error('Exception fetching products:', err)
    } finally {
      setPageLoading(false)
    }
  }

  const handleDelete = async (productId: string) => {
    setDeletingId(productId)
    try {
      const { data, error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId)
        .select('id')
        .maybeSingle()

      if (error) {
        console.error('Delete error:', error)
        toast.error(`Could not delete product: ${error.message}`)
      } else {
        console.log('✅ Product deleted successfully')
        if (!data) {
          toast.error('Product was not deleted. Check admin access and try again.')
          return
        }
        setProducts((current) => current.filter((product) => product.id !== productId))
        setTotalProducts((current) => Math.max(0, current - 1))
        setConfirmDeleteId(null)
        if (products.length === 1 && page > 0) setPage((current) => current - 1)
        toast.success('Product deleted')
      }
    } catch (err: any) {
      console.error('Exception:', err)
      toast.error(err.message || 'Could not delete product')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return null
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-[#0a192f]">Products <span className="ml-2 align-middle text-sm font-normal text-slate-500">{totalProducts} total</span></h1>
        <Link href="/admin/products/new">
          <Button className="bg-[#702538] text-white hover:bg-[#541b2a] font-bold gap-2 w-full md:w-auto">
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-6">
          {!products || products.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No products found. <Link href="/admin/products/new" className="text-primary hover:underline">Create one now</Link></p>
          ) : (
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Product</th>
                    <th className="text-left py-3 px-4 font-medium">Price</th>
                    <th className="text-left py-3 px-4 font-medium">Stock</th>
                    <th className="text-left py-3 px-4 font-medium">Featured</th>
                    <th className="text-left py-3 px-4 font-medium">Active</th>
                    <th className="text-left py-3 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product: any) => (
                    <tr key={product.id} className="border-b hover:bg-slate-50">
                      <td className="py-4 px-4 font-medium">{product.name}</td>
                      <td className="py-4 px-4">₦{product.price.toFixed(2)}</td>
                      <td className="py-4 px-4">{product.stock}</td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${product.is_featured ? 'bg-[#702538]/20 text-[#0a192f]' : 'bg-slate-100 text-slate-500'}`}>
                          {product.is_featured ? '✓ Yes' : 'No'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${product.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {product.is_active ? '✓ Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex gap-2">
                          <Link href={`/product/${product.slug}`} target="_blank" rel="noreferrer">
                            <Button variant="outline" size="sm" className="gap-2">
                              <Eye className="h-4 w-4" />
                              View
                            </Button>
                          </Link>
                          <Link href={`/admin/products/${product.id}/edit`}>
                            <Button variant="outline" size="sm" className="gap-2">
                              <Edit className="h-4 w-4" />
                              Edit
                            </Button>
                          </Link>
                          {confirmDeleteId === product.id ? (
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                              <span className="text-xs text-slate-600">Delete this product?</span>
                              <Button variant="destructive" size="sm" onClick={() => handleDelete(product.id)} disabled={deletingId === product.id} className="min-h-10">{deletingId === product.id ? 'Deleting…' : 'Confirm'}</Button>
                              <Button variant="outline" size="sm" onClick={() => setConfirmDeleteId(null)} disabled={deletingId === product.id} className="min-h-10">Cancel</Button>
                            </div>
                          ) : (
                            <Button variant="destructive" size="sm" onClick={() => setConfirmDeleteId(product.id)} disabled={deletingId === product.id} className="min-h-10 gap-2">
                              <Trash2 className="h-4 w-4" />Delete
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {products.length > 0 && (
            <div className="space-y-3 md:hidden">
              {products.map((product: any) => (
                <article key={`mobile-${product.id}`} className="rounded-lg border border-slate-200 p-4">
                  <h2 className="font-semibold text-[#0a192f]">{product.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">₦{Number(product.price).toLocaleString('en-NG')} · Stock: {product.stock}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href={`/admin/products/${product.id}/edit`}><Button variant="outline" className="min-h-11"><Edit className="mr-2 h-4 w-4" />Edit</Button></Link>
                    {confirmDeleteId === product.id ? (
                      <>
                        <Button variant="destructive" className="min-h-11" onClick={() => handleDelete(product.id)} disabled={deletingId === product.id}>{deletingId === product.id ? 'Deleting…' : 'Confirm delete'}</Button>
                        <Button variant="outline" className="min-h-11" onClick={() => setConfirmDeleteId(null)} disabled={deletingId === product.id}>Cancel</Button>
                      </>
                    ) : (
                      <Button variant="destructive" className="min-h-11" onClick={() => setConfirmDeleteId(product.id)}><Trash2 className="mr-2 h-4 w-4" />Delete</Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {totalProducts > itemsPerPage && (
        <nav aria-label="Admin product pages" className="mt-5 flex flex-wrap items-center justify-center gap-4">
          <Button variant="outline" onClick={() => setPage((current) => Math.max(0, current - 1))} disabled={page === 0}>Previous</Button>
          <span className="text-sm text-slate-600">Showing {page * itemsPerPage + 1}–{Math.min((page + 1) * itemsPerPage, totalProducts)} of {totalProducts}</span>
          <Button variant="outline" onClick={() => setPage((current) => current + 1)} disabled={(page + 1) * itemsPerPage >= totalProducts}>Next</Button>
        </nav>
      )}
    </div>
  )
}

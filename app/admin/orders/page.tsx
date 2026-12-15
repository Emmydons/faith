'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { Check, X, Trash2, Loader, CheckCheck } from 'lucide-react'
import { ProductImageLightbox } from '@/components/product-image-lightbox'

export default function AdminOrders() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  const [orders, setOrders] = useState<any[]>([])
  const [pageLoading, setPageLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const itemsPerPage = 20

  const getActionHeaders = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) {
      throw new Error('Your session expired. Please sign in again.')
    }

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    }
  }

  useEffect(() => {
    if (!loading && (!user || !profile?.is_admin)) {
      router.push('/auth/login')
      return
    }

    if (user && profile?.is_admin) {
      fetchOrders()
    }
  }, [user, profile, loading, router])

  const fetchOrders = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Your session expired. Please sign in again.');

      const response = await fetch(`/api/admin/orders/list?page=${page}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch orders');
      }

      setOrders(data.data || []);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setPageLoading(false);
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'processing':
        return 'bg-[#fff8dc] text-[#80651b]'
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const handleAcceptOrder = async (orderId: string) => {
    setActionLoading(orderId)
    try {
      const response = await fetch('/api/admin/orders/accept', {
        method: 'POST',
        headers: await getActionHeaders(),
        body: JSON.stringify({ orderId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to accept order');
      }

      console.log('✅ Order accepted successfully')
      // Refresh orders
      fetchOrders()
    } catch (err: any) {
      console.error('Error accepting order:', err)
      alert('Failed to accept order: ' + (err.message || 'Unknown error'))
    } finally {
      setActionLoading(null)
    }
  }

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm('Are you sure you want to cancel this order?')) return
    
    setActionLoading(orderId)
    try {
      const response = await fetch('/api/admin/orders/cancel', {
        method: 'POST',
        headers: await getActionHeaders(),
        body: JSON.stringify({ orderId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to cancel order');
      }

      console.log('✅ Order cancelled successfully')
      // Refresh orders
      fetchOrders()
    } catch (err: any) {
      console.error('Error cancelling order:', err)
      alert('Failed to cancel order: ' + (err.message || 'Unknown error'))
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('Are you sure you want to delete this order? This cannot be undone.')) return
    
    setActionLoading(orderId)
    try {
      // Use API route with service role key
      const response = await fetch('/api/admin/orders/delete', {
        method: 'POST',
        headers: await getActionHeaders(),
        body: JSON.stringify({ orderId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete order');
      }

      console.log('✅ Order deleted successfully')
      // Refresh orders
      fetchOrders()
    } catch (err: any) {
      console.error('Error deleting order:', err)
      alert('Failed to delete order: ' + (err.message || 'Unknown error'))
    } finally {
      setActionLoading(null)
    }
  }

  const handleCompleteOrder = async (orderId: string) => {
    setActionLoading(orderId)
    try {
      const response = await fetch('/api/admin/orders/complete', {
        method: 'POST',
        headers: await getActionHeaders(),
        body: JSON.stringify({ orderId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to complete order');
      }

      console.log('✅ Order completed successfully')
      fetchOrders()
    } catch (err: any) {
      console.error('Error completing order:', err)
      alert('Failed to complete order: ' + (err.message || 'Unknown error'))
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return null
  }

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-2xl md:text-3xl font-bold text-[#0a192f] mb-6 md:mb-8">Orders</h1>

      <Card>
        <CardContent className="pt-6">
          {!orders || orders.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No orders found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Order</th>
                    <th className="text-left py-3 px-4 font-medium">Customer</th>
                    <th className="text-left py-3 px-4 font-medium">Phone</th>
                    <th className="text-left py-3 px-4 font-medium">Location</th>
                    <th className="text-left py-3 px-4 font-medium">Products</th>
                    <th className="text-left py-3 px-4 font-medium">Amount</th>
                    <th className="text-left py-3 px-4 font-medium">Status</th>
                    <th className="text-left py-3 px-4 font-medium">Date</th>
                    <th className="text-left py-3 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order: any) => (
                    <tr key={order.id} className="border-b hover:bg-muted/50">
                      <td className="py-4 px-4 font-medium">
                        <div>#{order.id.substring(0, 8).toUpperCase()}</div>
                        <div className="mt-1 text-xs font-normal text-slate-500">{order.order_number || 'Order'}</div>
                      </td>
                      <td className="py-4 px-4">{order.users_profile?.full_name || 'N/A'}</td>
                      <td className="py-4 px-4">{order.users_profile?.phone || 'N/A'}</td>
                      <td className="py-4 px-4 text-xs">
                        <div className="space-y-1">
                          <div className="text-slate-700 font-medium">{order.shipping_address}</div>
                          <div className="text-slate-600">{order.shipping_city}, {order.shipping_state}</div>
                        </div>
                      </td>
                      <td className="py-4 px-4 max-w-xs">
                        <div className="space-y-2">
                          {order.order_items?.map((item: any, idx: number) => (
                            <div key={idx} className="flex items-center gap-2 text-slate-600">
                              <ProductImageLightbox
                                src={item.image_url}
                                alt={item.product_name}
                                className="h-12 w-12 shrink-0 rounded"
                              />
                              <span>{item.product_name} (x{item.quantity})</span>
                            </div>
                          )) || 'N/A'}
                        </div>
                      </td>
                      <td className="py-4 px-4">₦{(order.total_amount || 0).toFixed(2)}</td>
                      <td className="py-4 px-4">
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex gap-2 flex-wrap">
                          {order.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handleAcceptOrder(order.id)}
                              disabled={actionLoading === order.id}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {actionLoading === order.id ? (
                                <Loader className="w-4 h-4 animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                              <span className="ml-1">Accept</span>
                            </Button>
                          )}
                          {order.status === 'processing' && (
                            <Button
                              size="sm"
                              onClick={() => handleCompleteOrder(order.id)}
                              disabled={actionLoading === order.id}
                              className="bg-[#d4af37] hover:bg-[#b8941f]"
                            >
                              {actionLoading === order.id ? (
                                <Loader className="w-4 h-4 animate-spin" />
                              ) : (
                                <CheckCheck className="w-4 h-4" />
                              )}
                              <span className="ml-1">Complete</span>
                            </Button>
                          )}
                          {order.status !== 'cancelled' && order.status !== 'completed' && (
                            <Button
                              size="sm"
                              onClick={() => handleCancelOrder(order.id)}
                              disabled={actionLoading === order.id}
                              className="bg-yellow-600 hover:bg-yellow-700"
                            >
                              {actionLoading === order.id ? (
                                <Loader className="w-4 h-4 animate-spin" />
                              ) : (
                                <X className="w-4 h-4" />
                              )}
                              <span className="ml-1">Cancel</span>
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => handleDeleteOrder(order.id)}
                            disabled={actionLoading === order.id}
                            variant="destructive"
                          >
                            {actionLoading === order.id ? (
                              <Loader className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                            <span className="ml-1">Delete</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

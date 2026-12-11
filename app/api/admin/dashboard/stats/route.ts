import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) {
      return NextResponse.json(
        { success: false, message: 'Missing Supabase public configuration' },
        { status: 503 }
      );
    }
    if (!token) return NextResponse.json({ success: false, message: 'Sign in is required' }, { status: 401 });

    // Verify the session and run dashboard queries under the admin user's RLS policies.
    const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ success: false, message: 'Your session is invalid or expired' }, { status: 401 });
    const { data: profile, error: profileError } = await supabase.from('users_profile').select('is_admin').eq('id', user.id).maybeSingle();
    if (profileError || !profile?.is_admin) return NextResponse.json({ success: false, message: 'Admin access is required' }, { status: 403 });

    // Fetch all stats in parallel
    const [
      productsRes,
      ordersRes,
      customersRes,
      acceptedRes,
      completedRes,
      cancelledRes,
      recentOrdersRes,
    ] = await Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id', { count: 'exact', head: true }),
      supabase.from('users_profile').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'processing'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'cancelled'),
      supabase
        .from('orders')
        .select('id, total_amount, created_at')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(7),
    ]);

    const queryError = [productsRes, ordersRes, customersRes, acceptedRes, completedRes, cancelledRes, recentOrdersRes].find((result) => result.error);
    if (queryError?.error) throw queryError.error;

    const totalProducts = productsRes.count || 0;
    const totalOrders = ordersRes.count || 0;
    const totalCustomers = customersRes.count || 0;
    const acceptedOrders = acceptedRes.count || 0;
    const completedOrders = completedRes.count || 0;
    const cancelledOrders = cancelledRes.count || 0;

    // Prepare chart data
    const orders = (recentOrdersRes.data as any) || [];
    const recent7Orders = orders.slice(0, 7);

    const chartData = recent7Orders.map((order: any) => ({
      date: new Date(order.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      sales: parseFloat(order.total_amount),
    }));

    const totalRevenue = recent7Orders.reduce((sum: number, order: any) => {
      return sum + parseFloat(order.total_amount);
    }, 0);

    return NextResponse.json({
      success: true,
      data: {
        totalProducts,
        totalOrders,
        totalCustomers,
        acceptedOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue,
        chartData,
      },
    });
  } catch (error: any) {
    console.error('[Admin Dashboard API] ❌ Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch dashboard stats' },
      { status: 500 }
    );
  }
}

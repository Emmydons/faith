import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

// Cache for delivery prices (15 minutes)
const priceCache = new Map<string, { price: number; areas: Array<{ area_name: string; delivery_price: number }>; timestamp: number }>();
const CACHE_DURATION = 15 * 60 * 1000;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const state = searchParams.get('state');
    const area = searchParams.get('area');

    if (!state) {
      return NextResponse.json(
        { success: false, message: 'State parameter is required' },
        { status: 400 }
      );
    }

    // Check cache first
    const cached = priceCache.get(state);
    if (!area && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log(`💰 Using cached delivery price for ${state}: ₦${cached.price}`);
      return NextResponse.json({
        success: true,
        state,
        price: cached.price,
        areas: cached.areas,
        source: 'cache',
      });
    }

    if (!SUPABASE_URL) {
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Use anon key for public read access (RLS allows public to read active locations)
    const supabase = createClient(
      SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    );

    // Fetch delivery price for the state
    const { data, error } = await supabase
      .from('delivery_locations')
      .select('id, delivery_price')
      .eq('state_name', state)
      .eq('is_active', true)
      .single();

    if (error) {
      console.warn(`⚠️ Delivery location not found for state: ${state}`);
      // Return default price
      const defaultPrice = 4000;
      priceCache.set(state, { price: defaultPrice, areas: [], timestamp: Date.now() });
      return NextResponse.json({
        success: true,
        state,
        price: defaultPrice,
        areas: [],
        source: 'default',
      });
    }

    if (!data) {
      console.warn(`⚠️ No data returned for state: ${state}`);
      const defaultPrice = 4000;
      priceCache.set(state, { price: defaultPrice, areas: [], timestamp: Date.now() });
      return NextResponse.json({
        success: true,
        state,
        price: defaultPrice,
        areas: [],
        source: 'default',
      });
    }

    const { data: areasData, error: areasError } = await supabase
      .from('delivery_areas')
      .select('area_name, delivery_price')
      .eq('delivery_location_id', data.id)
      .eq('is_active', true)
      .order('area_name', { ascending: true });
    if (areasError) throw areasError;
    const areas = areasData || [];
    const selectedArea = area && areas.find((item) => item.area_name.toLocaleLowerCase() === area.toLocaleLowerCase());
    const price = selectedArea ? Number(selectedArea.delivery_price) : Number(data.delivery_price);
    console.log(`💰 Delivery price for ${state}: ₦${price}`);

    // Cache the result
    if (!area) priceCache.set(state, { price: Number(data.delivery_price), areas, timestamp: Date.now() });

    return NextResponse.json({
      success: true,
      state,
      price,
      areas,
      source: 'database',
    });
  } catch (error: any) {
    console.error('[Delivery Price] Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

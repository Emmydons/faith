import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
  ?.replace(/\/(rest\/v1|auth\/v1)\/?$/, '')
  .replace(/\/$/, '');
const SUPABASE_SERVICE_ROLE_KEY = (
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
)?.trim();

export async function POST(request: NextRequest) {
  try {
    if (
      !SUPABASE_URL ||
      !SUPABASE_SERVICE_ROLE_KEY ||
      SUPABASE_SERVICE_ROLE_KEY === 'your_service_role_key_here'
    ) {
      return NextResponse.json(
        { success: false, message: 'Supabase service role key is missing or still a placeholder. Add the real server-only service role key to the deployment environment.' },
        { status: 500 }
      );
    }

    const { categoryId } = await request.json();

    if (!categoryId) {
      return NextResponse.json(
        { success: false, message: 'Category ID is required' },
        { status: 400 }
      );
    }

    // Create Supabase client with service role (admin permissions)
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Delete the category
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', categoryId);

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error: any) {
    console.error('[Delete Category] ❌ Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete category' },
      { status: 500 }
    );
  }
}

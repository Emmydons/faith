import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'prime-nex';
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      ?.replace(/\/(rest\/v1|auth\/v1)\/?$/, '')
      .replace(/\/$/, '');
    const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !publicKey || !secretKey) {
      return NextResponse.json({ success: false, message: 'Product image storage is not configured on the server' }, { status: 503 });
    }

    const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return NextResponse.json({ success: false, message: 'Sign in is required' }, { status: 401 });

    const authClient = createClient(supabaseUrl, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ success: false, message: 'Your session is invalid or expired' }, { status: 401 });

    const userClient = createClient(supabaseUrl, publicKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: profile, error: profileError } = await userClient.from('users_profile').select('is_admin').eq('id', user.id).maybeSingle();
    if (profileError || !profile?.is_admin) return NextResponse.json({ success: false, message: 'Admin access is required' }, { status: 403 });

    // Privileged storage and database writes stay on the server.
    const adminClient = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

    const formData = await request.formData();
    const files = [...formData.getAll('files'), ...formData.getAll('file')].filter((entry): entry is File => entry instanceof File && entry.size > 0);
    let productData: Record<string, any>;
    try {
      productData = JSON.parse(String(formData.get('productData') || '{}'));
    } catch {
      return NextResponse.json({ success: false, message: 'Product details are invalid' }, { status: 400 });
    }

    if (!files.length) return NextResponse.json({ success: false, message: 'Select at least one product image' }, { status: 400 });
    if (files.length > 10) return NextResponse.json({ success: false, message: 'You can upload up to 10 images per product' }, { status: 400 });
    if (files.some((file) => file.size > MAX_FILE_BYTES)) return NextResponse.json({ success: false, message: 'Each image must be less than 5MB' }, { status: 400 });
    if (files.some((file) => !ALLOWED_IMAGE_TYPES.has(file.type))) return NextResponse.json({ success: false, message: 'Images must be JPEG, PNG, or WebP files' }, { status: 400 });

    const imageUrls: string[] = [];
    for (const [index, file] of files.entries()) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '') || `product-image-${index + 1}`;
      const fileName = `${Date.now()}-${index}-${safeName}`;
      const { error: uploadError } = await adminClient.storage.from(BUCKET).upload(fileName, await file.arrayBuffer(), {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) return NextResponse.json({ success: false, message: `Image upload failed: ${uploadError.message}` }, { status: 500 });
      imageUrls.push(adminClient.storage.from(BUCKET).getPublicUrl(fileName).data.publicUrl);
    }

    const variants = Array.isArray(productData.variants)
      ? productData.variants.filter((variant: any) => typeof variant?.name === 'string' && Array.isArray(variant.options) && variant.options.length)
      : [];
    const baseSlug = String(productData.slug || productData.name || 'product').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'product';
    const { data: matchingSlugs } = await adminClient.from('products').select('slug').like('slug', `${baseSlug}%`);
    const slugExists = matchingSlugs?.some((item) => item.slug === baseSlug);
    const productSlug = slugExists ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
    const { data: product, error: insertError } = await adminClient.from('products').insert({
      name: productData.name,
      slug: productSlug,
      description: productData.description || '',
      long_description: productData.long_description || null,
      price: Number(productData.price),
      sale_price: productData.sale_price ? Number(productData.sale_price) : null,
      stock: Number.parseInt(productData.stock, 10) || 0,
      category_id: productData.category_id,
      image_url: imageUrls[0],
      gallery_urls: imageUrls,
      specifications: productData.specifications || (variants.length ? { variants } : null),
      sku: productData.sku || null,
      is_featured: Boolean(productData.is_featured),
      is_active: productData.is_active !== false,
      display_order: 0,
    }).select().single();

    if (insertError) {
      console.error('[Product Upload] Insert failed:', insertError);
      return NextResponse.json({ success: false, message: `Failed to create product: ${insertError.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Product created successfully', product, imageUrl: imageUrls[0], imageUrls });
  } catch (error: unknown) {
    console.error('[Product Upload] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ success: false, message: `Error: ${message}` }, { status: 500 });
  }
}

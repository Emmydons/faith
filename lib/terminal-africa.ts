// Terminal Africa API Integration for Real-time Shipping Quotes
// API Docs: https://docs.terminal.africa/

// Use appropriate key based on context:
// - Public key: For client-side operations (visible to browser)
// - Secret key: For server-side operations (kept private, never exposed to client)

const TERMINAL_AFRICA_PUBLIC_KEY = process.env.NEXT_PUBLIC_TERMINAL_AFRICA_PUBLIC_KEY;
const TERMINAL_AFRICA_SECRET_KEY = process.env.TERMINAL_AFRICA_SECRET_KEY;

// For API calls, we'll use the public key on client-side
// or secret key on server-side (if using server routes)
const TERMINAL_AFRICA_API_KEY = TERMINAL_AFRICA_PUBLIC_KEY || TERMINAL_AFRICA_SECRET_KEY;

// Check if using live keys
const IS_LIVE_MODE = TERMINAL_AFRICA_API_KEY?.startsWith('pk_live_') || TERMINAL_AFRICA_API_KEY?.startsWith('sk_live_');
const API_ENDPOINT = IS_LIVE_MODE 
  ? 'https://api.terminal.africa/v1' // Live endpoint
  : 'https://staging-api.terminal.africa/v1'; // Fallback endpoint for testing

console.log(`🚀 Terminal Africa API: ${IS_LIVE_MODE ? 'LIVE MODE' : 'TEST MODE'} - ${API_ENDPOINT}`);

// Fallback shipping rates by state (for when API is unavailable)
const FALLBACK_RATES: Record<string, number> = {
  'Lagos': 2500,
  'Abuja': 4000,
  'Port Harcourt': 5000,
  'Kano': 5500,
  'Ibadan': 3500,
  'Enugu': 4500,
  'Kaduna': 4500,
  'Benin City': 3500,
  'Owerri': 4000,
  'Akwa Ibom': 5500,
  'Cross River': 6000,
  'Calabar': 6000,
  'Oyo': 3500,
  'Osun': 3500,
  'Ekiti': 3500,
  'default': 3500,
};

// Cache for shipping quotes (15 minutes)
const quoteCache = new Map<string, { quote: any; timestamp: number }>();
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

/**
 * Interface for Terminal Africa Shipping Quote Request
 */
export interface ShippingQuoteRequest {
  pickup_state: string; // Origin state (e.g., "Lagos")
  delivery_state: string; // Destination state (e.g., "Abuja")
  weight?: number; // Weight in kg (optional, defaults to 1kg)
  unit?: 'kg' | 'g'; // Weight unit (default: kg)
}

/**
 * Interface for Terminal Africa Shipping Quote Response
 */
export interface ShippingQuoteResponse {
  success: boolean;
  message?: string;
  data?: {
    quotes: Array<{
      id: string;
      courier: string;
      amount: number;
      currency: string;
      description: string;
      delivery_time?: string;
    }>;
  };
  error?: string;
}

/**
 * Get shipping quotes with all courier options
 * @param request - Shipping quote request parameters
 * @returns Array of all available courier options or null if error
 */
export async function getTerminalAfricaAllQuotes(
  request: ShippingQuoteRequest
): Promise<Array<{
  id: string;
  courier: string;
  amount: number;
  currency: string;
  description: string;
  delivery_time?: string;
}> | null> {
  try {
    if (!TERMINAL_AFRICA_API_KEY) {
      console.warn('⚠️ Terminal Africa API key not configured');
      return null;
    }

    // Use the delivery state as pickup for now (should be origin location)
    // For live usage, make this configurable
    const pickupState = request.pickup_state || 'Lagos';

    // Create cache key
    const cacheKey = `${pickupState}-${request.delivery_state}-${request.weight || 1}-all`;

    // Check cache first
    const cached = quoteCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log(`📦 Using cached shipping quotes for ${cacheKey}`);
      return cached.quote;
    }

    console.log(`📍 Fetching ALL shipping quotes from Terminal Africa API...`);
    console.log(`   From: ${pickupState} → To: ${request.delivery_state}`);
    console.log(`   Mode: ${IS_LIVE_MODE ? '✅ LIVE' : '⚠️ TEST - API may have limitations'}`);

    // Try the quote endpoint first
    let response = await fetch(`${API_ENDPOINT}/shipments/quote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TERMINAL_AFRICA_API_KEY}`,
      },
      body: JSON.stringify({
        pickup_state: pickupState,
        delivery_state: request.delivery_state,
        weight: request.weight || 1,
        unit: request.unit || 'kg',
      }),
    });

    // If 404 with live keys, the endpoint might use different path
    if (!response.ok && response.status === 404 && IS_LIVE_MODE) {
      console.warn('⚠️ /shipments/quote endpoint not available with live keys, trying alternative endpoint...');
      response = await fetch(`${API_ENDPOINT}/shipments/rates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TERMINAL_AFRICA_API_KEY}`,
        },
        body: JSON.stringify({
          pickup_state: pickupState,
          delivery_state: request.delivery_state,
          weight: request.weight || 1,
          unit: request.unit || 'kg',
        }),
      });
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Terminal Africa API error: ${response.status}`);
      console.error(`   Message: ${errorText.substring(0, 200)}`);
      
      if (response.status === 404) {
        console.error(`   🔍 Endpoint not found. Test keys have limited API access.`);
        console.log(`   💡 For production, ensure live keys are correctly configured.`);
      }
      
      return null;
    }

    const data: ShippingQuoteResponse = await response.json();

    if (!data.success || !data.data?.quotes || data.data.quotes.length === 0) {
      console.warn('⚠️ No shipping quotes available:', data.message || data.error);
      return null;
    }

    const quotes = data.data.quotes;
    console.log(`✅ Got ${quotes.length} shipping options:`, quotes.map(q => `${q.courier}: ₦${q.amount}`).join(', '));

    // Cache the result
    quoteCache.set(cacheKey, {
      quote: quotes,
      timestamp: Date.now(),
    });

    return quotes;
  } catch (error) {
    console.error('❌ Error fetching Terminal Africa shipping quotes:', error);
    return null;
  }
}

/**
 * Get cheapest shipping quote with fallback
 */
export async function getShippingFeeWithTerminalAfrica(
  state?: string | null,
  pickupState: string = 'Lagos',
  weight: number = 1
): Promise<number> {
  if (!state) {
    return 2500; // Default if no state selected
  }

  // Try to get Terminal Africa quote
  const terminalAfricaQuotes = await getTerminalAfricaAllQuotes({
    pickup_state: pickupState,
    delivery_state: state,
    weight: weight,
    unit: 'kg',
  });

  if (terminalAfricaQuotes && terminalAfricaQuotes.length > 0) {
    // Return the cheapest option
    const cheapest = terminalAfricaQuotes.reduce((prev, current) =>
      (current.amount || Infinity) < (prev.amount || Infinity) ? current : prev
    );
    return Math.round(cheapest.amount);
  }

  // Fallback to static rates if Terminal Africa API fails
  console.log('⚠️ Falling back to static shipping rates...');
  return getFallbackShippingRate(state);
}

/**
 * Static fallback shipping rates for when Terminal Africa API is unavailable
 */
function getFallbackShippingRate(state: string): number {
  const normalizedState = state.trim();
  const rate = FALLBACK_RATES[normalizedState];
  return rate || FALLBACK_RATES['default']; // Default to 3500 if state not found
}

/**
 * Get all available states (for dropdown)
 */
export function getAvailableStates(): string[] {
  const states = [
    'Lagos', 'Ogun', 'Osun', 'Ondo', 'Oyo', 'Ekiti',
    'Delta', 'Rivers', 'Bayelsa', 'Cross River', 'Akwa Ibom', 'Edo',
    'Enugu', 'Anambra', 'Abia', 'Imo', 'Ebonyi',
    'Abuja', 'Nasarawa', 'Kogi', 'Kwara', 'Niger', 'Plateau',
    'Kaduna', 'Katsina', 'Kano', 'Jigawa', 'Kebbi', 'Sokoto', 'Zamfara',
    'Bornu', 'Yobe', 'Adamawa', 'Taraba', 'Gombe', 'Bauchi',
  ];
  return states.sort();
}

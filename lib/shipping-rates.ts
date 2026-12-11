// Nigerian States with Shipping Rates (in Naira)
// Based on distance zones from Lagos (headquarters)

export const NIGERIAN_SHIPPING_RATES: Record<string, number> = {
  // Lagos (Zone 1 - Local)
  'Lagos': 500,
  
  // Southwest Zone 2 (500-100km)
  'Ogun': 1000,
  'Osun': 1200,
  'Ondo': 1500,
  'Oyo': 1200,
  'Ekiti': 1200,
  
  // South-South Zone 3 (150-250km)
  'Delta': 1500,
  'Rivers': 1800,
  'Bayelsa': 1800,
  'Cross River': 2000,
  'Akwa Ibom': 2000,
  'Edo': 1200,
  
  // Southsouth Zone 4 (200-400km)
  'Enugu': 1800,
  'Anambra': 1800,
  'Abia': 1800,
  'Imo': 1800,
  'Ebonyi': 2000,
  
  // Northcentral Zone 5 (300-500km)
  'Abuja': 2000,
  'Nasarawa': 2000,
  'Kogi': 1800,
  'Kwara': 1500,
  'Niger': 2000,
  'Plateau': 2000,
  
  // Northwest Zone 6 (400-800km)
  'Kaduna': 2000,
  'Katsina': 2500,
  'Kano': 2500,
  'Jigawa': 2500,
  'Kebbi': 2500,
  'Sokoto': 2500,
  'Zamfara': 2500,
  
  // Northeast Zone 7 (500-900km)
  'Bornu': 3000,
  'Yobe': 3000,
  'Adamawa': 2500,
  'Taraba': 2500,
  'Gombe': 2500,
  'Bauchi': 2500,
};

/**
 * Get shipping fee for a Nigerian state
 * @param state - State name (case-insensitive)
 * @param orderTotal - Order total (for free shipping threshold)
 * @returns Shipping fee in Naira, or 0 for free shipping
 */
export function getShippingFee(state?: string | null, orderTotal: number = 0): number {
  // Free shipping for orders above 50,000 Naira
  if (orderTotal > 50000) {
    return 0;
  }

  if (!state) {
    return 2500; // Default fee for unknown location
  }

  const normalizedState = state.trim();
  const rate = NIGERIAN_SHIPPING_RATES[normalizedState];

  return rate || 2500; // Default to 2500 if state not found
}

/**
 * Get all available states for shipping
 */
export function getAvailableStates(): string[] {
  return Object.keys(NIGERIAN_SHIPPING_RATES).sort();
}

/**
 * Check if a state is available for shipping
 */
export function isStateAvailable(state?: string | null): boolean {
  if (!state) return false;
  return state in NIGERIAN_SHIPPING_RATES;
}

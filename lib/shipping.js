export const DEFAULT_DELIVERY_CHARGE = 200
export const DEFAULT_FREE_DELIVERY_THRESHOLD = 2000

export function calculateDeliveryCharges(
    subTotal,
    freeDeliveryEnabled = false,
    freeDeliveryThreshold = DEFAULT_FREE_DELIVERY_THRESHOLD
) {
    if (freeDeliveryEnabled && Number(subTotal) >= Number(freeDeliveryThreshold)) return 0
    return DEFAULT_DELIVERY_CHARGE
}

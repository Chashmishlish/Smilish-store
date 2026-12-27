const roundPrice = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export function calculateProductPrice({
    mrp,
    sellingPrice,
    discountType = 'none',
    discountValue = 0,
    discountStartsAt,
    discountEndsAt,
}, now = new Date()) {
    const basePrice = Number(mrp ?? sellingPrice ?? 0);
    const storedPrice = Number(sellingPrice ?? basePrice);
    const value = Number(discountValue || 0);

    if (!Number.isFinite(basePrice) || basePrice < 0 || !Number.isFinite(storedPrice) || storedPrice < 0) {
        throw new Error('Prices must be valid non-negative numbers.');
    }

    const startsAt = discountStartsAt ? new Date(discountStartsAt) : null;
    const endsAt = discountEndsAt ? new Date(discountEndsAt) : null;
    const scheduled = Boolean(startsAt || endsAt);
    const isActive = (!startsAt || startsAt <= now) && (!endsAt || endsAt >= now);
    let finalPrice = storedPrice;
    if (discountType === 'percentage') {
        if (value < 0 || value > 100) {
            throw new Error('Percentage discounts must be between 0 and 100.');
        }
        finalPrice = scheduled && !isActive ? basePrice : basePrice - (basePrice * value / 100);
    } else if (discountType === 'fixed') {
        if (value > basePrice) {
            throw new Error('Fixed discount cannot exceed the product price.');
        }
        finalPrice = scheduled && !isActive ? basePrice : basePrice - value;
    } else if (discountType === 'none') {
        finalPrice = basePrice;
    } else if (discountType === 'manual') {
        finalPrice = scheduled && !isActive ? basePrice : storedPrice;
    } else {
        throw new Error('Invalid discount type.');
    }

    finalPrice = roundPrice(Math.max(0, finalPrice));
    const discountPercentage = basePrice > 0
        ? Math.round(((basePrice - finalPrice) / basePrice) * 100)
        : 0;

    return {
        mrp: basePrice,
        sellingPrice: finalPrice,
        discountType,
        discountValue: value,
        discountPercentage,
        discountStartsAt: startsAt,
        discountEndsAt: endsAt,
    };
}

export function getEffectiveVariantPrice(product, variant) {
    const usesLegacyOverride = variant.priceOverride === undefined
        && variant.sellingPrice !== undefined
        && variant.sellingPrice !== null;

    if (variant.priceOverride === true || usesLegacyOverride) {
        if (variant.discountType) {
            return calculateProductPrice(variant);
        }

        const mrp = Number(variant.mrp ?? variant.sellingPrice ?? product.mrp ?? product.sellingPrice ?? 0);
        const sellingPrice = Number(variant.sellingPrice ?? product.sellingPrice ?? mrp);
        return {
            mrp,
            sellingPrice,
            discountPercentage: Number(variant.discountPercentage ?? 0),
        };
    }

    if (product.discountType) {
        return calculateProductPrice(product);
    }

    const mrp = Number(product.mrp ?? product.sellingPrice ?? 0);
    const sellingPrice = Number(product.sellingPrice ?? mrp);
    return {
        mrp,
        sellingPrice,
        discountPercentage: Number(product.discountPercentage ?? 0),
    };
}

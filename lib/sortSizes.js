const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL']

// Clothing order (S, M, L, XL); unknown sizes keep their order at the end
export const sortSizes = (sizes) => {
    const rank = (size) => {
        const index = SIZE_ORDER.indexOf(String(size).toUpperCase())
        return index === -1 ? SIZE_ORDER.length : index
    }
    return [...sizes].sort((a, b) => rank(a) - rank(b))
}

export const MAX_PRODUCT_PAGE_SIZE = 50

export const getProductPagination = (pageValue, limitValue) => {
  const parsedPage = Number.parseInt(pageValue, 10)
  const parsedLimit = Number.parseInt(limitValue, 10)

  return {
    page: Number.isSafeInteger(parsedPage) && parsedPage >= 0 ? parsedPage : 0,
    limit: Number.isSafeInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, MAX_PRODUCT_PAGE_SIZE)
      : 9,
  }
}

export const normalizeProductSearch = (value) => String(value ?? '')
  .trim()
  .slice(0, 100)
  .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function buildCategoryTree(categories = []) {
  const nodes = categories.map((category) => ({ ...category, children: [] }))
  const nodesById = new Map(nodes.map((category) => [String(category._id), category]))
  const roots = []

  for (const category of nodes) {
    const parent = category.parentCategory
      ? nodesById.get(String(category.parentCategory))
      : null
    if (parent) parent.children.push(category)
    else if (!category.parentCategory) roots.push(category)
  }

  return roots
}

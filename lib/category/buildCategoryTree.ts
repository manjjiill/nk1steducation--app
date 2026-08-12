import type { Category, CategoryTreeNode } from "../api/category/category.type";

export function buildCategoryTree(categories: Category[]): CategoryTreeNode[] {
  const map = new Map<string, CategoryTreeNode>();
  const roots: CategoryTreeNode[] = [];

  for (const category of categories) {
    map.set(category._id, {
      ...category,
      children: [],
    });
  }

  map.forEach((category) => {
    if (!category.parent) {
      roots.push(category);
      return;
    }

    const parent = map.get(category.parent);

    if (parent) {
      parent.children.push(category);
    } else {
      // Safety fallback when parent is missing from API response
      roots.push(category);
    }
  });

  const sortNodes = (nodes: CategoryTreeNode[]) => {
    nodes.sort((a, b) => {
      const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

      if (orderDiff !== 0) {
        return orderDiff;
      }

      return a.name.localeCompare(b.name);
    });

    for (const node of nodes) {
      sortNodes(node.children);
    }
  };

  sortNodes(roots);

  return roots;
}

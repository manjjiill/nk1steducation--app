import { BackButton } from "@/components/ui/StickyBackButton";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import { getCurrentRoute } from "../../lib/navigation/routeHistory";
import { Pressable, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import type {
  Category,
  CategoryTreeNode,
} from "../../lib/api/category/category.type";
import { buildCategoryTree } from "../../lib/category/buildCategoryTree";

/** Screens opened on top of a folder to show one of its files. */
const FILE_VIEWER_ROUTES = new Set(["/pdf-viewer", "/video-player"]);

type ContentConfig<T> = {
  items: T[];
  getCategoryId: (item: T) => string | null | undefined;
  singularLabel: string;
  pluralLabel: string;
  renderItem: (item: T, index: number) => React.ReactNode;
  getItemKey?: (item: T, index: number) => string;
  previewLimit?: number;
  viewAllLabel?: string;
  onViewAll?: (category: Category, items: T[]) => void;
};

type Props<T = never> = {
  categories: Category[];

  /**
   * Do not provide content for normal course subjects.
   *
   * Provide content for:
   * - Notes
   * - Recorded videos
   * - MCQs
   * - Resources
   */
  content?: ContentConfig<T>;

  /**
   * Used for a normal leaf category.
   * Example: "Subject"
   */
  leafLabel?: string;

  /**
   * Called when a normal category has no children
   * and no content.
   */
  onPressLeafCategory?: (category: Category) => void;

  /**
   * Lets a parent page adjust its header while the explorer is showing
   * content inside a category.
   */
  onFocusedViewChange?: (isFocused: boolean) => void;

  /**
   * Close every folder and return to the top level when the user leaves the
   * screen, so they do not come back later to a folder opened long ago.
   * Opening a file from a folder does not count as leaving.
   */
  resetOnLeave?: boolean;

  /** Prevent leaving the focused category during an in-progress action. */
  backDisabled?: boolean;

  emptyComponent?: React.ReactNode;
};

export default function CategoryExplorer<T = never>({
  categories,
  content,
  leafLabel = "Category",
  onPressLeafCategory,
  onFocusedViewChange,
  resetOnLeave = false,
  backDisabled = false,
  emptyComponent,
}: Props<T>) {
  /**
   * Categories expanded in normal tree view.
   */
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  /**
   * Used when viewing notes/videos/content inside
   * a particular category.
   *
   * Example:
   *
   * Science
   * → Physics
   * → Force
   */
  const [activePath, setActivePath] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!resetOnLeave) {
        return;
      }

      return () => {
        /*
         * The screen stays mounted inside the tab navigator, so without this
         * its open folders would still be open on the next visit.
         *
         * Opening a note or a video also takes focus away, and there the
         * user expects to come back to the same folder. The destination is
         * only recorded a moment after focus is lost, hence the short wait.
         */
        setTimeout(() => {
          if (FILE_VIEWER_ROUTES.has(getCurrentRoute() ?? "")) {
            return;
          }

          setExpandedIds(new Set());
          setActivePath([]);
        }, 150);
      };
    }, [resetOnLeave]),
  );

  /**
   * Convert flat categories into nested tree.
   */
  const tree = useMemo(() => {
    return buildCategoryTree(categories);
  }, [categories]);

  /**
   * Fast lookup for categories by ID.
   */
  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryTreeNode>();

    const walk = (nodes: CategoryTreeNode[]) => {
      nodes.forEach((node) => {
        map.set(node._id, node);

        if (node.children.length > 0) {
          walk(node.children);
        }
      });
    };

    walk(tree);

    return map;
  }, [tree]);

  /**
   * Group notes/videos/etc by category ID.
   */
  const itemsByCategory = useMemo(() => {
    const map = new Map<string, T[]>();

    if (!content) {
      return map;
    }

    content.items.forEach((item) => {
      const categoryId = content.getCategoryId(item);

      if (!categoryId) {
        return;
      }

      const items = map.get(categoryId) ?? [];

      items.push(item);

      map.set(categoryId, items);
    });

    return map;
  }, [content]);

  const activeCategoryId =
    activePath.length > 0 ? activePath[activePath.length - 1] : null;

  const activeCategory = activeCategoryId
    ? (categoryMap.get(activeCategoryId) ?? null)
    : null;

  useEffect(() => {
    onFocusedViewChange?.(Boolean(content && activeCategory));
  }, [activeCategory, content, onFocusedViewChange]);

  /**
   * Return only content directly attached
   * to the category.
   *
   * Content belonging to children is NOT included.
   */
  const getDirectItems = (categoryId: string): T[] => {
    return itemsByCategory.get(categoryId) ?? [];
  };

  const formatCount = (count: number, singular: string, plural: string) => {
    return `${count} ${count === 1 ? singular : plural}`;
  };

  /**
   * Examples:
   *
   * 2 Subcategories
   *
   * 3 Notes
   *
   * 2 Subcategories • 3 Notes
   *
   * 1 Subcategory • 2 Recorded Videos
   */
  const getCategoryMeta = (category: CategoryTreeNode) => {
    const parts: string[] = [];

    const childCount = category.children.length;
    const directContentCount = getDirectItems(category._id).length;

    if (childCount > 0) {
      parts.push(formatCount(childCount, "Subcategory", "Subcategories"));
    }

    if (content && directContentCount > 0) {
      parts.push(
        formatCount(
          directContentCount,
          content.singularLabel,
          content.pluralLabel,
        ),
      );
    }

    return parts.join(" • ");
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);

      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }

      return next;
    });
  };

  /**
   * Main category press while browsing
   * all categories.
   */
  const handleCategoryPress = (category: CategoryTreeNode) => {
    const hasChildren = category.children.length > 0;
    const directItems = getDirectItems(category._id);
    const hasContent = directItems.length > 0;

    /**
     * Notes / recorded videos:
     *
     * If the category has direct content,
     * enter focused view.
     *
     * Its children AND its content will both
     * be displayed there.
     */
    if (content && hasContent) {
      setActivePath([category._id]);
      return;
    }

    /**
     * Has only subcategories.
     */
    if (hasChildren) {
      toggleCategory(category._id);
      return;
    }

    /**
     * Normal subject/category leaf.
     */
    onPressLeafCategory?.(category);
  };

  /**
   * Press category while already inside
   * focused content mode.
   */
  const handleFocusedCategoryPress = (category: CategoryTreeNode) => {
    const hasChildren = category.children.length > 0;
    const hasContent = getDirectItems(category._id).length > 0;

    if (hasChildren || hasContent) {
      setActivePath((current) => [...current, category._id]);

      return;
    }

    onPressLeafCategory?.(category);
  };

  const handleBack = () => {
    setActivePath((current) => {
      if (current.length === 0) {
        return current;
      }

      return current.slice(0, -1);
    });
  };

  const renderContentPreview = (category: CategoryTreeNode) => {
    if (!content) {
      return null;
    }

    const directItems = getDirectItems(category._id);

    if (directItems.length === 0) {
      return null;
    }

    const previewLimit = content.previewLimit ?? 3;

    const visibleItems = directItems.slice(0, previewLimit);

    const hasMore = directItems.length > previewLimit;

    return (
      <View className="mt-4">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-[18px] font-editorialRegular tracking-tight text-light-primary">
            {formatCount(
              directItems.length,
              content.singularLabel,
              content.pluralLabel,
            )}
          </Text>
        </View>

        <View className="gap-y-3">
          {visibleItems.map((item, index) => {
            const key = content.getItemKey
              ? content.getItemKey(item, index)
              : `${category._id}-${index}`;

            return (
              <React.Fragment key={key}>
                {content.renderItem(item, index)}
              </React.Fragment>
            );
          })}
        </View>

        {hasMore && content.onViewAll ? (
          <Pressable
            onPress={() => content.onViewAll?.(category, directItems)}
            className="mt-6 flex-row items-center justify-center gap-x-3.5 rounded-lg border-[1.35px] border-light-accent px-4 py-3.5"
          >
            <Text className="text-sm font-saansSemiBold uppercase tracking-tighter text-light-accent">
              {content.viewAllLabel ??
                `View all ${content.pluralLabel.toLowerCase()}`}
            </Text>

            <MaterialIcons name="arrow-forward" size={18} color="#f64ad2" />
          </Pressable>
        ) : null}
      </View>
    );
  };

  /**
   * =====================================================
   * ROOT / FIRST LEVEL CATEGORY
   * =====================================================
   *
   * All root categories use exactly the same design.
   *
   * Math
   * Subject                       >
   *
   * Science
   * 2 Subcategories               v
   *
   * Physics
   * 2 Subcategories • 3 Notes     v
   */
  const renderRootCategory = (category: CategoryTreeNode) => {
    const hasChildren = category.children.length > 0;
    const isExpanded = expandedIds.has(category._id);

    const directCount = getDirectItems(category._id).length;
    const meta = getCategoryMeta(category);

    let secondaryText = meta;

    /**
     * Plain course subject with no children.
     */
    if (!secondaryText && !content) {
      secondaryText = leafLabel;
    }

    /**
     * For notes/videos, an empty category simply
     * has no subtitle.
     */
    return (
      <View key={category._id}>
        <Pressable
          onPress={() => handleCategoryPress(category)}
          className={`flex-row items-center border border-black/[.035] bg-light-primary/[.055] px-5 py-5 active:opacity-70 ${isExpanded ? "rounded-tl-2xl rounded-tr-2xl" : "rounded-2xl"}`}
        >
          <View className="flex-1">
            <Text className="text-[17px] leading-[25px] font-editorialRegular tracking-tight text-light-primary">
              {category.name}
            </Text>

            {secondaryText ? (
              <Text className="mt-2.5 text-[12px] tracking-tight font-saansRegular text-gray-500">
                {secondaryText}
              </Text>
            ) : null}
          </View>

          {hasChildren ? (
            <View className="ml-4 h-10 w-10 items-center justify-center">
              <MaterialIcons
                name={isExpanded ? "keyboard-arrow-up" : "keyboard-arrow-down"}
                size={31}
                color="#5B48DF"
              />
            </View>
          ) : (
            <MaterialIcons name="chevron-right" size={29} color="#5B48DF" />
          )}
        </Pressable>

        {/* Expanded child categories */}
        {isExpanded ? (
          <View className="bg-black/[.025] pt-4 px-5 pb-5 rounded-bl-2xl rounded-br-2xl">
            {/* Direct notes/videos of THIS folder */}
            {renderContentPreview(category)}

            {/* Child folders */}
            {hasChildren ? (
              <View
                className={`gap-y-3 ${
                  getDirectItems(category._id).length > 0 ? "mt-6" : ""
                }`}
              >
                {category.children.map((child) =>
                  renderNestedCategory(child, 1),
                )}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  /**
   * =====================================================
   * NESTED CATEGORY
   * =====================================================
   */
  const renderNestedCategory = (
    category: CategoryTreeNode,
    level: number,
  ): React.ReactNode => {
    const hasChildren = category.children.length > 0;
    const isExpanded = expandedIds.has(category._id);

    const meta = getCategoryMeta(category);

    let secondaryText = meta;

    if (!secondaryText && !content) {
      secondaryText = leafLabel;
    }

    return (
      <View key={category._id}>
        <Pressable
          onPress={() => handleCategoryPress(category)}
          className="flex-row items-center rounded-xl border border-black/[.05] bg-white px-4 py-4 active:opacity-70"
        >
          <View className="flex-1 flex-row items-center">
            <View className="mr-4 h-11 w-11 items-center justify-center rounded-full bg-light-primary/[.08]">
              <MaterialIcons
                name={hasChildren ? "folder" : "folder-open"}
                size={23}
                color="#111827"
              />
            </View>

            <View className="flex-1">
              <Text className="text-base font-saansMedium tracking-tight text-light-primary">
                {category.name}
              </Text>

              {secondaryText ? (
                <Text className="mt-1 text-xs font-saansMedium tracking-tight text-gray-600">
                  {secondaryText}
                </Text>
              ) : null}
            </View>
          </View>

          {hasChildren ? (
            <View className="ml-2 h-9 w-9 items-center justify-center">
              <MaterialIcons
                name={isExpanded ? "keyboard-arrow-up" : "keyboard-arrow-down"}
                size={26}
                color="#5B48DF"
              />
            </View>
          ) : (
            <MaterialIcons name="chevron-right" size={24} color="#9CA3AF" />
          )}
        </Pressable>

        {isExpanded ? (
          <View className="mt-3">
            {/* Notes/videos directly inside this folder */}
            {renderContentPreview(category)}

            {/* Its child folders */}
            {hasChildren ? (
              <View
                className="mt-4 gap-y-3"
                style={{
                  paddingLeft: Math.min(level, 3) * 14,
                }}
              >
                {category.children.map((child) =>
                  renderNestedCategory(child, level + 1),
                )}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  /**
   * =====================================================
   * CATEGORY CARD INSIDE FOCUSED NOTES/VIDEO VIEW
   * =====================================================
   */
  const renderFocusedChild = (category: CategoryTreeNode) => {
    const meta = getCategoryMeta(category);

    return (
      <Pressable
        key={category._id}
        onPress={() => handleFocusedCategoryPress(category)}
        className="flex-row items-center rounded-xl border border-black/[.05] bg-white px-4 py-4 active:opacity-70"
      >
        <View className="mr-4 h-11 w-11 items-center justify-center rounded-full bg-light-primary/[.08]">
          <MaterialIcons name="folder" size={23} color="#111827" />
        </View>

        <View className="flex-1">
          <Text className="text-base font-saansMedium tracking-tight text-light-primary">
            {category.name}
          </Text>

          {meta ? (
            <Text className="mt-1 text-xs font-saansMedium tracking-tight text-gray-600">
              {meta}
            </Text>
          ) : null}
        </View>

        <MaterialIcons name="chevron-right" size={25} color="#9CA3AF" />
      </Pressable>
    );
  };

  if (tree.length === 0) {
    return emptyComponent ? <>{emptyComponent}</> : null;
  }

  /**
   * =====================================================
   * FOCUSED NOTES / RECORDED VIDEO / CONTENT VIEW
   * =====================================================
   *
   * Other unrelated root categories disappear.
   *
   * Shows:
   *
   * ← Physics
   *
   * SUBCATEGORIES
   * Mechanics
   * Electricity
   *
   * 3 Notes
   * Note 1
   * Note 2
   * Note 3
   */
  if (content && activeCategory) {
    const children = activeCategory.children;

    const directItems = getDirectItems(activeCategory._id);

    const previewLimit = content.previewLimit ?? directItems.length;

    const visibleDirectItems = directItems.slice(0, previewLimit);

    const hasMoreDirectItems = directItems.length > visibleDirectItems.length;

    const meta = getCategoryMeta(activeCategory);

    return (
      <View>
        {/* Back header */}
        <View className="mb-7 flex-row items-center">
          <BackButton
            onPress={handleBack}
            disabled={backDisabled}
            className="mr-4"
          />

          <View className="flex-1">
            <Text className="text-[18px] leading-[22px] font-editorialRegular tracking-tight text-light-primary">
              {activeCategory.name}
            </Text>

            {meta ? (
              <Text className="mt-1 text-sm font-saansMedium tracking-tight text-gray-600">
                {meta}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Subcategories */}
        {children.length > 0 ? (
          <View className="mb-8">
            <Text className="mb-3 text-xs font-saansSemiBold uppercase tracking-tight text-gray-500">
              Subcategories
            </Text>

            <View className="gap-y-3">{children.map(renderFocusedChild)}</View>
          </View>
        ) : null}

        {/* Direct notes/videos/etc */}
        {directItems.length > 0 ? (
          <View className="rounded-2xl p-5 bg-black/[.035]">
            <Text className="mb-4 text-[16px] font-editorialRegular tracking-tight text-light-primary">
              {formatCount(
                directItems.length,
                content.singularLabel,
                content.pluralLabel,
              )}
            </Text>

            <View className="gap-y-3">
              {visibleDirectItems.map((item, index) => {
                const key = content.getItemKey
                  ? content.getItemKey(item, index)
                  : `${activeCategory._id}-${index}`;

                return (
                  <React.Fragment key={key}>
                    {content.renderItem(item, index)}
                  </React.Fragment>
                );
              })}

              {hasMoreDirectItems && content.onViewAll ? (
                <Pressable
                  onPress={() =>
                    content.onViewAll?.(activeCategory, directItems)
                  }
                  className="mt-6 flex-row items-center justify-center gap-x-3.5 rounded-lg border-[1.35px] border-light-accent bg-transparent px-4 py-3.5"
                >
                  <Text className="text-sm font-saansSemiBold uppercase tracking-tighter text-light-accent">
                    {content.viewAllLabel ??
                      `View all ${content.pluralLabel.toLowerCase()}`}
                  </Text>

                  <MaterialIcons
                    name="arrow-forward"
                    size={18}
                    color="#f64ad2"
                  />
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Nothing in category */}
        {children.length === 0 && directItems.length === 0 ? (
          <View className="items-center py-12">
            <Text className="font-saansMedium text-gray-500">
              No content available.
            </Text>
          </View>
        ) : null}
      </View>
    );
  }

  /**
   * =====================================================
   * NORMAL CATEGORY TREE
   * =====================================================
   */
  return <View className="gap-y-5">{tree.map(renderRootCategory)}</View>;
}

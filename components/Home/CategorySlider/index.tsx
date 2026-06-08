import { FlatList, View, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { SectionHeader } from "../../ui/SectionHeader";
import { CategoryCard } from "../../Cards/Category";
import { useCategories } from "../../../lib/api/category/category.hook";

const { width } = Dimensions.get("window");

const SCREEN_PADDING = 20;
const GAP = 16;
const PEEK = 30;
const ITEM_WIDTH = width - SCREEN_PADDING * 2 - PEEK;

export default function CategorySlider() {
  const router = useRouter();
  const { categories } = useCategories();

  if (!categories?.length) {
    return null;
  }

  return (
    <View className="gap-y-2 mb-[2.5rem]">
      <View className="px-[1.5rem]">
        <SectionHeader title="Categories" showSeeAll={false} />
      </View>

      <FlatList
        data={categories}
        keyExtractor={(item) => item._id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToAlignment="start"
        decelerationRate="fast"
        snapToInterval={ITEM_WIDTH + GAP}
        contentContainerStyle={{
          paddingRight: 15,
          paddingLeft: 15,
        }}
        renderItem={({ item, index }) => {
          const isLast = index === categories.length - 1;

          return (
            <View
              key={index}
              style={{
                width: isLast ? width - SCREEN_PADDING * 2 : ITEM_WIDTH,
                marginRight: isLast ? 0 : GAP,
              }}
            >
              <CategoryCard category={item} />
            </View>
          );
        }}
      />
    </View>
  );
}

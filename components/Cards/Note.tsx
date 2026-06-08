// import { View, Pressable, ActivityIndicator } from "react-native";
// import { H2, P } from "../ui/Typography";

// type NoteCardProps = {
//   title: string;
//   onView?: () => void;
//   onDelete?: () => void;
//   isDeleting?: boolean;
// };

// export function NoteCard({
//   title,
//   onView,
//   onDelete,
//   isDeleting = false,
// }: NoteCardProps) {
//   return (
//     <View className="rounded-2xl bg-light-background border border-black/40 py-5 px-3.5">
//       <View className="flex-row items-center justify-between gap-4">
//         <View className="flex-1">
//           <H2 className="text-[1.25rem] leading-[25px] font-editorialRegular text-black">
//             {title}
//           </H2>
//         </View>

//         <View className="flex-row items-center gap-2">
//           {onDelete ? (
//             <Pressable
//               onPress={onDelete}
//               disabled={isDeleting}
//               className="rounded-full bg-red-500 px-4 py-1.5 opacity-100 disabled:opacity-60"
//             >
//               {isDeleting ? (
//                 <ActivityIndicator size="small" color="#fff" />
//               ) : (
//                 <P className="text-xs font-saansSemiBold uppercase text-white">
//                   Delete
//                 </P>
//               )}
//             </Pressable>
//           ) : null}

//           <Pressable
//             onPress={onView}
//             className="rounded-full bg-light-primary px-5 py-1.5"
//           >
//             <P className="text-xs font-saansSemiBold uppercase text-white">
//               View
//             </P>
//           </Pressable>
//         </View>
//       </View>
//     </View>
//   );
// }

import { ActivityIndicator, View, Pressable } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { H2, P } from "../ui/Typography";
import { Ionicons } from "@expo/vector-icons";

type NoteCardProps = {
  title: string;
  onView?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
};

export function NoteCard({
  title,
  onView,
  onDelete,
  isDeleting = false,
}: NoteCardProps) {
  const renderLeftActions = () => {
    if (!onDelete) return null;

    return (
      <Pressable
        onPress={onDelete}
        disabled={isDeleting}
        className="w-24 rounded-2xl bg-red-500 items-center justify-center mr-3"
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="trash-outline" size={14} color="#fff" />

            <P className="text-xs font-saansSemiBold uppercase text-white">
              Delete
            </P>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <Swipeable
      renderLeftActions={renderLeftActions}
      overshootLeft={false}
      enabled={Boolean(onDelete)}
    >
      <View className="rounded-2xl bg-light-background border border-black/40 py-5 px-3.5">
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1">
            <H2 className="text-[1.25rem] leading-[25px] font-editorialRegular text-black">
              {title}
            </H2>
          </View>

          <Pressable
            onPress={onView}
            className="rounded-full bg-light-primary px-5 py-1.5"
          >
            <P className="text-xs font-saansSemiBold uppercase text-white">
              View
            </P>
          </Pressable>
        </View>
      </View>
    </Swipeable>
  );
}

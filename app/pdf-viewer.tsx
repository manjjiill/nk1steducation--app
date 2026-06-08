import React, { useEffect, useState } from "react";
import Pdf from "react-native-pdf";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { deleteTempOfflinePdf } from "../lib/offline/secureOfflineNote";

const PdfViewer = () => {
  const router = useRouter();
  const params = useLocalSearchParams();

  const title = Array.isArray(params.title) ? params.title[0] : params.title;

  const pdfUrl = Array.isArray(params.pdfUrl)
    ? params.pdfUrl[0]
    : params.pdfUrl;

  const noteId = Array.isArray(params.noteId)
    ? params.noteId[0]
    : params.noteId;

  const isOffline = Array.isArray(params.isOffline)
    ? params.isOffline[0] === "true"
    : params.isOffline === "true";

  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    return () => {
      if (isOffline && noteId) {
        deleteTempOfflinePdf(noteId).catch((error) => {
          console.log("DELETE TEMP PDF ERROR:", error);
        });
      }
    };
  }, [isOffline, noteId]);

  if (!pdfUrl) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
        <Text className="text-base font-saansMedium text-light-primary">
          PDF URL not found.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center gap-x-3 border-b border-black/10 px-4 py-3">
        <Pressable onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#111827" />
        </Pressable>

        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-base font-saansMedium text-light-primary"
          >
            {title || "PDF"}
          </Text>

          <Text className="mt-0.5 text-xs font-saansMedium text-gray-500">
            {isOffline ? "Offline PDF Note" : "PDF Note"}
            {totalPages ? ` • Page ${currentPage} of ${totalPages}` : ""}
          </Text>
        </View>
      </View>

      {hasError ? (
        <View className="flex-1 items-center justify-center px-6">
          <MaterialIcons name="error-outline" size={40} color="#111827" />

          <Text className="mt-4 text-center text-base font-saansMedium text-light-primary">
            Could not open this PDF.
          </Text>

          <Text className="mt-2 text-center text-sm font-saansMedium text-gray-500">
            The file may be missing or corrupted. Please download it again.
          </Text>
        </View>
      ) : (
        <Pdf
          source={{
            uri: pdfUrl,
            cache: !isOffline,
          }}
          trustAllCerts={false}
          enablePaging={false}
          horizontal={false}
          onLoadComplete={(numberOfPages) => {
            setTotalPages(numberOfPages);
          }}
          onPageChanged={(page) => {
            setCurrentPage(page);
          }}
          onError={(error) => {
            console.log("PDF VIEW ERROR:", error);
            setHasError(true);
          }}
          renderActivityIndicator={() => (
            <View className="flex-1 items-center justify-center bg-white">
              <ActivityIndicator />
            </View>
          )}
          style={{
            flex: 1,
            width: "100%",
            height: "100%",
            backgroundColor: "#fff",
          }}
        />
      )}
    </SafeAreaView>
  );
};

export default PdfViewer;

import { clearTokens } from "@/lib/auth/token-store";
import AsyncStorage from "@react-native-async-storage/async-storage";


export const OFFLINE_USER_CACHE_KEY = "@offline_user_profile_cache";

export async function clearPersistedAuth() {
  await Promise.all([
    clearTokens(),
    AsyncStorage.removeItem(OFFLINE_USER_CACHE_KEY),
  ]);
}

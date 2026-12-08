import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { subscribeToSessionInvalidation } from "../../lib/auth/session-events";
import { clearPersistedQueryCache } from "../../lib/query/persistedCache";

const CURRENT_USER_QUERY_KEY = "currentUser";

export default function AuthSessionSynchronizer() {
  const queryClient = useQueryClient();

  useEffect(() => {
    return subscribeToSessionInvalidation(() => {
      // The copy saved on the phone belongs to the session that just ended.
      void clearPersistedQueryCache();

      // Redirect protected screens immediately.
      queryClient.setQueryData([CURRENT_USER_QUERY_KEY], null);

      // Prevent private data from the previous session surviving logout/expiry.
      void queryClient
        .cancelQueries({
          predicate: (query) =>
            query.queryKey[0] !== CURRENT_USER_QUERY_KEY,
        })
        .then(() => {
          queryClient.removeQueries({
            predicate: (query) =>
              query.queryKey[0] !== CURRENT_USER_QUERY_KEY,
          });
        });
    });
  }, [queryClient]);

  return null;
}

import { useCallback, useRef, useState } from "react";

import { useAuth } from "@/lib/api/auth/auth.hook";

type ContinueAction = () => void;

export function useEnrollmentGate() {
  const { user } = useAuth();

  const [enrollmentModalVisible, setEnrollmentModalVisible] = useState(false);

  const continueActionRef = useRef<ContinueAction | null>(null);

  const enrollmentProfileComplete = Boolean(
    user?.phone?.trim() &&
    user?.institutionName?.trim() &&
    user?.educationMedium,
  );

  /**
   * Use when the user first presses Free Enroll
   * or Purchase.
   */
  const continueWithEnrollmentCheck = useCallback(
    (action: ContinueAction) => {
      if (enrollmentProfileComplete) {
        action();
        return;
      }

      continueActionRef.current = action;

      setEnrollmentModalVisible(true);
    },
    [enrollmentProfileComplete],
  );

  /**
   * Use when the backend returns an enrollment
   * profile required error.
   *
   * This always opens the modal even if the local
   * cached user appears complete.
   */
  const requireEnrollment = useCallback((action: ContinueAction) => {
    continueActionRef.current = action;

    setEnrollmentModalVisible(true);
  }, []);

  const closeEnrollmentModal = useCallback(() => {
    continueActionRef.current = null;

    setEnrollmentModalVisible(false);
  }, []);

  const completeEnrollment = useCallback(() => {
    const continueAction = continueActionRef.current;

    continueActionRef.current = null;

    setEnrollmentModalVisible(false);

    continueAction?.();
  }, []);

  return {
    enrollmentProfileComplete,

    enrollmentModalVisible,

    continueWithEnrollmentCheck,

    requireEnrollment,

    closeEnrollmentModal,

    completeEnrollment,
  };
}

import ProtectedRoute from "@/components/Auth/ProtectedRoute";
import NotificationDetail from "@/components/Notifications/NotificationDetail";

export default function NotificationDetailPage() {
  return (
    <ProtectedRoute>
      <NotificationDetail />
    </ProtectedRoute>
  );
}

import ProtectedRoute from "@/components/Auth/ProtectedRoute";
import NotificationsInbox from "@/components/Notifications/NotificationsInbox";

export default function NotificationsPage() {
  return (
    <ProtectedRoute>
      <NotificationsInbox />
    </ProtectedRoute>
  );
}

import { Bell } from "lucide-react";

type TNotificationsButton = {
  unreadCount?: number;
  onClick?: React.MouseEventHandler;
};

export default function NotificationsButton({
  unreadCount = 0,
  onClick,
}: TNotificationsButton) {
  const hasUnread = unreadCount > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={
        hasUnread ? `Notifications (${unreadCount} non lues)` : "Notifications"
      }
      className="relative flex size-9 cursor-pointer items-center justify-center rounded-sm border border-border text-muted transition-colors hover:border-gold hover:text-gold"
    >
      <Bell className="size-4" aria-hidden />
      {hasUnread && (
        <span
          className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-micro font-bold text-background"
          aria-hidden
        >
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
}

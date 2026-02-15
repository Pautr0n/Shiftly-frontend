import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Pagination } from '../../../components/ui/Pagination';
import { Modal } from '../../../components/ui/Modal';
import { notificationService } from '../../../services/notification.service';
import type { NotificationResponseDto } from '../../../types/api.types';

function formatNotificationDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationsListPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [selectedNotification, setSelectedNotification] =
    useState<NotificationResponseDto | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', page, size],
    queryFn: () => notificationService.getNotifications({ page, size }),
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: number) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const handleNotificationClick = (n: NotificationResponseDto) => {
    setSelectedNotification(n);
    if (!n.read) {
      markAsReadMutation.mutate(n.id);
    }
  };

  const content = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Notifications</h1>
        {content.some((n) => !n.read) && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => markAllAsReadMutation.mutate()}
            disabled={markAllAsReadMutation.isPending}
          >
            Mark all as read
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading notifications..." />
      ) : content.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
          No notifications yet.
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <ul className="divide-y divide-gray-200">
            {content.map((n) => (
              <li
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => handleNotificationClick(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleNotificationClick(n);
                  }
                }}
                className={`px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                  !n.read ? 'bg-blue-50/50' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  {!n.read && (
                    <span
                      className="mt-1.5 w-2 h-2 rounded-full bg-blue-600 shrink-0"
                      aria-hidden
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${!n.read ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                        {n.body}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {formatNotificationDate(n.createdAt)}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {data && totalPages > 1 && (
            <div className="border-t border-gray-200 px-4 py-2">
              <Pagination
                data={data}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={selectedNotification !== null}
        onClose={() => setSelectedNotification(null)}
        title={selectedNotification?.title ?? ''}
        size="md"
      >
        {selectedNotification && (
          <div className="space-y-2">
            {selectedNotification.body && (
              <p className="text-gray-700 text-sm">{selectedNotification.body}</p>
            )}
            <p className="text-xs text-gray-500">
              {formatNotificationDate(selectedNotification.createdAt)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

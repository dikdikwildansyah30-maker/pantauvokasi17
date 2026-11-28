import { Bell, CheckCheck, FileWarning, X } from 'lucide-react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { MenuKey, NotifikasiItem } from '../types/pkl';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotifikasiItem[];
  onNavigate: (menu: MenuKey) => void;
}

export function NotificationDrawer({
  open,
  onClose,
  notifications,
  onNavigate,
}: NotificationDrawerProps) {
  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAsRead = async (item: NotifikasiItem) => {
    try {
      if (!item.isRead) {
        await updateDoc(doc(db, 'notifikasi', item.id), {
          isRead: true,
          updatedAt: serverTimestamp(),
        });
      }
      if (
        item.relatedType === 'jurnal_revisi' ||
        item.relatedType === 'jurnal_disetujui' ||
        item.relatedType === 'jurnal_baru'
      ) {
        onNavigate('jurnal');
      } else if (item.relatedType === 'chat') {
        onNavigate('chat');
      } else if (item.relatedType === 'absensi') {
        onNavigate('absensi');
      }
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifikasi/${item.id}`);
    }
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const item of unread) {
        batch.update(doc(db, 'notifikasi', item.id), {
          isRead: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifikasi/batch');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#0F3D73]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Notifikasi Otomatis
            </h2>
            {unreadCount > 0 && (
              <span className="text-xs font-semibold text-[#1E5BB8] font-mono-num">
                ({unreadCount} baru)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-[#1E5BB8] hover:text-[#0F3D73] px-2.5 py-1.5 min-h-[36px] rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
              >
                Tandai Semua Dibaca
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup notifikasi"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Bell className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">Belum Ada Notifikasi</p>
              <p className="text-xs text-slate-500">
                Pemberitahuan otomatis akan muncul saat jurnal perlu revisi atau mendapat persetujuan.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isRevision = item.relatedType === 'jurnal_revisi';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => markAsRead(item)}
                  className={`w-full text-left px-5 py-4 transition-colors flex items-start gap-3 cursor-pointer ${
                    item.isRead ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/60 hover:bg-blue-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center mt-0.5 ${
                      isRevision
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-[#0F3D73]'
                    }`}
                  >
                    {isRevision ? (
                      <FileWarning className="w-4 h-4" />
                    ) : (
                      <CheckCheck className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                      {!item.isRead && (
                        <span className="text-[11px] font-semibold text-[#1E5BB8] shrink-0">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                    <p className="text-[11px] text-slate-500">
                      Dari {item.senderName}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

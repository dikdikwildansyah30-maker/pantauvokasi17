import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { FIELD_LIMITS, makeSafeId, sanitizeText } from '../lib/validation';

function getRoomInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function ChatPanel() {
  const {
    firebaseUser,
    userAccount,
    activeViewRole,
    isAdminUser,
    placements,
    selectedPlacementId,
    setSelectedPlacementId,
    chatMessages,
  } = useAuth();

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const roomMessages = activePlacement
    ? chatMessages.filter((m) => m.placementId === activePlacement.id)
    : [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages.length, activePlacement?.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activePlacement) return;
    const cleanText = sanitizeText(text, FIELD_LIMITS.chatTextMax);
    if (!cleanText) return;

    setSending(true);
    try {
      const msgId = makeSafeId('chat');
      const notifId = makeSafeId('notif');
      const senderId =
        isAdminUser && activeViewRole === 'siswa'
          ? activePlacement.siswaId
          : isAdminUser && activeViewRole === 'dudi'
          ? activePlacement.dudiId
          : firebaseUser.uid;

      const senderName =
        isAdminUser && activeViewRole === 'siswa'
          ? activePlacement.siswaName
          : isAdminUser && activeViewRole === 'dudi'
          ? activePlacement.dudiName
          : userAccount?.displayName || activePlacement.guruName;

      const recipientId =
        activeViewRole === 'siswa'
          ? activePlacement.guruEmail || activePlacement.guruId
          : activePlacement.siswaEmail || activePlacement.siswaId;

      const batch = writeBatch(db);
      batch.set(doc(db, 'chat_messages', msgId), {
        placementId: activePlacement.id,
        siswaId: activePlacement.siswaId,
        guruId: activePlacement.guruId,
        dudiId: activePlacement.dudiId,
        siswaEmail: activePlacement.siswaEmail || '',
        guruEmail: activePlacement.guruEmail || '',
        dudiEmail: activePlacement.dudiEmail || '',
        senderId,
        senderName,
        senderRole: activeViewRole,
        text: cleanText,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'notifikasi', notifId), {
        recipientId,
        senderId: firebaseUser.uid,
        senderName,
        placementId: activePlacement.id,
        relatedType: 'chat',
        relatedId: msgId,
        title: `Pesan Baru · ${senderName}`,
        message: cleanText.slice(0, 200),
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'chat_messages');
    } finally {
      setSending(false);
    }
  };

  if (!activePlacement) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
        <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
        <h3 className="font-display text-base font-bold text-slate-900">
          Belum Ada Penempatan PKL
        </h3>
        <p className="text-sm text-slate-600">
          Chat internal aktif setelah siswa terhubung ke guru pembimbing melalui Penempatan PKL.
        </p>
      </div>
    );
  }

  const roomTargetName =
    activeViewRole === 'siswa'
      ? `Pembimbing: ${activePlacement.guruName}`
      : activePlacement.siswaName;

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px] shadow-[0_2px_10px_rgba(15,61,115,0.05)]">
      {placements.length > 1 && (
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-[#F8FAFC]">
          <div className="px-4 py-3.5 border-b border-slate-200/80">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Ruang Diskusi Bimbingan
            </h3>
          </div>
          <div className="divide-y divide-slate-200/70 max-h-48 lg:max-h-[500px] overflow-y-auto">
            {placements.map((p) => {
              const active = p.id === activePlacement.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlacementId(p.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer flex items-center gap-3 ${
                    active ? 'bg-blue-50/90' : 'hover:bg-white'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#0F3D73] text-white' : 'bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    {getRoomInitials(p.siswaName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{p.siswaName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {p.namaPerusahaan} · {p.siswaKelas}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      <div
        className={`${
          placements.length > 1 ? 'lg:col-span-8' : 'lg:col-span-12'
        } flex flex-col h-[560px]`}
      >
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0F3D73] font-display text-xs font-bold flex items-center justify-center shrink-0">
              {getRoomInitials(roomTargetName)}
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">
                {roomTargetName}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {activePlacement.namaPerusahaan} · {activePlacement.siswaKelas}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#0D9488] whitespace-nowrap shrink-0">
            Komunikasi Langsung
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#F4F7FB]">
          {roomMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">Mulai Percakapan</p>
              <p className="text-xs text-slate-500 max-w-xs">
                Gunakan chat internal ini untuk konsultasi kendala magang, konfirmasi absensi, atau revisi jurnal harian.
              </p>
            </div>
          ) : (
            roomMessages.map((msg) => {
              const isMine =
                msg.senderRole === activeViewRole ||
                (!isAdminUser && msg.senderId === firebaseUser?.uid);
              const timeLabel = msg.createdAt?.toDate
                ? msg.createdAt.toDate().toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Baru saja';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] px-4 py-2.5 text-sm leading-relaxed shadow-2xs ${
                      isMine
                        ? 'bg-[#0F3D73] text-white rounded-2xl rounded-br-sm'
                        : 'bg-white border border-slate-200/90 text-slate-800 rounded-2xl rounded-bl-sm'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-semibold mb-1 ${
                        isMine ? 'text-blue-200' : 'text-[#1E5BB8]'
                      }`}
                    >
                      {msg.senderName} ·{' '}
                      {msg.senderRole === 'guru'
                        ? 'Guru Pembimbing'
                        : msg.senderRole === 'dudi'
                        ? 'Pembimbing DUDI'
                        : 'Siswa'}
                    </p>
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 px-1 font-mono-num">
                    {timeLabel}
                  </span>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="p-3 sm:p-4 bg-white border-t border-slate-200/80 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={FIELD_LIMITS.chatTextMax}
            placeholder="Tulis pesan untuk pembimbing atau siswa..."
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#1E5BB8] transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
}

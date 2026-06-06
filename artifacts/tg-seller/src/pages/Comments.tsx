import { motion, AnimatePresence } from "framer-motion";
import { useListComments, useMarkCommentRead } from "@workspace/api-client-react";
import { getListCommentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { MessageCircle, ExternalLink, Check } from "lucide-react";
import { PLATFORMS, type PlatformKey } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const platformColors: Record<string, string> = {
  avito: "bg-yellow-500",
  artmajeur: "bg-purple-500",
  vk: "bg-blue-500",
  telegram: "bg-sky-500",
  instagram: "bg-pink-500",
  facebook: "bg-indigo-600",
};

export default function Comments() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: comments = [], isLoading } = useListComments();
  const markRead = useMarkCommentRead();

  const unread = comments.filter((c) => !c.read);
  const read = comments.filter((c) => c.read);

  const handleMarkRead = async (id: string) => {
    await markRead.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey() });
    toast({ description: "Отмечено как прочитанное" });
  };

  const openUrl = (url: string | null | undefined) => {
    if (url) window.open(url, "_blank");
  };

  function CommentCard({ comment }: { comment: (typeof comments)[0] }) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`bg-white rounded-2xl border p-4 shadow-sm ${
          !comment.read ? "border-primary/30 shadow-primary/5" : "border-border"
        }`}
      >
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${platformColors[comment.platform] ?? "bg-secondary"}`}>
            <MessageCircle size={14} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-foreground">
                {comment.commenterName ?? "Аноним"}
              </span>
              <span className="text-xs text-muted-foreground">
                {PLATFORMS[comment.platform as PlatformKey] ?? comment.platform}
              </span>
              {!comment.read && (
                <span className="text-[9px] bg-primary text-white rounded-full px-1.5 py-0.5 font-bold">
                  НОВЫЙ
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 mb-2">{comment.itemName}</p>
            <p className="text-sm text-foreground leading-relaxed">{comment.text}</p>
            <p className="text-xs text-muted-foreground mt-2">{formatDate(comment.timestamp)}</p>
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          {comment.url && (
            <button
              onClick={() => openUrl(comment.url)}
              className="flex-1 py-2 rounded-xl border border-border text-xs font-semibold text-foreground flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <ExternalLink size={12} />
              Открыть платформу
            </button>
          )}
          {!comment.read && (
            <button
              onClick={() => handleMarkRead(comment.id)}
              className="flex-1 py-2 rounded-xl bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <Check size={12} />
              Прочитано
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md pt-12 pb-3 px-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-foreground">Комментарии</h1>
          {unread.length > 0 && (
            <span className="bg-red-500 text-white text-xs font-bold rounded-full min-w-[22px] h-6 flex items-center justify-center px-1.5">
              {unread.length}
            </span>
          )}
        </div>
      </div>

      <div className="px-4 space-y-4">
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-32 animate-pulse border border-border" />
            ))}
          </div>
        )}

        {!isLoading && unread.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Новые · {unread.length}
            </p>
            <div className="space-y-3">
              <AnimatePresence>
                {unread.map((c) => <CommentCard key={c.id} comment={c} />)}
              </AnimatePresence>
            </div>
          </div>
        )}

        {!isLoading && read.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Прочитанные · {read.length}
            </p>
            <div className="space-y-3">
              <AnimatePresence>
                {read.map((c) => <CommentCard key={c.id} comment={c} />)}
              </AnimatePresence>
            </div>
          </div>
        )}

        {!isLoading && comments.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
              <MessageCircle size={36} className="text-muted-foreground" />
            </div>
            <p className="font-semibold text-foreground mb-1">Комментариев нет</p>
            <p className="text-sm text-muted-foreground">
              Комментарии появятся после публикации товаров
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}

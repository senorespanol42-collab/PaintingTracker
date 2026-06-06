import { useListComments, useMarkCommentRead, getListCommentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { PlatformBadge } from "@/components/PlatformBadge";
import { MessageSquare, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function formatDate(ts: string) {
  const d = new Date(ts);
  return d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export default function CommentFeedScreen() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: comments, isLoading } = useListComments();

  const markRead = useMarkCommentRead({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey() }),
    },
  });

  const handleTap = (comment: NonNullable<typeof comments>[number]) => {
    if (!comment.read) markRead.mutate({ id: comment.id });
    if (comment.url) window.open(comment.url, "_blank");
    else toast({ title: "Ссылка недоступна", variant: "destructive" });
  };

  const unread = comments?.filter((c) => !c.read).length ?? 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* Top Bar */}
      <div
        className="flex-shrink-0 px-4 pt-4 pb-3 flex items-end justify-between"
        style={{ background: "hsl(var(--md-surface-2))" }}
      >
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase" style={{ color: "hsl(var(--md-primary))" }}>
            Обратная связь
          </p>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "hsl(var(--md-on-surface))" }}>
            Комментарии
          </h1>
        </div>
        {unread > 0 && (
          <span
            className="mb-1 text-xs font-bold px-3 py-1 rounded-full"
            style={{ background: "hsl(var(--md-error-container))", color: "hsl(var(--md-error))" }}
          >
            {unread} непрочитано
          </span>
        )}
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
          </div>
        ) : !comments || comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-center px-8">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mb-5"
              style={{ background: "hsl(var(--md-primary-container))" }}
            >
              <MessageSquare size={32} style={{ color: "hsl(var(--md-primary))" }} />
            </div>
            <p className="font-bold text-xl" style={{ color: "hsl(var(--md-on-surface))" }}>Комментариев нет</p>
            <p className="text-sm mt-1" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
              Появятся после публикации работ
            </p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {comments.map((comment, idx) => (
              <div
                key={comment.id}
                data-testid={`card-comment-${comment.id}`}
                onClick={() => handleTap(comment)}
                className="md-card md-ripple cursor-pointer p-4 transition-all"
                style={{
                  borderLeft: !comment.read ? `3px solid hsl(var(--md-primary))` : "3px solid transparent",
                  animationDelay: `${idx * 40}ms`,
                }}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <PlatformBadge platform={comment.platform} />
                    {!comment.read && (
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: "hsl(var(--md-primary))" }}
                      />
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 text-xs flex-shrink-0"
                    style={{ color: "hsl(var(--md-on-surface-variant))" }}
                  >
                    <span>{formatDate(comment.timestamp)}</span>
                    {comment.url && <ExternalLink size={11} />}
                  </div>
                </div>

                <p
                  className="font-semibold text-sm"
                  data-testid={`text-commenter-${comment.id}`}
                  style={{ color: "hsl(var(--md-on-surface))" }}
                >
                  {comment.commenterName ?? "Аноним"}
                </p>
                <p
                  className="text-sm mt-0.5 line-clamp-2"
                  data-testid={`text-comment-${comment.id}`}
                  style={{ color: "hsl(var(--md-on-surface-variant))" }}
                >
                  {comment.text}
                </p>
                <p className="text-[10px] mt-1.5 font-medium" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                  Работа: {comment.itemName}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

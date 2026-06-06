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
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey() });
      },
    },
  });

  const handleCommentTap = (comment: NonNullable<typeof comments>[number]) => {
    if (!comment.read) {
      markRead.mutate({ id: comment.id });
    }
    if (comment.url) {
      window.open(comment.url, "_blank");
    } else {
      toast({ title: "Ссылка на комментарий недоступна", variant: "destructive" });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto pb-20">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
          </div>
        ) : !comments || comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-center px-8">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <MessageSquare size={28} className="text-primary" />
            </div>
            <p className="font-semibold text-foreground mb-1">Комментариев пока нет</p>
            <p className="text-sm text-muted-foreground">Комментарии появятся после публикации работ на платформах</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {comments.map((comment) => (
              <div
                key={comment.id}
                data-testid={`card-comment-${comment.id}`}
                onClick={() => handleCommentTap(comment)}
                className={`bg-card rounded-xl border shadow-sm p-3 cursor-pointer active:scale-[0.99] transition-all
                  ${!comment.read ? "border-primary/40 bg-primary/3" : "border-card-border"}`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <PlatformBadge platform={comment.platform} />
                    {!comment.read && (
                      <span className="w-2 h-2 bg-primary rounded-full inline-block" />
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground flex-shrink-0">
                    <span className="text-[10px]">{formatDate(comment.timestamp)}</span>
                    {comment.url && <ExternalLink size={11} />}
                  </div>
                </div>

                <p className="text-sm font-semibold text-foreground" data-testid={`text-commenter-${comment.id}`}>
                  {comment.commenterName ?? "Неизвестный"}
                </p>
                <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2" data-testid={`text-comment-${comment.id}`}>
                  {comment.text}
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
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

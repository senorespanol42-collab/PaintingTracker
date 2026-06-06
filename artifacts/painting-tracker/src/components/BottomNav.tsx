import { useLocation, Link } from "wouter";
import { Grid2X2, FolderOpen, MessageSquare, Settings } from "lucide-react";
import { useListComments } from "@workspace/api-client-react";

const tabs = [
  { path: "/", label: "Каталог", icon: Grid2X2 },
  { path: "/categories", label: "Категории", icon: FolderOpen },
  { path: "/comments", label: "Комментарии", icon: MessageSquare },
];

export function BottomNav() {
  const [location] = useLocation();
  const { data: comments } = useListComments();
  const unreadCount = comments?.filter((c) => !c.read).length ?? 0;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 safe-bottom">
      <div className="flex items-stretch">
        {tabs.map(({ path, label, icon: Icon }) => {
          const isActive = path === "/" ? location === "/" : location.startsWith(path);
          return (
            <Link
              key={path}
              to={path}
              data-testid={`nav-tab-${label}`}
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 min-h-[56px] transition-colors relative
                ${isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <div className="relative">
                <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} />
                {label === "Комментарии" && unreadCount > 0 && (
                  <span
                    data-testid="unread-badge"
                    className="absolute -top-1.5 -right-2 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 leading-none"
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-medium ${isActive ? "text-primary" : ""}`}>{label}</span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 bg-primary rounded-b-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

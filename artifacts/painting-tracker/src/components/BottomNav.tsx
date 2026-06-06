import { useLocation, Link } from "wouter";
import { Grid2X2, FolderOpen, MessageSquare } from "lucide-react";
import { useListComments } from "@workspace/api-client-react";

const tabs = [
  { path: "/", label: "Каталог",      icon: Grid2X2 },
  { path: "/categories", label: "Категории",  icon: FolderOpen },
  { path: "/comments",   label: "Комментарии", icon: MessageSquare },
];

export function BottomNav() {
  const [location] = useLocation();
  const { data: comments } = useListComments();
  const unreadCount = comments?.filter((c) => !c.read).length ?? 0;

  return (
    <nav
      className="flex-shrink-0 border-t"
      style={{
        background: "hsl(var(--md-surface-2))",
        borderColor: "hsl(var(--md-outline-variant))",
      }}
    >
      <div className="flex items-stretch h-[68px]">
        {tabs.map(({ path, label, icon: Icon }) => {
          const isActive = path === "/" ? location === "/" : location.startsWith(path);
          return (
            <Link
              key={path}
              to={path}
              className="flex-1 flex flex-col items-center justify-center gap-1 relative md-ripple"
              style={{ color: isActive ? "hsl(var(--md-primary))" : "hsl(var(--md-on-surface-variant))" }}
            >
              {/* Indicator pill */}
              <div
                className="relative flex items-center justify-center w-16 h-8 rounded-full transition-all duration-300"
                style={{
                  background: isActive ? "hsl(var(--md-primary-container))" : "transparent",
                  transform: isActive ? "scale(1)" : "scale(0.85)",
                  opacity: isActive ? 1 : 0,
                  position: "absolute",
                  top: "10px",
                  left: "50%",
                  marginLeft: "-32px",
                }}
              />
              <div className="relative z-10 flex items-center justify-center w-16 h-8">
                <div className="relative">
                  <Icon
                    size={24}
                    strokeWidth={isActive ? 2.2 : 1.7}
                    style={{
                      fill: isActive ? "hsl(var(--md-primary-container))" : "none",
                      stroke: isActive ? "hsl(var(--md-primary))" : "hsl(var(--md-on-surface-variant))",
                    }}
                  />
                  {label === "Комментарии" && unreadCount > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 leading-none"
                      style={{ background: "hsl(var(--md-error))" }}
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </div>
              </div>
              <span
                className="text-[11px] font-semibold leading-none z-10 transition-colors duration-200"
                style={{ color: isActive ? "hsl(var(--md-primary))" : "hsl(var(--md-on-surface-variant))" }}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

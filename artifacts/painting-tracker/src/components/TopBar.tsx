import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";

interface TopBarProps {
  title: string;
  onBack?: () => void;
  backPath?: string;
  trailing?: React.ReactNode;
  large?: boolean;
}

export function TopBar({ title, onBack, backPath, trailing, large }: TopBarProps) {
  const [, navigate] = useLocation();

  const handleBack = () => {
    if (onBack) onBack();
    else if (backPath) navigate(backPath);
  };

  return (
    <div
      className="flex-shrink-0"
      style={{ background: "hsl(var(--md-surface-2))" }}
    >
      <div className={`flex items-center gap-1 px-2 ${large ? "h-auto pb-2 pt-4" : "h-14"}`}>
        {(onBack || backPath) && (
          <button
            data-testid="button-back"
            onClick={handleBack}
            className="w-10 h-10 flex items-center justify-center rounded-full md-ripple flex-shrink-0 transition-colors"
            style={{ color: "hsl(var(--md-on-surface-variant))" }}
          >
            <ArrowLeft size={22} />
          </button>
        )}
        <h1
          className={`font-semibold flex-1 truncate ${large ? "text-[28px] font-bold tracking-tight px-3 py-2" : "text-lg px-1"}`}
          style={{ color: "hsl(var(--md-on-surface))" }}
        >
          {title}
        </h1>
        {trailing && <div className="flex items-center gap-1 flex-shrink-0 pr-1">{trailing}</div>}
      </div>
      {/* MD3 divider */}
      <div className="h-px" style={{ background: "hsl(var(--md-outline-variant))" }} />
    </div>
  );
}

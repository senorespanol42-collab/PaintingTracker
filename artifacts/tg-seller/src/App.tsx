import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { AnimatePresence, motion } from "framer-motion";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Catalog from "@/pages/Catalog";
import ItemForm from "@/pages/ItemForm";
import ItemDetail from "@/pages/ItemDetail";
import Categories from "@/pages/Categories";
import Comments from "@/pages/Comments";
import Publish from "@/pages/Publish";
import Settings from "@/pages/Settings";
import { useGetStatsSummary } from "@workspace/api-client-react";
import { LayoutGrid, Package, MessageCircle, Settings2 } from "lucide-react";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

const NAV_ITEMS = [
  { href: "/", label: "Главная", icon: LayoutGrid },
  { href: "/catalog", label: "Каталог", icon: Package },
  { href: "/comments", label: "Отзывы", icon: MessageCircle },
  { href: "/settings", label: "Настройки", icon: Settings2 },
];

function BottomNav() {
  const [loc] = useLocation();
  const { data: stats } = useGetStatsSummary();
  const unread = stats?.unreadComments ?? 0;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-border safe-area-pb">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? loc === "/" : loc.startsWith(href);
          return (
            <Link key={href} href={href}>
              <button
                className={`flex flex-col items-center justify-center gap-1 min-w-[64px] py-2 rounded-2xl transition-all duration-200 relative ${
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="nav-pill"
                    className="absolute inset-0 bg-primary/10 rounded-2xl"
                    transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
                  />
                )}
                <div className="relative">
                  <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
                  {href === "/comments" && unread > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-0.5">
                      {unread > 99 ? "99+" : unread}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] font-medium leading-none ${active ? "font-semibold" : ""}`}>
                  {label}
                </span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

function AnimatedRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="min-h-screen"
    >
      <Component />
    </motion.div>
  );
}

function AppRouter() {
  const [loc] = useLocation();
  const isFormPage = loc.startsWith("/catalog/new") || loc.startsWith("/publish/") || (loc.startsWith("/catalog/") && loc.endsWith("/edit")) || loc.startsWith("/categories");
  return (
    <>
      <AnimatePresence mode="wait">
        <Switch key={loc}>
          <Route path="/" component={() => <AnimatedRoute component={Dashboard} />} />
          <Route path="/catalog" component={() => <AnimatedRoute component={Catalog} />} />
          <Route path="/catalog/new" component={() => <AnimatedRoute component={ItemForm} />} />
          <Route path="/catalog/:id/edit" component={() => <AnimatedRoute component={ItemForm} />} />
          <Route path="/catalog/:id" component={() => <AnimatedRoute component={ItemDetail} />} />
          <Route path="/categories" component={() => <AnimatedRoute component={Categories} />} />
          <Route path="/comments" component={() => <AnimatedRoute component={Comments} />} />
          <Route path="/publish/:id" component={() => <AnimatedRoute component={Publish} />} />
          <Route path="/settings" component={() => <AnimatedRoute component={Settings} />} />
          <Route component={NotFound} />
        </Switch>
      </AnimatePresence>
      {!isFormPage && <BottomNav />}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <div className="bg-background min-h-screen font-sans">
          <AppRouter />
        </div>
        <Toaster />
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;

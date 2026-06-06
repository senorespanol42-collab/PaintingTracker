import { useLocation, Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRef, useLayoutEffect, useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/BottomNav";
import CatalogScreen from "@/pages/CatalogScreen";
import CategoriesScreen from "@/pages/CategoriesScreen";
import CategoryFormScreen from "@/pages/CategoryFormScreen";
import CommentFeedScreen from "@/pages/CommentFeedScreen";
import ItemDetailScreen from "@/pages/ItemDetailScreen";
import AddItemScreen from "@/pages/AddItemScreen";
import EditItemScreen from "@/pages/EditItemScreen";
import PublishScreen from "@/pages/PublishScreen";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

const ROOT_TABS = ["/", "/categories", "/comments"];
function isRootTab(path: string) {
  return ROOT_TABS.some((t) => (t === "/" ? path === "/" : path.startsWith(t)));
}

function AnimatedRoutes() {
  const [location] = useLocation();
  const prevLocation = useRef(location);
  const [animClass, setAnimClass] = useState("");

  useLayoutEffect(() => {
    if (prevLocation.current === location) return;
    const wasRoot = isRootTab(prevLocation.current);
    const isRoot  = isRootTab(location);
    if (wasRoot && !isRoot) {
      setAnimClass("page-enter");
    } else if (!wasRoot && isRoot) {
      setAnimClass("page-back");
    } else {
      setAnimClass("fade-in");
    }
    prevLocation.current = location;
  }, [location]);

  useEffect(() => {
    if (!animClass) return;
    const t = setTimeout(() => setAnimClass(""), 350);
    return () => clearTimeout(t);
  }, [animClass]);

  return (
    <div key={location} className={`flex-1 overflow-hidden flex flex-col ${animClass}`}>
      <Switch>
        <Route path="/"                    component={CatalogScreen} />
        <Route path="/items/new"           component={AddItemScreen} />
        <Route path="/items/:id/edit"      component={EditItemScreen} />
        <Route path="/items/:id/publish"   component={PublishScreen} />
        <Route path="/items/:id"           component={ItemDetailScreen} />
        <Route path="/categories/new"      component={CategoryFormScreen} />
        <Route path="/categories/:id/edit" component={CategoryFormScreen} />
        <Route path="/categories"          component={CategoriesScreen} />
        <Route path="/comments"            component={CommentFeedScreen} />
        <Route                             component={NotFound} />
      </Switch>
    </div>
  );
}

function AppLayout() {
  return (
    <div className="flex flex-col h-screen max-w-[430px] mx-auto overflow-hidden" style={{ background: "hsl(var(--md-background))" }}>
      <AnimatedRoutes />
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppLayout />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

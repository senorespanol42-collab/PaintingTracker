import { Link } from "wouter";
import { motion } from "framer-motion";
import { useGetStatsSummary, useListItems, useListComments } from "@workspace/api-client-react";
import { Package, TrendingUp, CheckCircle2, DollarSign, Eye, Heart, MessageCircle, Plus, ChevronRight } from "lucide-react";
import { ITEM_STATUSES, PLATFORMS, type PlatformKey } from "@/lib/constants";
import { formatPrice, formatDate } from "@/lib/utils";

const statusColors: Record<string, string> = {
  "on-sale": "bg-blue-50 text-blue-700 border-blue-200",
  "sold": "bg-orange-50 text-orange-700 border-orange-200",
  "finished": "bg-green-50 text-green-700 border-green-200",
};

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  delay,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="bg-white rounded-2xl p-4 border border-border shadow-sm"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
        <Icon size={20} />
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </motion.div>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStatsSummary();
  const { data: items } = useListItems({ status: "on-sale" });
  const { data: comments } = useListComments();

  const recentComments = (comments ?? []).filter((c) => !c.read).slice(0, 3);
  const recentItems = (items ?? []).slice(0, 3);

  return (
    <div className="pb-24">
      <div className="bg-gradient-to-br from-primary to-blue-600 pt-12 pb-8 px-4">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <p className="text-blue-100 text-sm font-medium mb-1">Добрый день!</p>
          <h1 className="text-white text-2xl font-bold">АртМаркет</h1>
          <p className="text-blue-100 text-sm mt-1">Ваш личный торговый помощник</p>
        </motion.div>
      </div>

      <div className="px-4 -mt-6 space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label="Всего товаров"
            value={statsLoading ? "—" : stats?.totalItems ?? 0}
            icon={Package}
            color="bg-blue-50 text-blue-600"
            delay={0.05}
          />
          <StatCard
            label="В продаже"
            value={statsLoading ? "—" : stats?.byStatus?.["on-sale"] ?? 0}
            icon={TrendingUp}
            color="bg-indigo-50 text-indigo-600"
            delay={0.1}
          />
          <StatCard
            label="Продано"
            value={statsLoading ? "—" : stats?.byStatus?.["sold"] ?? 0}
            icon={CheckCircle2}
            color="bg-orange-50 text-orange-600"
            delay={0.15}
          />
          <StatCard
            label="Деньги получены"
            value={statsLoading ? "—" : stats?.byStatus?.["finished"] ?? 0}
            icon={DollarSign}
            color="bg-green-50 text-green-600"
            delay={0.2}
          />
        </div>

        {(stats?.totalViews ?? 0) + (stats?.totalLikes ?? 0) > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white rounded-2xl p-4 border border-border shadow-sm flex gap-6"
          >
            <div className="flex items-center gap-2">
              <Eye size={18} className="text-muted-foreground" />
              <div>
                <p className="text-lg font-bold">{stats?.totalViews ?? 0}</p>
                <p className="text-xs text-muted-foreground">Просмотров</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Heart size={18} className="text-red-400" />
              <div>
                <p className="text-lg font-bold">{stats?.totalLikes ?? 0}</p>
                <p className="text-xs text-muted-foreground">Лайков</p>
              </div>
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Link href="/catalog/new">
            <button className="w-full bg-primary text-white rounded-2xl py-4 font-semibold text-base flex items-center justify-center gap-2 shadow-md shadow-primary/25 active:scale-[0.98] transition-transform">
              <Plus size={20} />
              Добавить товар
            </button>
          </Link>
        </motion.div>

        {recentItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-foreground">В продаже сейчас</h2>
              <Link href="/catalog">
                <span className="text-primary text-sm font-medium">Все</span>
              </Link>
            </div>
            <div className="space-y-2.5">
              {recentItems.map((item) => (
                <Link key={item.id} href={`/catalog/${item.id}`}>
                  <div className="bg-white rounded-2xl border border-border p-3.5 flex items-center gap-3 active:scale-[0.99] transition-transform shadow-sm">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
                        <Package size={20} className="text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.categoryName}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-sm text-foreground">{formatPrice(item.price)}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[item.status]}`}>
                        {ITEM_STATUSES[item.status as keyof typeof ITEM_STATUSES]}
                      </span>
                    </div>
                    <ChevronRight size={16} className="text-muted-foreground flex-shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>
        )}

        {recentComments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-foreground">Новые комментарии</h2>
              <Link href="/comments">
                <span className="text-primary text-sm font-medium">Все</span>
              </Link>
            </div>
            <div className="space-y-2.5">
              {recentComments.map((comment) => (
                <div
                  key={comment.id}
                  className="bg-white rounded-2xl border border-border p-3.5 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <MessageCircle size={12} className="text-primary" />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      {PLATFORMS[comment.platform as PlatformKey] ?? comment.platform} · {comment.itemName}
                    </span>
                  </div>
                  <p className="text-sm text-foreground line-clamp-2">{comment.text}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(comment.timestamp)}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {!statsLoading && (stats?.totalItems ?? 0) === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25 }}
            className="text-center py-12"
          >
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Package size={36} className="text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Добавьте первый товар</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto">
              Начните с добавления категории, а затем добавьте свои первые товары
            </p>
            <Link href="/categories">
              <button className="text-primary text-sm font-semibold border border-primary rounded-xl px-5 py-2.5 active:scale-95 transition-transform">
                Создать категорию
              </button>
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}

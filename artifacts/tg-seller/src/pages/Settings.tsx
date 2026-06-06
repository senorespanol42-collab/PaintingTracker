import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Settings2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Save,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ─── platform metadata ───────────────────────────────────────────
const PLATFORMS_META: Record<string, {
  label: string;
  color: string;
  docsUrl: string;
  getTokenUrl: string;
  fields: Array<{ key: string; label: string; placeholder: string; hint?: string; secret?: boolean }>;
}> = {
  telegram: {
    label: "Telegram",
    color: "from-sky-400 to-sky-500",
    docsUrl: "https://core.telegram.org/bots#how-do-i-create-a-bot",
    getTokenUrl: "https://t.me/botfather",
    fields: [
      { key: "bot_token", label: "Bot Token", placeholder: "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11", hint: "Получить у @BotFather → /newbot", secret: true },
      { key: "channel_id", label: "Channel ID", placeholder: "@mychannel или -1001234567890", hint: "Username канала или числовой ID (добавьте бота администратором)" },
    ],
  },
  vk: {
    label: "ВКонтакте",
    color: "from-blue-500 to-blue-600",
    docsUrl: "https://dev.vk.com/api/access-token/getting-started",
    getTokenUrl: "https://vk.com/dev",
    fields: [
      { key: "access_token", label: "Сервисный ключ", placeholder: "vk1.a.xxxx...", hint: "vk.com/dev → Ваши приложения → Сервисный ключ", secret: true },
      { key: "group_id", label: "ID группы", placeholder: "123456789", hint: "Числовой ID группы (без минуса)" },
    ],
  },
  avito: {
    label: "Avito",
    color: "from-yellow-400 to-yellow-500",
    docsUrl: "https://developers.avito.ru/api-catalog/auth/documentation",
    getTokenUrl: "https://avito.ru/profile/api",
    fields: [
      { key: "client_id", label: "Client ID", placeholder: "xxxxxxxxxxxx", hint: "avito.ru/profile/api → Ваши приложения" },
      { key: "client_secret", label: "Client Secret", placeholder: "xxxxxxxxxxxx", secret: true },
      { key: "user_id", label: "User ID", placeholder: "123456789", hint: "Числовой ID вашего аккаунта Avito" },
    ],
  },
  artmajeur: {
    label: "ArtMajeur",
    color: "from-purple-500 to-purple-600",
    docsUrl: "https://www.artmajeur.com/fr/artistes/informations/api",
    getTokenUrl: "https://www.artmajeur.com/account/settings/api",
    fields: [
      { key: "username", label: "Логин", placeholder: "yourname", hint: "Ваш username на ArtMajeur" },
      { key: "api_key", label: "API Key", placeholder: "xxxxxxxxxxxx", hint: "artmajeur.com → Настройки → API", secret: true },
      { key: "artist_id", label: "Artist ID", placeholder: "123456", hint: "Числовой ID из URL вашего профиля" },
    ],
  },
  instagram: {
    label: "Instagram",
    color: "from-purple-500 to-pink-500",
    docsUrl: "https://developers.facebook.com/docs/instagram-api/getting-started",
    getTokenUrl: "https://developers.facebook.com/tools/explorer/",
    fields: [
      { key: "access_token", label: "Access Token", placeholder: "EAAxxxxxxx...", hint: "Долгосрочный токен бизнес-аккаунта Instagram", secret: true },
      { key: "user_id", label: "Instagram User ID", placeholder: "17841400000000000", hint: "GET /me?fields=id в Graph API Explorer" },
    ],
  },
  facebook: {
    label: "Facebook",
    color: "from-indigo-500 to-indigo-600",
    docsUrl: "https://developers.facebook.com/docs/pages/access-tokens",
    getTokenUrl: "https://developers.facebook.com/tools/explorer/",
    fields: [
      { key: "page_access_token", label: "Page Access Token", placeholder: "EAAxxxxxxx...", hint: "Токен доступа к странице Facebook", secret: true },
      { key: "page_id", label: "Page ID", placeholder: "123456789", hint: "Числовой ID вашей страницы Facebook" },
    ],
  },
};

const PLATFORM_ORDER = ["telegram", "vk", "avito", "artmajeur", "instagram", "facebook"];

// ─── types ───────────────────────────────────────────────────────
interface PlatformSetting {
  platform: string;
  configured: boolean;
  missing: string[];
  credentials: Record<string, string>;
}

// ─── API helpers ─────────────────────────────────────────────────
async function fetchSettings(): Promise<PlatformSetting[]> {
  const r = await fetch("/api/platform-settings");
  if (!r.ok) throw new Error("Failed to fetch settings");
  return r.json();
}

async function saveSettings(platform: string, credentials: Record<string, string>): Promise<PlatformSetting> {
  const r = await fetch(`/api/platform-settings/${platform}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  if (!r.ok) throw new Error("Failed to save settings");
  return r.json();
}

async function deleteSettings(platform: string): Promise<void> {
  await fetch(`/api/platform-settings/${platform}`, { method: "DELETE" });
}

async function testConnection(platform: string): Promise<{ ok: boolean; info: string | null; error: string | null }> {
  const r = await fetch(`/api/platform-settings/${platform}/test`, { method: "POST" });
  if (!r.ok) throw new Error("Server error");
  return r.json();
}

// ─── PlatformCard ────────────────────────────────────────────────
function PlatformCard({ setting }: { setting: PlatformSetting }) {
  const meta = PLATFORMS_META[setting.platform];
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [testResult, setTestResult] = useState<{ ok: boolean; info: string | null; error: string | null } | null>(null);

  const saveMutation = useMutation({
    mutationFn: (creds: Record<string, string>) => saveSettings(setting.platform, creds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-settings"] });
      queryClient.invalidateQueries({ queryKey: ["platform-status"] });
      setTestResult(null);
      toast({ description: `${meta.label} сохранено` });
    },
    onError: () => toast({ description: "Ошибка при сохранении", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteSettings(setting.platform),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-settings"] });
      queryClient.invalidateQueries({ queryKey: ["platform-status"] });
      setValues({});
      setTestResult(null);
      toast({ description: `Данные ${meta.label} удалены` });
    },
  });

  const testMutation = useMutation({
    mutationFn: () => testConnection(setting.platform),
    onSuccess: (data) => {
      setTestResult(data);
    },
    onError: () => setTestResult({ ok: false, info: null, error: "Ошибка сервера при проверке" }),
  });

  const handleOpen = () => {
    if (!open) {
      const initial: Record<string, string> = {};
      meta.fields.forEach((f) => {
        initial[f.key] = setting.credentials[f.key] ?? "";
      });
      setValues(initial);
      setTestResult(null);
    }
    setOpen((v) => !v);
  };

  const handleSave = () => {
    saveMutation.mutate(values);
  };

  const handleDelete = () => {
    if (!confirm(`Удалить все ключи для ${meta.label}?`)) return;
    deleteMutation.mutate();
  };

  return (
    <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
      <button
        onClick={handleOpen}
        className="w-full flex items-center gap-3 p-4 text-left active:bg-secondary/50 transition-colors"
      >
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 ${meta.color}`}>
          <span className="text-white font-bold text-base">{meta.label.charAt(0)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{meta.label}</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              setting.configured
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}>
              {setting.configured ? "Настроено" : `Не настроено`}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {setting.configured
              ? `${meta.fields.length} из ${meta.fields.length} полей заполнены`
              : `Нужно заполнить: ${setting.missing.length} ${setting.missing.length === 1 ? "поле" : "поля"}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {setting.configured
            ? <CheckCircle2 size={16} className="text-green-500 flex-shrink-0" />
            : <AlertCircle size={16} className="text-amber-400 flex-shrink-0" />}
          {open ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 border-t border-border space-y-4 pt-4">
              {/* Links */}
              <div className="flex gap-2">
                <a
                  href={meta.getTokenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/8 px-3 py-1.5 rounded-xl active:scale-95 transition-transform"
                >
                  <ExternalLink size={11} />
                  Получить ключи
                </a>
                <a
                  href={meta.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground bg-secondary px-3 py-1.5 rounded-xl active:scale-95 transition-transform"
                >
                  <ExternalLink size={11} />
                  Документация
                </a>
              </div>

              {/* Fields */}
              <div className="space-y-3">
                {meta.fields.map((field) => {
                  const isRevealed = revealed[field.key];
                  const isSecret = field.secret;
                  const val = values[field.key] ?? "";
                  const isMasked = val.includes("••");

                  return (
                    <div key={field.key}>
                      <label className="text-xs font-semibold text-foreground mb-1.5 block">
                        {field.label}
                        {isSecret && <span className="text-muted-foreground font-normal ml-1">(секрет)</span>}
                      </label>
                      <div className="relative">
                        <input
                          type={isSecret && !isRevealed ? "password" : "text"}
                          value={val}
                          onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          onFocus={() => {
                            if (isMasked) setValues((prev) => ({ ...prev, [field.key]: "" }));
                          }}
                          placeholder={field.placeholder}
                          className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:ring-2 focus:ring-primary/30 transition-all pr-10 font-mono"
                        />
                        {isSecret && (
                          <button
                            type="button"
                            onClick={() => setRevealed((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground active:scale-90 transition-transform"
                          >
                            {isRevealed ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        )}
                      </div>
                      {field.hint && (
                        <p className="text-[11px] text-muted-foreground mt-1">{field.hint}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Test result banner */}
              <AnimatePresence>
                {testResult && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -6, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className={`rounded-xl px-3 py-2.5 flex items-start gap-2 ${
                      testResult.ok
                        ? "bg-green-50 border border-green-200"
                        : "bg-red-50 border border-red-200"
                    }`}
                  >
                    {testResult.ok
                      ? <Wifi size={15} className="text-green-600 flex-shrink-0 mt-0.5" />
                      : <WifiOff size={15} className="text-red-500 flex-shrink-0 mt-0.5" />}
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-semibold ${testResult.ok ? "text-green-800" : "text-red-700"}`}>
                        {testResult.ok ? "Соединение установлено" : "Ошибка соединения"}
                      </p>
                      <p className={`text-xs mt-0.5 break-words ${testResult.ok ? "text-green-700" : "text-red-600"}`}>
                        {testResult.ok ? testResult.info : testResult.error}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={handleSave}
                  disabled={saveMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3 text-sm font-semibold active:scale-[0.98] transition-transform disabled:opacity-60"
                >
                  {saveMutation.isPending ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  Сохранить
                </button>
                {setting.configured && (
                  <button
                    onClick={() => testMutation.mutate()}
                    disabled={testMutation.isPending}
                    title="Проверить соединение"
                    className={`w-11 h-11 flex items-center justify-center rounded-xl active:scale-90 transition-all disabled:opacity-60 ${
                      testResult === null
                        ? "bg-secondary text-muted-foreground"
                        : testResult.ok
                          ? "bg-green-100 text-green-600"
                          : "bg-red-50 text-red-500"
                    }`}
                  >
                    {testMutation.isPending
                      ? <Loader2 size={15} className="animate-spin" />
                      : testResult?.ok
                        ? <Wifi size={15} />
                        : testResult?.ok === false
                          ? <WifiOff size={15} />
                          : <Wifi size={15} />}
                  </button>
                )}
                {setting.configured && (
                  <button
                    onClick={handleDelete}
                    disabled={deleteMutation.isPending}
                    title="Удалить ключи"
                    className="w-11 h-11 flex items-center justify-center bg-red-50 text-red-500 rounded-xl active:scale-90 transition-transform disabled:opacity-60"
                  >
                    {deleteMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────
export default function Settings() {
  const { data: settings, isLoading } = useQuery<PlatformSetting[]>({
    queryKey: ["platform-settings"],
    queryFn: fetchSettings,
    staleTime: 30_000,
  });

  const configured = settings?.filter((s) => s.configured).length ?? 0;
  const total = PLATFORM_ORDER.length;

  const ordered = PLATFORM_ORDER.map((p) =>
    settings?.find((s) => s.platform === p) ?? {
      platform: p,
      configured: false,
      missing: PLATFORMS_META[p]?.fields.map((f) => f.key) ?? [],
      credentials: {},
    }
  );

  return (
    <div className="pb-24">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md pt-12 pb-3 px-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Settings2 size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">Настройки платформ</h1>
            <p className="text-xs text-muted-foreground">
              {isLoading ? "Загрузка..." : `${configured} из ${total} платформ настроено`}
            </p>
          </div>
        </div>
      </div>

      {/* Manager-only warning */}
      <div className="px-4 mb-3">
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
          <AlertCircle size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-800">Раздел для менеджера</p>
            <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
              Здесь хранятся ключи доступа к платформам для публикации работ.
              Художнику этот раздел не нужен — он предназначен только для администратора магазина.
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 space-y-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-border h-[72px] animate-pulse" />
          ))
        ) : (
          ordered.map((setting, i) => (
            <motion.div
              key={setting.platform}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <PlatformCard setting={setting} />
            </motion.div>
          ))
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-secondary/50 rounded-2xl p-4 text-center"
        >
          <p className="text-xs text-muted-foreground">
            Ключи хранятся в базе данных приложения.{" "}
            Значения секретных полей маскируются при отображении.
          </p>
        </motion.div>
      </div>
    </div>
  );
}

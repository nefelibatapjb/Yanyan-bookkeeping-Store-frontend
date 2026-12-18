import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TransactionModal } from "./TransactionModal";
import { useTheme } from "next-themes";
import {
  Moon,
  Sun,
  LayoutDashboard,
  List,
  Target,
  RefreshCw,
  WalletCards,
  Tags,
  UserCircle,
  IdCardLanyard,
  BookOpen,
  Users,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import LedgerSwitchingOverlay from "./LedgerSwitchingOverlay";
// import LedgerMembersModal from "./LedgerMembersModal";

export default function Layout({
  children,
  onRefresh,
}: {
  children: React.ReactNode;
  onRefresh?: () => void;
}) {
  const nickname = useAuthStore((state) => state.nickname);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();

  const {
    currentLedgerId,
    ledgers,
    setLedgers,
    setCurrentLedger,
    setSwitchingLedger,
  } = useAuthStore();

  useEffect(() => {
    // 登录后自动加载账本列表
    apiFetch<any[]>("/ledgers")
      .then((data) => {
        setLedgers(data);
      })
      .catch((err: any) => {
        toast.error(err.message);
      });
  }, []);

  const handleLedgerChange = (val: string) => {
    const newId = Number(val);
    if (newId === currentLedgerId) return;

    setSwitchingLedger(true);
    setCurrentLedger(newId);

    // 通知当前页面重新拉取数据
    // 这里为了确保所有子页面都能响应，我们直接利用 onRefresh 如果传了的话
    // 更好的方式是派发自定义事件
    window.dispatchEvent(new CustomEvent("ledger-changed"));
  };

  const executeLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { name: "仪表盘", path: "/", icon: LayoutDashboard },
    { name: "个人中心", path: "/profile", icon: UserCircle },
    { name: "流水明细", path: "/transactions", icon: List },
    { name: "预算管理", path: "/budgets", icon: Target },
    { name: "周期记账", path: "/recurring", icon: RefreshCw },
    { name: "资产账户", path: "/accounts", icon: WalletCards },
    { name: "分类管理", path: "/categories", icon: Tags },
  ];

  return (
    <div className="flex h-screen overflow-hidden text-foreground">
      {/* 侧边栏：完全独立的悬浮卡片 */}
      <aside className="w-64 glass-card m-4 rounded-[2rem] flex flex-col hidden md:flex relative z-20">
        <div className="h-20 flex items-center px-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-primary">
            💰 记个账
          </h1>
        </div>

        <nav className="flex-1 p-4 space-y-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} className="block relative">
                {isActive && (
                  <motion.div
                    layoutId="nav-pill"
                    className="absolute inset-0 bg-primary/15 rounded-2xl"
                    transition={{
                      type: "spring" as const,
                      stiffness: 300,
                      damping: 25,
                    }}
                  />
                )}
                <div
                  className={cn(
                    "flex items-center space-x-3 px-5 py-3.5 rounded-2xl relative z-10 transition-colors",
                    isActive
                      ? "text-primary font-bold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn("h-5 w-5", isActive && "fill-primary/20")}
                  />
                  <span>{item.name}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4">
          <TransactionModal onSuccess={onRefresh || (() => {})} />
        </div>
      </aside>

      {/* 右侧主体 */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-20 flex items-center justify-between px-8 relative z-10">
          <div className="text-lg font-medium text-muted-foreground">
            你好，<span className="text-foreground font-bold">{nickname}</span>{" "}
            ✨
          </div>

          <div className="flex items-center space-x-3">
            <div className="relative">
              <Select
                value={currentLedgerId?.toString() || ""}
                onValueChange={(val) => handleLedgerChange(val || "")}
              >
                <SelectTrigger className="w-[220px] rounded-full bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/40 shadow-sm hover:shadow-md transition-all px-4 h-10">
                  <div className="flex items-center space-x-2 truncate w-full">
                    {ledgers.find((l) => l.id === currentLedgerId)?.type ===
                    "personal" ? (
                      <BookOpen className="h-4 w-4 text-primary shrink-0" />
                    ) : (
                      <Users className="h-4 w-4 text-pink-500 shrink-0" />
                    )}
                    <SelectValue
                      placeholder="选择账本"
                      className="truncate font-medium"
                    >
                      {ledgers.find((l) => l.id === currentLedgerId)?.name ||
                        "账本"}
                    </SelectValue>
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-2xl glass-card border-white/20 p-2 min-w-[220px]">
                  {ledgers.map((l) => (
                    <SelectItem
                      key={l.id}
                      value={l.id.toString()}
                      className="rounded-xl cursor-pointer pr-2"
                    >
                      <div className="flex items-center space-x-2 whitespace-nowrap">
                        {l.type === "personal" ? (
                          <BookOpen className="h-4 w-4 text-primary shrink-0" />
                        ) : (
                          <Users className="h-4 w-4 text-pink-500 shrink-0" />
                        )}
                        <span className="flex-1">{l.name}</span>
                        {l.role === "owner" && (
                          <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full shrink-0">
                            主
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* <LedgerMembersModal /> */}
            <Button
              variant="secondary"
              size="icon"
              className="rounded-full w-10 h-10 bg-background/50 backdrop-blur border border-white/10 hover:bg-background/80 hover:rotate-360 hover:scale-125 text-fuchsia-500 dark:text-[rgb(24_187_9)] transition-all"
              onClick={() => {
                navigate("/profile");
              }}
            >
              <IdCardLanyard className="h-5 w-5 rotate-0 scale-100 transition-all" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full w-10 h-10 bg-background/50 backdrop-blur border border-white/10 hover:bg-background/80"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>

            <AlertDialog>
              <AlertDialogTrigger
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "rounded-full border-white/10 bg-background/50 backdrop-blur",
                )}
              >
                退出
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>确认退出？</AlertDialogTitle>
                  <AlertDialogDescription>
                    下次需要重新登录哦。
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">
                    取消
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={executeLogout}
                    className="rounded-xl bg-rose-500 hover:bg-rose-600 text-white"
                  >
                    退出
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8 pt-0 scrollbar-hide">
          <div className="max-w-5xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      <LedgerSwitchingOverlay />
    </div>
  );
}

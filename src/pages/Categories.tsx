import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { toast } from "@/lib/toast";
import {
  PlusIcon,
  Trash2Icon,
  Coffee,
  ShoppingBag,
  Car,
  Home,
  Smile,
  HeartPulse,
  Banknote,
  TrendingUp,
  Coins,
  Sparkles,
  Loader2,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";

// 动效变体
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, scale: 0.8, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 200, damping: 15 },
  },
};

// 随机映射一些可爱的图标（根据名字匹配）
const getCategoryIcon = (name: string) => {
  if (name.includes("餐") || name.includes("吃") || name.includes("咖"))
    return Coffee;
  if (name.includes("购") || name.includes("买")) return ShoppingBag;
  if (name.includes("交") || name.includes("车")) return Car;
  if (name.includes("住") || name.includes("房")) return Home;
  if (name.includes("娱") || name.includes("玩")) return Smile;
  if (name.includes("医") || name.includes("药")) return HeartPulse;
  if (name.includes("工") || name.includes("薪")) return Banknote;
  if (name.includes("理") || name.includes("投")) return TrendingUp;
  if (name.includes("调") || name.includes("余")) return Coins;
  return Sparkles;
};

export default function Categories() {
  const [categories, setCategories] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"expense" | "income">("expense");
  const permissions = useAuthStore((state) => state.permissions);

  const [name, setName] = useState("");
  const [type, setType] = useState<"expense" | "income">("expense");

  const [submitting, setSubmitting] = useState(false);

  const hasManagePerm = permissions.includes("category:manage");

  const loadData = () => {
    setLoading(true);
    apiFetch<any[]>("/categories")
      .then((res) => setCategories(res))
      .catch((err) => toast.error(err.message))
      .finally(() => {setLoading(false); useAuthStore.getState().setSwitchingLedger(false)});
  };

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("ledger-changed", handler);
    return () => window.removeEventListener("ledger-changed", handler);
  }, []);

  const handleCreate = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/categories", {
        method: "POST",
        body: JSON.stringify({ name, type, sort_order: 0 }),
      });
      toast.success("贴纸添加成功");
      setOpen(false);
      setName("");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setSubmitting(true);
    try {
      await apiFetch(`/categories/${id}`, { method: "DELETE" });
      toast.success("分类已移除");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCategories = categories.filter((c) => c.type === activeTab);

  return (
    <Layout onRefresh={loadData}>
      {/* 背景极光光晕 */}
      <div className="absolute top-20 left-1/4 w-screen h-screen bg-pink-300/20 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-purple-300/20 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="space-y-8 pb-10 max-w-5xl mx-auto relative z-10">
        {/* 顶部标题区 */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center space-y-4 md:space-y-0">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
              我的分类
            </h2>
            <p className="text-slate-500 mt-1 text-sm">
              像整理手账一样，给你的每一笔花销贴上专属标签吧 ✨
            </p>
          </div>

          {/* 自定义的胶囊滑动切换器 */}
          <div className="flex bg-white/40 dark:bg-black/20 backdrop-blur-md p-1.5 rounded-full border border-white/20 shadow-sm relative">
            <button
              onClick={() => setActiveTab("expense")}
              className={cn(
                "relative px-6 py-2 rounded-full text-sm font-bold transition-colors z-10",
                activeTab === "expense"
                  ? "text-rose-500"
                  : "text-slate-500 hover:text-slate-700",
              )}
            >
              {activeTab === "expense" && (
                <motion.div
                  layoutId="tab-pill"
                  className="absolute inset-0 bg-rose-100 dark:bg-rose-900/30 rounded-full -z-10"
                  transition={{
                    type: "spring" as const,
                    bounce: 0.2,
                    duration: 0.6,
                  }}
                />
              )}
              支出分类
            </button>
            <button
              onClick={() => setActiveTab("income")}
              className={cn(
                "relative px-6 py-2 rounded-full text-sm font-bold transition-colors z-10",
                activeTab === "income"
                  ? "text-emerald-500"
                  : "text-slate-500 hover:text-slate-700",
              )}
            >
              {activeTab === "income" && (
                <motion.div
                  layoutId="tab-pill"
                  className="absolute inset-0 bg-emerald-100 dark:bg-emerald-900/30 rounded-full -z-10"
                  transition={{
                    type: "spring" as const,
                    bounce: 0.2,
                    duration: 0.6,
                  }}
                />
              )}
              收入分类
            </button>
          </div>
        </div>

        {/* 分类贴纸矩阵 */}
        {loading ? (
          <div className="text-center py-20 text-muted-foreground animate-pulse">
            正在整理收纳盒...
          </div>
        ) : (
          <motion.div
            key={activeTab}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6"
          >
            {filteredCategories.map((cat) => {
              const Icon = getCategoryIcon(cat.name);
              const isExpense = cat.type === "expense";
              return (
                <motion.div
                  key={cat.id}
                  variants={itemVariants}
                  className="relative group"
                >
                  <div
                    className={cn(
                      "aspect-square rounded-[2rem] flex flex-col items-center justify-center relative overflow-hidden transition-all duration-300",
                      "bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/40 dark:border-white/10",
                      "shadow-[0_8px_20px_rgb(0,0,0,0.02)] hover:shadow-[0_8px_25px_rgb(0,0,0,0.06)] hover:-translate-y-1",
                      isExpense
                        ? "hover:border-rose-200"
                        : "hover:border-emerald-200",
                    )}
                  >
                    {/* 装饰性背景 */}
                    <div
                      className={cn(
                        "absolute -bottom-6 -right-6 w-20 h-20 rounded-full opacity-10 blur-xl",
                        isExpense ? "bg-rose-500" : "bg-emerald-500",
                      )}
                    />

                    <div
                      className={cn(
                        "p-3.5 rounded-2xl mb-3 shadow-sm",
                        isExpense
                          ? "bg-rose-50 text-rose-500"
                          : "bg-emerald-50 text-emerald-500",
                      )}
                    >
                      <Icon className="h-7 w-7" strokeWidth={2.5} />
                    </div>
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-sm">
                      {cat.name}
                    </span>
                  </div>

                  {/* 悬浮删除按钮（右上角） */}
                  {hasManagePerm && cat.name !== "余额调整" && (
                    <AlertDialog>
                      <AlertDialogTrigger className="absolute -top-2 -right-2 bg-white dark:bg-slate-800 rounded-full p-2 shadow-md text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100 z-20">
                        <Trash2Icon className="h-3.5 w-3.5" />
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-3xl glass-card border-none">
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            要撕掉这张贴纸吗？
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            删除后，如果这个分类下有记账流水，系统会保护数据拒绝删除。
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="rounded-xl">
                            保留
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(cat.id)}
                            disabled={submitting}
                            className="rounded-xl bg-rose-500 hover:bg-rose-600 text-white"
                          >
                            {submitting ? "处理中" : "撕掉"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </motion.div>
              );
            })}

            {/* 新建贴纸按钮 */}
            {hasManagePerm && (
              <motion.div variants={itemVariants}>
                <Dialog
                  open={open}
                  onOpenChange={(val) => {
                    if (submitting) return;
                    setOpen(val);
                  }}
                >
                  <DialogTrigger className="w-full aspect-square rounded-[2rem] border-2 border-dashed border-slate-300 dark:border-slate-600 flex flex-col items-center justify-center text-slate-400 hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all">
                    <PlusIcon className="h-8 w-8 mb-2" />
                    <span className="font-medium text-sm">添加新贴纸</span>
                  </DialogTrigger>
                  <DialogContent className="rounded-3xl glass-card border-none sm:max-w-[400px]">
                    <DialogHeader>
                      <DialogTitle>制作新贴纸</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreate} className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label>分类名称</Label>
                        <Input
                          placeholder="如：奶茶、小宠物"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                          className="rounded-xl bg-background/50 border-white/20"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>贴纸类型</Label>
                        <Select
                          value={type}
                          onValueChange={(val: any) => setType(val)}
                        >
                          <SelectTrigger className="rounded-xl bg-background/50 border-white/20">
                            <SelectValue placeholder="选择类型">
                              {type === "expense" ? "支出" : "收入"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            <SelectItem value="expense">支出 (粉色)</SelectItem>
                            <SelectItem value="income">收入 (绿色)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-xl mt-6 shadow-lg shadow-primary/20"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                            保存中...
                          </>
                        ) : (
                          "保存贴纸"
                        )}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </Layout>
  );
}

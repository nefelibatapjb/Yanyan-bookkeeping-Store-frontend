import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import Layout from "@/components/Layout";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  PlusIcon,
  Trash2Icon,
  TargetIcon,
  AlertCircleIcon,
  CalendarDays,
  Loader2,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/store/auth";

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, type: "spring" as const, stiffness: 100 },
  }),
};

export default function Budgets() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [periodType, setPeriodType] = useState<"monthly" | "yearly">("monthly");

  const now = new Date();
  const [startDate, setStartDate] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0],
  );
  const [endDate, setEndDate] = useState(
    new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .split("T")[0],
  );

  const [showOverlapConfirm, setShowOverlapConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false); // 新增防重复提交的 loading 状态

  // 监听按月/按年切换，自动重置日期
  useEffect(() => {
    const n = new Date();
    if (periodType === "monthly") {
      setStartDate(
        new Date(n.getFullYear(), n.getMonth(), 1).toISOString().split("T")[0],
      );
      setEndDate(
        new Date(n.getFullYear(), n.getMonth() + 1, 0)
          .toISOString()
          .split("T")[0],
      );
    } else {
      setStartDate(new Date(n.getFullYear(), 0, 1).toISOString().split("T")[0]);
      setEndDate(new Date(n.getFullYear(), 11, 31).toISOString().split("T")[0]);
    }
  }, [periodType]);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      apiFetch<any[]>("/budgets"),
      apiFetch<any[]>("/categories?type=expense"),
    ])
      .then(([budgetsData, catsData]) => {
        setBudgets(budgetsData);
        setCategories(catsData);
        if (catsData.length > 0 && !categoryId)
          setCategoryId(catsData[0].id.toString());
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        setLoading(false);
        useAuthStore.getState().setSwitchingLedger(false);
      });
  };

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("ledger-changed", handler);
    return () => window.removeEventListener("ledger-changed", handler);
  }, []);

  // 重置表单
  const resetForm = () => {
    setAmount("");
    setPeriodType("monthly");
  };

  const handleCreateSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      category_id: Number(categoryId),
      amount: Math.round(Number(amount) * 100),
      period: periodType, // 按月或按年
      start_date: startDate,
      end_date: endDate,
    };

    try {
      await apiFetch("/budgets", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setOpen(false);
      resetForm();
      toast.success("预算设置成功");
      loadData();
    } catch (err: any) {
      if (err.message.includes("该时间段内已有")) {
        setShowOverlapConfirm(true);
      } else {
        toast.error(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOverlapConfirm = async () => {
    setSubmitting(true);
    const existing = budgets.find(
      (b) =>
        b.category_id === Number(categoryId) &&
        b.start_date <= endDate &&
        b.end_date >= startDate,
    );
    if (existing) {
      await apiFetch(`/budgets/${existing.id}`, { method: "DELETE" });
    }
    try {
      await apiFetch("/budgets", {
        method: "POST",
        body: JSON.stringify({
          category_id: Number(categoryId),
          amount: Math.round(Number(amount) * 100),
          period: periodType,
          start_date: startDate,
          end_date: endDate,
        }),
      });
      setShowOverlapConfirm(false);
      setOpen(false);
      resetForm();
      loadData();
    } catch (err: any) {
      toast.error(err.message);
      setShowOverlapConfirm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setSubmitting(true);
    try {
      await apiFetch(`/budgets/${id}`, { method: "DELETE" });
      toast.success(`预算已删除`);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatMoney = (fen: number) => (fen / 100).toFixed(2);

  return (
    <Layout onRefresh={loadData}>
      <div className="space-y-6 pb-10">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-extrabold tracking-tight">预算管理</h2>

          <Dialog
            open={open}
            onOpenChange={(val) => {
              if (submitting) return; // 阻止 loading 时关闭弹窗
              setOpen(val);
              if (!val) resetForm();
            }}
          >
            <DialogTrigger
              className={cn(
                buttonVariants(),
                "rounded-full shadow-lg shadow-primary/25",
              )}
            >
              <PlusIcon className="h-4 w-4 mr-2" /> 新建预算
            </DialogTrigger>
            <DialogContent className="rounded-3xl glass-card border-none sm:max-w-[400px]">
              <DialogHeader>
                <DialogTitle>设定分类预算</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>选择分类</Label>
                  <Select
                    value={categoryId}
                    onValueChange={(val) => setCategoryId(val || "")}
                  >
                    <SelectTrigger className="rounded-xl bg-background/50">
                      <SelectValue placeholder="选择分类">
                        {
                          categories.find((c) => c.id.toString() === categoryId)
                            ?.name
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id.toString()}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>预算周期</Label>
                  <div className="flex bg-muted/50 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setPeriodType("monthly")}
                      className={cn(
                        "flex-1 py-1.5 text-sm rounded-lg transition-all",
                        periodType === "monthly"
                          ? "bg-background shadow-sm font-bold"
                          : "text-muted-foreground",
                      )}
                    >
                      按月
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriodType("yearly")}
                      className={cn(
                        "flex-1 py-1.5 text-sm rounded-lg transition-all",
                        periodType === "yearly"
                          ? "bg-background shadow-sm font-bold"
                          : "text-muted-foreground",
                      )}
                    >
                      按年
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>开始日期</Label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                      className="rounded-xl bg-background/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>结束日期</Label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                      className="rounded-xl bg-background/50"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>预算金额 (元)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="1000.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="rounded-xl bg-background/50"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full rounded-xl mt-4"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                      保存中...
                    </>
                  ) : (
                    "保存预算"
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <AlertDialog
            open={showOverlapConfirm}
            onOpenChange={(val) => {
              if (submitting) return;
              setShowOverlapConfirm(val);
            }}
          >
            <AlertDialogContent className="rounded-3xl">
              <AlertDialogHeader>
                <AlertDialogTitle>发现重叠的预算</AlertDialogTitle>
                <AlertDialogDescription>
                  该分类在这个时间段已经存在预算了，是否覆盖原来的预算金额？
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  onClick={() => setShowOverlapConfirm(false)}
                  className="rounded-xl"
                >
                  取消
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleOverlapConfirm}
                  disabled={submitting}
                  className="rounded-xl"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                      覆盖中...
                    </>
                  ) : (
                    "确认覆盖"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {loading ? (
          <div className="text-center text-muted-foreground py-10">
            加载中...
          </div>
        ) : budgets.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 flex flex-col items-center justify-center text-muted-foreground">
            <TargetIcon className="h-16 w-16 mb-4 opacity-20" />
            <p>还没有设定任何预算哦</p>
            <p className="text-sm mt-1">设定预算，帮你管住手，攒下小金库~</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {budgets.map((b, i) => {
              const percent =
                b.budget_amount > 0
                  ? (b.spent_amount / b.budget_amount) * 100
                  : 0;
              const isDanger = percent >= 100;
              return (
                <motion.div
                  key={b.id}
                  custom={i}
                  initial="hidden"
                  animate="visible"
                  variants={cardVariants}
                >
                  <Card className="glass-card rounded-3xl border-white/10 relative overflow-hidden group">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">
                            {b.category_name}
                          </CardTitle>
                          {/* 关键：显示日期范围 */}
                          <div className="flex items-center text-xs text-muted-foreground mt-1">
                            <CalendarDays className="h-3 w-3 mr-1" />
                            {b.start_date} 至 {b.end_date || "长期"}
                          </div>
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger className="text-muted-foreground hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all p-1">
                            <Trash2Icon className="h-4 w-4" />
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-3xl">
                            <AlertDialogHeader>
                              <AlertDialogTitle>删除预算？</AlertDialogTitle>
                              <AlertDialogDescription>
                                删除该预算规则不会影响已生成的流水记录。
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="rounded-xl">
                                取消
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(b.id)}
                                disabled={submitting}
                                className="rounded-xl bg-rose-500 hover:bg-rose-600 text-white"
                              >
                                {submitting ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                                    删除中...
                                  </>
                                ) : (
                                  "确认删除"
                                )}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-3">
                      <div className="flex justify-between items-end">
                        <div className="text-2xl font-bold">
                          ¥ {formatMoney(b.spent_amount)}
                        </div>
                        <div className="text-sm text-muted-foreground mb-1">
                          / ¥ {formatMoney(b.budget_amount)}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="h-3 w-full bg-secondary/50 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${isDanger ? "bg-rose-500" : "bg-primary"}`}
                            style={{ width: `${Math.min(percent, 100)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>已使用 {percent.toFixed(1)}%</span>
                          {isDanger ? (
                            <span className="text-rose-500 flex items-center">
                              <AlertCircleIcon className="h-3 w-3 mr-1" /> 超支
                              ¥{formatMoney(b.spent_amount - b.budget_amount)}
                            </span>
                          ) : (
                            <span>
                              剩余 ¥
                              {formatMoney(b.budget_amount - b.spent_amount)}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}

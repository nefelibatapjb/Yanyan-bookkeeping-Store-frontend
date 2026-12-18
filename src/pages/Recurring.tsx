import Layout from "@/components/Layout";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  CheckIcon,
  Loader2,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import { useEffect, useState } from "react";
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

export default function Recurring() {
  const [rules, setRules] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [nextTriggerAt, setNextTriggerAt] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);

    Promise.all([
      apiFetch<any[]>("/recurring-rules"),
      apiFetch<any[]>("/pending-transactions"),
      apiFetch<any[]>("/accounts"),
      apiFetch<any[]>("/categories?type=expense"),
    ])
      .then(([rulesData, pendingData, accData, catData]) => {
        setRules(rulesData);
        setPending(pendingData);
        setAccounts(accData);
        setCategories(catData);
        if (accData.length > 0 && !accountId)
          setAccountId(accData[0].id.toString());
        if (catData.length > 0 && !categoryId)
          setCategoryId(catData[0].id.toString());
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

  const handleCreate = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/recurring-rules", {
        method: "POST",
        body: JSON.stringify({
          account_id: Number(accountId),
          category_id: Number(categoryId),
          amount: Math.round(Number(amount) * 100),
          note,
          frequency,
          next_trigger_at: nextTriggerAt,
        }),
      });
      setOpen(false);
      setAmount("");
      setNote("");
      toast.success("周期规则已创建");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRule = async (id: number) => {
    setSubmitting(true);
    try {
      await apiFetch(`/recurring-rules/${id}`, { method: "DELETE" });
      toast.success(`规则已删除`);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePending = async (item: any, action: "confirmed" | "skipped") => {
    setSubmitting(true);
    try {
      if (action === "confirmed") {
        // 确认入账时，帮用户生成一笔真实流水
        await apiFetch("/transactions", {
          method: "POST",
          body: JSON.stringify({
            type: "expense",
            account_id: item.account_id,
            category_id: item.category_id,
            amount: item.amount,
            note: item.note,
            transacted_at: new Date().toISOString(),
          }),
        });
      }
      // 更新待确认状态
      await apiFetch(`/pending-transactions/${item.id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: action }),
      });
      toast.success(action === "confirmed" ? "已确认入账" : "已忽略该账单");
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
          <h2 className="text-3xl font-extrabold tracking-tight">周期记账</h2>
          <Dialog
            open={open}
            onOpenChange={(val) => {
              if (submitting) return;
              setOpen(val);
            }}
          >
            <DialogTrigger
              className={cn(
                buttonVariants(),
                "rounded-full shadow-lg shadow-primary/25",
              )}
            >
              <PlusIcon className="h-4 w-4 mr-2" /> 新增周期
            </DialogTrigger>
            <DialogContent className="rounded-3xl glass-card border-none sm:max-w-[400px]">
              <DialogHeader>
                <DialogTitle>设定周期规则</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>账户</Label>
                    <Select
                      value={accountId}
                      onValueChange={(v) => setAccountId(v || "")}
                    >
                      <SelectTrigger className="rounded-xl bg-background/50">
                        <SelectValue placeholder="账户">
                          {
                            accounts.find((a) => a.id.toString() === accountId)
                              ?.name
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map((a) => (
                          <SelectItem key={a.id} value={a.id.toString()}>
                            {a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>分类</Label>
                    <Select
                      value={categoryId}
                      onValueChange={(v) => setCategoryId(v || "")}
                    >
                      <SelectTrigger className="rounded-xl bg-background/50">
                        <SelectValue placeholder="分类">
                          {
                            categories.find(
                              (c) => c.id.toString() === categoryId,
                            )?.name
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id.toString()}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>金额 (元)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                      className="rounded-xl bg-background/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>频率</Label>
                    <Select
                      value={frequency}
                      onValueChange={(v) => setFrequency(v || "monthly")}
                    >
                      <SelectTrigger className="rounded-xl bg-background/50">
                        <SelectValue>
                          {frequency === "monthly"
                            ? "每月"
                            : frequency === "weekly"
                              ? "每周"
                              : "每天"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">每天</SelectItem>
                        <SelectItem value="weekly">每周</SelectItem>
                        <SelectItem value="monthly">每月</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <div className="space-y-2">
                      <Label>首次触发日期</Label>
                      <Input
                        type="date"
                        value={nextTriggerAt}
                        onChange={(e) => setNextTriggerAt(e.target.value)}
                        required
                        className="rounded-xl bg-background/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>备注</Label>
                      <Input
                        placeholder="房租、话费..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="rounded-xl bg-background/50"
                      />
                    </div>
                  </div>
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
                    "保存规则"
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* 待确认区域 */}
        {pending.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-primary flex items-center">
              <RefreshCwIcon className="mr-2 h-5 w-5" /> 待确认账单
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              {pending.map((p) => (
                <Alert
                  key={p.id}
                  className="rounded-3xl bg-primary/5 border-primary/20 flex justify-between items-center p-4"
                >
                  <div>
                    <AlertTitle className="text-base font-bold">
                      {p.category_name} - ¥{formatMoney(p.amount)}
                    </AlertTitle>
                    <AlertDescription className="text-xs">
                      {p.account_name} | {p.note || "无备注"} | 触发于{" "}
                      {p.expected_date}
                    </AlertDescription>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => handlePending(p, "skipped")}
                      disabled={submitting}
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      ) : (
                        <XIcon className="h-4 w-4 mr-1" />
                      )}
                      {submitting ? "处理中" : "忽略"}
                    </Button>
                    <Button
                      size="sm"
                      className="rounded-full shadow-md shadow-primary/20"
                      onClick={() => handlePending(p, "confirmed")}
                      disabled={submitting}
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      ) : (
                        <CheckIcon className="h-4 w-4 mr-1" />
                      )}
                      {submitting ? "处理中" : "确认入账"}
                    </Button>
                  </div>
                </Alert>
              ))}
            </div>
          </div>
        )}

        {/* 规则列表 */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 pt-4">
          {loading ? (
            <div className="col-span-full text-center text-muted-foreground py-10">
              加载中...
            </div>
          ) : rules.length === 0 ? (
            <div className="col-span-full glass-card rounded-3xl p-12 flex flex-col items-center justify-center text-muted-foreground">
              <RefreshCwIcon className="h-16 w-16 mb-4 opacity-20" />
              <p>还没有设置周期规则</p>
            </div>
          ) : (
            rules.map((rule, i) => (
              <motion.div
                key={rule.id}
                custom={i}
                initial="hidden"
                animate="visible"
                variants={cardVariants}
              >
                <Card className="glass-card rounded-3xl border-white/10 relative overflow-hidden group">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-lg">
                        {rule.note || "周期账单"}
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteRule(rule.id)}
                        disabled={submitting}
                        className="h-8 w-8 text-muted-foreground hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        {submitting ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <Trash2Icon className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-1">
                      ¥ {formatMoney(rule.amount)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      频率:{" "}
                      {rule.frequency === "monthly"
                        ? "每月"
                        : rule.frequency === "weekly"
                          ? "每周"
                          : "每天"}{" "}
                      | 下次触发:{" "}
                      {new Date(rule.next_trigger_at).toLocaleDateString()}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}

import Layout from "@/components/Layout";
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
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/store/auth";
import { cn } from "@/lib/utils";
import {
  Banknote,
  CreditCard,
  Loader2,
  PlusIcon,
  Trash2Icon,
  WalletIcon,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import { useEffect, useState } from "react";

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, type: "spring" as const, stiffness: 100 },
  }),
};

const ACCOUNT_TYPES = [
  { value: "cash", label: "现金", icon: Banknote },
  { value: "bank", label: "银行卡", icon: CreditCard },
  { value: "alipay", label: "支付宝", icon: WalletIcon },
  { value: "wechat", label: "微信", icon: WalletIcon },
  { value: "investment", label: "投资", icon: WalletIcon },
  { value: "other", label: "其他", icon: WalletIcon },
];

export default function Accounts() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const permissions = useAuthStore((state) => state.permissions);

  // 表单状态
  const [name, setName] = useState("");
  const [type, setType] = useState("cash");
  const [balance, setBalance] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const hasManagePerm = permissions.includes("account:manage");

  const loadData = () => {
    setLoading(true);
    apiFetch<any[]>("/accounts")
      .then((res) => setAccounts(res))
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

  const handleCreate = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/accounts", {
        method: "POST",
        body: JSON.stringify({
          name,
          type,
          balance: Math.round(Number(balance) * 100),
        }),
      });
      toast.success("账户创建成功");
      setOpen(false);
      setName("");
      setBalance("");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSubmitting(true);
    try {
      await apiFetch(`/accounts/${id}`, { method: "DELETE" });
      toast.success("账户删除成功");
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
          <h2 className="text-3xl font-extrabold tracking-tight">资产账户</h2>

          {hasManagePerm && (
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
                <PlusIcon className="h-4 w-4 mr-2" /> 添加账户
              </DialogTrigger>
              <DialogContent className="rounded-3xl glass-card border-none sm:max-w-[400px]">
                <DialogHeader>
                  <DialogTitle>添加新账户</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>账户名称</Label>
                    <Input
                      placeholder="如：招商银行卡"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="rounded-xl bg-background/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>账户类型</Label>
                    <Select
                      value={type}
                      onValueChange={(val) => setType(val || "cash")}
                    >
                      <SelectTrigger className="rounded-xl bg-background/50">
                        <SelectValue placeholder="选择类型">
                          {ACCOUNT_TYPES.find((t) => t.value === type)?.label}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {ACCOUNT_TYPES.map((t) => (
                          <SelectItem key={t.value} value={t.value}>
                            {t.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>初始余额 (元)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={balance}
                      onChange={(e) => setBalance(e.target.value)}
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
                      "保存"
                    )}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {loading ? (
          <div className="text-center text-muted-foreground py-10">
            加载中...
          </div>
        ) : accounts.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 flex flex-col items-center justify-center text-muted-foreground">
            <WalletIcon className="h-16 w-16 mb-4 opacity-20" />
            <p>还没有任何账户</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {accounts.map((acc, i) => {
              const Icon =
                ACCOUNT_TYPES.find((t) => t.value === acc.type)?.icon ||
                WalletIcon;
              return (
                <motion.div
                  key={acc.id}
                  custom={i}
                  initial="hidden"
                  animate="visible"
                  variants={cardVariants}
                >
                  <Card className="glass-card rounded-3xl border-white/10 relative overflow-hidden group">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-center">
                        <CardTitle className="text-lg flex items-center">
                          <Icon className="h-5 w-5 mr-2 text-primary" />
                          {acc.name}
                        </CardTitle>
                        {hasManagePerm && (
                          <AlertDialog>
                            <AlertDialogTrigger className="text-muted-foreground hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all p-1">
                              <Trash2Icon className="h-4 w-4" />
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-3xl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  确认删除此账户？
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  请注意，如果该账户下有流水或余额不为
                                  0，系统将拒绝删除。
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="rounded-xl">
                                  取消
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(acc.id)}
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
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold mt-2">
                        ¥ {formatMoney(acc.balance)}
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

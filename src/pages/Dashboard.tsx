import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PieChart,
  Pie,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  WalletIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  SparklesIcon,
  InboxIcon,
  Loader2,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import { toast } from "@/lib/toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth";

// 更柔和的马卡龙色系
const COLORS = [
  "#c084fc",
  "#f472b6",
  "#fb923c",
  "#fbbf24",
  "#34d399",
  "#60a5fa",
];

interface PieDataItem {
  name: string;
  value: number;
  fill: string;
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, type: "spring" as const, stiffness: 100 },
  }),
};

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [recentTxs, setRecentTxs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().toISOString().slice(0, 7),
  );

  // 在组件内部加上状态：
  const [adjustAcc, setAdjustAcc] = useState<any>(null);
  const [targetBalance, setTargetBalance] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    const [year, month] = selectedMonth.split("-");
    const accQuery =
      selectedAccount !== "all" ? `&account_id=${selectedAccount}` : "";
    const dateQuery = `&year=${year}&month=${parseInt(month, 10)}`;

    Promise.all([
      apiFetch<any>(`/stats/monthly?${dateQuery}${accQuery}`),
      apiFetch<any[]>(`/stats/trend?months=6${accQuery}`),
      apiFetch<any[]>("/accounts"),
      apiFetch<any>(`/transactions?page=1&page_size=5${accQuery}`),
    ])
      .then(([statsData, trendsData, accountsData, txData]) => {
        setStats(statsData);
        setTrends(trendsData);
        setAccounts(accountsData);
        setRecentTxs(txData.data || []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        setLoading(false);
        useAuthStore.getState().setSwitchingLedger(false);
      });
  };

  useEffect(() => {
    loadData(); // 加上这行初始加载
    const handler = () => loadData();
    window.addEventListener("ledger-changed", handler);
    return () => window.removeEventListener("ledger-changed", handler);
  }, [selectedAccount, selectedMonth]);

  if (loading && !stats)
    return (
      <Layout>
        <div className="p-8 text-center text-muted-foreground">加载中...</div>
      </Layout>
    );
  if (!stats)
    return (
      <Layout>
        <div className="p-8 text-center text-rose-500">数据加载失败</div>
      </Layout>
    );

  const formatMoney = (fen: number) => (fen / 100).toFixed(2);
  const monthlyAvgExpense = stats.total_expense / 6;
  const topCategory = stats.categories.length > 0 ? stats.categories[0] : null;

  const pieData: PieDataItem[] = stats.categories.map(
    (c: any, index: number) => ({
      name: c.name,
      value: c.total / 100,
      fill: COLORS[index % COLORS.length],
    }),
  );

  return (
    <Layout onRefresh={loadData}>
      <div className="space-y-8 pb-10">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center space-y-4 md:space-y-0">
          <h2 className="text-3xl font-extrabold tracking-tight">财务概览</h2>
          <div className="flex items-center space-x-3">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-10 px-4 rounded-full border border-white/10 bg-background/50 backdrop-blur text-sm focus:ring-primary focus:outline-none"
            />
            <Select
              value={selectedAccount}
              onValueChange={(val) => setSelectedAccount(val || "all")}
            >
              <SelectTrigger className="w-[160px] rounded-full bg-background/50 backdrop-blur border-white/10">
                <SelectValue placeholder="选择账户">
                  {selectedAccount === "all"
                    ? "全部账户"
                    : accounts.find((a) => a.id.toString() === selectedAccount)
                        ?.name}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="all">全部账户</SelectItem>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id.toString()}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {/* 修复：移除重叠的大图标，优化小图标动效 */}
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: "总收入",
              value: stats.total_income,
              icon: TrendingUpIcon,
              color: "text-emerald-500",
              bg: "bg-emerald-500/10",
            },
            {
              title: "总支出",
              value: stats.total_expense,
              icon: TrendingDownIcon,
              color: "text-rose-500",
              bg: "bg-rose-500/10",
            },
            {
              title: "结余",
              value: stats.balance,
              icon: WalletIcon,
              color: "text-primary",
              bg: "bg-primary/10",
            },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              custom={i}
              initial="hidden"
              animate="visible"
              variants={cardVariants}
            >
              <Card className="glass-card rounded-3xl border-none group hover:-translate-y-1 transition-transform duration-300">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {item.title}
                  </CardTitle>
                  <div
                    className={`p-2.5 rounded-2xl ${item.bg} ${item.color} group-hover:scale-110 transition-transform duration-300`}
                  >
                    <item.icon className="h-5 w-5" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    ¥ {formatMoney(item.value)}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* // 替换原来的账户卡片渲染（加上 onClick 和 hover 提示）： */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {accounts.map((acc, i) => (
            <motion.div
              key={acc.id}
              custom={i + 3}
              initial="hidden"
              animate="visible"
              variants={cardVariants}
            >
              <Card
                className="glass-card rounded-2xl border-white/10 hover:bg-background/60 transition-colors cursor-pointer group"
                onClick={() => {
                  setAdjustAcc(acc);
                  setTargetBalance((acc.balance / 100).toString());
                }}
              >
                <CardContent className="p-5">
                  <p className="text-sm text-muted-foreground mb-1 group-hover:text-primary transition-colors">
                    {acc.name} (点击校准)
                  </p>
                  <p className="text-xl font-bold">
                    ¥ {formatMoney(acc.balance)}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="glass-card rounded-3xl h-full">
              <CardHeader>
                <CardTitle>支出分类</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      />
                      <RechartsTooltip
                        contentStyle={{
                          borderRadius: "16px",
                          border: "none",
                          boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                        }}
                        formatter={(value: any) =>
                          `¥${Number(value || 0).toFixed(2)}`
                        }
                      />
                      <Legend wrapperStyle={{ paddingTop: "20px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                    <InboxIcon className="h-10 w-10 mb-2 opacity-20" />
                    <p>暂无支出记录</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="glass-card rounded-3xl h-full">
              <CardHeader>
                <CardTitle>
                  收支趋势{" "}
                  {selectedAccount !== "all" &&
                    `(${accounts.find((a) => a.id.toString() === selectedAccount)?.name})`}
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={trends}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      strokeOpacity={0.1}
                    />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "currentColor", opacity: 0.5 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `¥${val / 100}`}
                      tick={{ fill: "currentColor", opacity: 0.5 }}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        borderRadius: "16px",
                        border: "none",
                        boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                      }}
                      formatter={(value: any) =>
                        `¥${(Number(value || 0) / 100).toFixed(2)}`
                      }
                      cursor={{ fill: "currentColor", opacity: 0.05 }}
                    />
                    <Legend wrapperStyle={{ paddingTop: "10px" }} />
                    <Bar
                      dataKey="income"
                      name="收入"
                      fill="oklch(0.7 0.15 150)"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="expense"
                      name="支出"
                      fill="oklch(0.6 0.2 20)"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>
        </div>
        {/* 底部洞察与近期流水 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="grid md:grid-cols-3 gap-6"
        >
          <div className="md:col-span-1">
            <div className="glass-card rounded-3xl p-6 h-full flex flex-col justify-center relative overflow-hidden group">
              <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity text-primary transform scale-[5]">
                <SparklesIcon />
              </div>
              <h3 className="text-lg font-bold mb-3 flex items-center space-x-2">
                <SparklesIcon className="h-5 w-5 text-primary" />{" "}
                <span>本月洞察</span>
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                您本月的月均支出约为{" "}
                <strong className="text-foreground">
                  ¥{formatMoney(monthlyAvgExpense)}
                </strong>
                。
                {topCategory && (
                  <>
                    <br />
                    <br />
                    最高支出分类是{" "}
                    <strong className="text-foreground">
                      {topCategory.name}
                    </strong>
                    ，共花费{" "}
                    <strong className="text-foreground">
                      ¥{formatMoney(topCategory.total)}
                    </strong>
                    。
                  </>
                )}
              </p>
            </div>
          </div>

          <Card className="glass-card rounded-3xl md:col-span-2 border-none">
            <CardHeader>
              <CardTitle>近期流水</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentTxs.length === 0 ? (
                  <div className="text-center text-muted-foreground py-6 flex flex-col items-center">
                    <InboxIcon className="h-8 w-8 mb-2 opacity-20" />
                    暂无记录
                  </div>
                ) : (
                  recentTxs.map((tx, i) => (
                    <motion.div
                      key={tx.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.7 + i * 0.1 }}
                      className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex items-center space-x-4">
                        <div
                          className={`p-2 rounded-2xl text-xs font-bold ${tx.type === "expense" ? "bg-rose-500/10 text-rose-500" : "bg-emerald-500/10 text-emerald-500"}`}
                        >
                          {tx.category_name ||
                            (tx.type === "transfer" ? "转账" : "其他")}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">
                            {tx.type === "transfer"
                              ? `${tx.from_account_name} → ${tx.to_account_name}`
                              : tx.account_name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(tx.transacted_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`font-bold ${tx.type === "expense" ? "text-rose-500" : "text-emerald-500"}`}
                      >
                        {tx.type === "expense" ? "-" : "+"} ¥{" "}
                        {(tx.amount / 100).toFixed(2)}
                      </span>
                    </motion.div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* // 在组件末尾（</Layout> 上面）加上弹窗： */}
      {adjustAcc && (
        <Dialog
          open={!!adjustAcc}
          onOpenChange={(v) => {
            if (submitting) return;
            !v && setAdjustAcc(null);
          }}
        >
          <DialogContent className="rounded-3xl glass-card border-none sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>校准账户余额</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                try {
                  await apiFetch(`/accounts/${adjustAcc.id}/balance`, {
                    method: "PUT",
                    body: JSON.stringify({
                      target_balance: Math.round(Number(targetBalance) * 100),
                    }),
                  });
                  toast.success("余额校准成功");
                  setAdjustAcc(null);
                  loadData(); // 刷新数据
                } catch (err: any) {
                  toast.error(err.message);
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-4 pt-4"
            >
              <div className="text-sm text-muted-foreground mb-2">
                将账户{" "}
                <strong className="text-foreground">{adjustAcc.name}</strong>{" "}
                的当前余额校准为：
              </div>
              <div className="space-y-2">
                <Label>目标真实余额 (元)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={targetBalance}
                  onChange={(e) => setTargetBalance(e.target.value)}
                  required
                  className="rounded-xl bg-background/50"
                />
              </div>
              <Button
                type="submit"
                className="w-full rounded-xl"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 校准中...
                  </>
                ) : (
                  "确认校准"
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </Layout>
  );
}

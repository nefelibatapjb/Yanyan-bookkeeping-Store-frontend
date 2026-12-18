import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Trash2Icon,
  FolderOpenIcon,
  DownloadIcon,
  EditIcon,
  Loader2,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "@/lib/toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuthStore } from "@/store/auth";

export default function Transactions() {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  // 在组件里加上编辑弹窗的状态
  const [editTx, setEditTx] = useState<any>(null);

  const [submitting, setSubmitting] = useState(false);

  const [tags, setTags] = useState<any[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>("all");

  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString()
    .split("T")[0];

  const [fromDate, setFromDate] = useState(firstDay);
  const [toDate, setToDate] = useState(lastDay);
  const pageSize = 15;

  // 初始化加载标签列表
  useEffect(() => {
    apiFetch<any[]>("/tags")
      .then((res) => setTags(res))
      .catch((err:any) => toast.error(err.message));
  }, []);

  // 修改 loadData，带上 tag_id 参数
  const loadData = () => {
    setLoading(true);
    setLoading(true);
    const tagQuery = selectedTag !== "all" ? `&tag_id=${selectedTag}` : "";

    apiFetch<any>(
      `/transactions?from=${fromDate}&to=${toDate}&page=${page}&page_size=${pageSize}${tagQuery}`,
    )
      .then((res) => {
        setData(res.data || []);
        setTotal(res.total);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        setLoading(false);
        useAuthStore.getState().setSwitchingLedger(false);
      });
  };

  // 监听 selectedTag 的变化，重新加载数据 + 监听账本切换
  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("ledger-changed", handler);
    return () => window.removeEventListener("ledger-changed", handler);
  }, [page, fromDate, toDate, selectedTag]);

  const handleDelete = async (id: number) => {
    setSubmitting(true);
    try {
      await apiFetch(`/transactions/${id}`, { method: "DELETE" });
      toast.success(`删除成功`);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTx || !editTx.id) return;

    // 新增：校验金额
    if (!editTx.amount || editTx.amount <= 0) {
      toast.warning("金额必须大于 0");
      return;
    }

    setSubmitting(true);
    try {
      // 构造符合后端 service.CreateTransactionReq 的 payload
      const payload = {
        type: editTx.type,
        amount: editTx.amount,
        note: editTx.note || "",
        transacted_at: editTx.transacted_at,
        account_id: editTx.account_id,
        from_account_id: editTx.from_account_id,
        to_account_id: editTx.to_account_id,
        category_id: editTx.category_id,
        fee_amount: editTx.fee_amount,
        tag_ids: editTx.tags?.map((t: any) => t.id) || [], // 如果有标签就传
      };

      await apiFetch(`/transactions/${editTx.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      toast.success(`更新成功`);
      setEditTx(null);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = () => {
    const token = localStorage.getItem("token");
    const ledgerId = localStorage.getItem("current_ledger_id") || "";
    const baseUrl =
      import.meta.env.VITE_API_BASE_URL || "http://localhost:8081/api/v1";

    // 因为要下载文件，不能用 apiFetch（它会去解析 JSON），直接用原生 fetch 或 a 标签跳转
    setSubmitting(true);
    fetch(`${baseUrl}/transactions/export?from=${fromDate}&to=${toDate}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Ledger-ID": ledgerId,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("导出失败");
        return res.blob();
      })
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.style.display = "none";
        a.href = url;
        a.download = `流水账单_${fromDate}_至_${toDate}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast.success("导出成功");
        window.URL.revokeObjectURL(url);
      })
      .finally(() => setSubmitting(false));
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <Layout onRefresh={loadData}>
      <div className="space-y-6 pb-10">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center space-y-4 md:space-y-0">
          <h2 className="text-3xl font-extrabold tracking-tight">流水明细</h2>
          <div className="flex items-center space-x-2 bg-background/50 backdrop-blur p-2 rounded-full border border-white/10">
            {/* 日期选择 */}
            <Input
              type="date"
              className="border-none bg-transparent rounded-full text-sm focus-visible:ring-0 w-32"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
            <span className="text-muted-foreground text-sm">至</span>
            <Input
              type="date"
              className="border-none bg-transparent rounded-full text-sm focus-visible:ring-0 w-32"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />

            {/* 新增：标签筛选下拉框 */}
            <Select
              value={selectedTag}
              onValueChange={(val) => {
                setSelectedTag(val || "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[120px] border-none bg-transparent rounded-full text-sm focus:ring-0 shadow-none">
                <SelectValue placeholder="标签筛选">
                  {selectedTag === "all"
                    ? "全部标签"
                    : tags.find((t) => t.id.toString() === selectedTag)?.name}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all">全部标签</SelectItem>
                {tags.map((t) => (
                  <SelectItem key={t.id} value={t.id.toString()}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* 导出按钮 */}
            <Button
              variant="outline"
              className="rounded-full bg-background/50 backdrop-blur"
              disabled={submitting}
              onClick={handleExport}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <DownloadIcon className="h-4 w-4 mr-2" />
              )}
              {submitting ? "处理中" : " 导出"}
            </Button>
          </div>
        </div>

        {/* 修复：表格加入毛玻璃卡片，解决暗黑模式突兀感 */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-3xl overflow-hidden"
        >
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="border-border/50 hover:bg-transparent">
                <TableHead className="text-muted-foreground">日期</TableHead>
                <TableHead className="text-muted-foreground">类型</TableHead>
                <TableHead className="text-muted-foreground">
                  分类/账户
                </TableHead>
                <TableHead className="text-muted-foreground">金额</TableHead>
                <TableHead className="text-muted-foreground">备注</TableHead>
                <TableHead className="text-right text-muted-foreground">
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-10 text-muted-foreground"
                  >
                    加载中...
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-20">
                    <div className="flex flex-col items-center text-muted-foreground">
                      <FolderOpenIcon className="h-12 w-12 mb-4 opacity-20" />
                      <p>这段时间没有流水哦~</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((tx) => (
                  <TableRow
                    key={tx.id}
                    className="border-border/50 hover:bg-muted/30 transition-colors"
                  >
                    <TableCell className="text-sm font-medium">
                      {new Date(tx.transacted_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${tx.type === "expense" ? "bg-rose-500/10 text-rose-500" : tx.type === "income" ? "bg-emerald-500/10 text-emerald-500" : "bg-blue-500/10 text-blue-500"}`}
                      >
                        {tx.type === "expense"
                          ? "支出"
                          : tx.type === "income"
                            ? "收入"
                            : "转账"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {tx.type === "transfer"
                          ? `${tx.from_account_name} → ${tx.to_account_name}`
                          : `${tx.category_name} (${tx.account_name})`}
                      </div>
                      {/* 如果有标签就展示 */}
                      {tx.tags && tx.tags.length > 0 && (
                        <div className="flex gap-1 mt-1">
                          {tx.tags.map((tag: any) => (
                            <span
                              key={tag.id}
                              className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20"
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell
                      className={`font-bold ${tx.type === "expense" ? "text-rose-500" : "text-emerald-500"}`}
                    >
                      {tx.type === "expense" ? "-" : "+"} ¥
                      {(tx.amount / 100).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[150px] truncate">
                      {tx.note || "-"}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        onClick={() => setEditTx(tx)}
                      >
                        <EditIcon className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger className="text-muted-foreground hover:text-rose-500 p-2 transition-colors rounded-full hover:bg-rose-500/10">
                          <Trash2Icon className="h-4 w-4" />
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-3xl">
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              确认删除这笔流水？
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              删除后，对应的账户余额将会退还。此操作无法撤销。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-xl">
                              取消
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(tx.id)}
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
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </motion.div>

        <div className="flex items-center justify-between px-2">
          <div className="text-sm text-muted-foreground">
            共 {total} 条记录，第 {page} / {totalPages || 1} 页
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              上一页
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </Button>
          </div>
        </div>

        {editTx && (
          <Dialog
            open={!!editTx}
            onOpenChange={(v) => {
              if (submitting) return;
              !v && setEditTx(null);
            }}
          >
            <DialogContent className="rounded-3xl glass-card border-none sm:max-w-[400px]">
              <DialogHeader>
                <DialogTitle>修改流水</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleUpdate} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>修改金额 (元)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    defaultValue={editTx.amount / 100}
                    id="edit-amount"
                    required
                    onChange={(e) => {
                      setEditTx({
                        ...editTx,
                        amount: Math.round(Number(e.target.value) * 100),
                      });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label>修改时间</Label>
                  <Input
                    type="date"
                    defaultValue={
                      editTx.transacted_at
                        ? new Date(editTx.transacted_at)
                            .toISOString()
                            .split("T")[0]
                        : ""
                    }
                    onChange={(e) => {
                      setEditTx({ ...editTx, transacted_at: e.target.value });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label>修改备注</Label>
                  <Input
                    defaultValue={editTx.note}
                    id="edit-note"
                    onChange={(e) => {
                      setEditTx({
                        ...editTx,
                        note: e.target.value,
                      });
                    }}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full rounded-xl"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                      保存中...
                    </>
                  ) : (
                    "保存修改"
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </Layout>
  );
}

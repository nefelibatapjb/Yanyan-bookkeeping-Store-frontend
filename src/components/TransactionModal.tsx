import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import { Loader2, PlusCircleIcon, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

interface Props {
  onSuccess: () => void;
}

export const TransactionModal = ({ onSuccess }: Props) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [type, setType] = useState<"expense" | "income" | "transfer">(
    "expense",
  );
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [toAccountId, setToAccountId] = useState<string>("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedTags, setSelectedTags] = useState<number[]>([]); // 选中的标签
  const [newTagName, setNewTagName] = useState("");

  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);

  useEffect(() => {
    if (!open) return;
    Promise.all([
      apiFetch<any[]>("/accounts"),
      apiFetch<any[]>(
        `/categories?type=${type === "transfer" ? "expense" : type}`,
      ),
      apiFetch<any[]>("/tags"),
    ]).then(([accData, catData, tagData]) => {
      setAccounts(accData);
      setCategories(catData);
      setTags(tagData);
      if (accData.length > 0 && !accountId)
        setAccountId(accData[0].id.toString());
      if (catData.length > 0 && !categoryId)
        setCategoryId(catData[0].id.toString());
      if (accData.length > 1 && !toAccountId)
        setToAccountId(accData[1].id.toString());
    });
  }, [open, type]);

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    try {
      const newTag = await apiFetch<any>("/tags", {
        method: "POST",
        body: JSON.stringify({ name: newTagName, color: "#c084fc" }),
      });
      setTags([...tags, newTag]);
      setSelectedTags([...selectedTags, newTag.id]);
      setNewTagName("");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const toggleTag = (id: number) => {
    if (selectedTags.includes(id))
      setSelectedTags(selectedTags.filter((t) => t !== id));
    else setSelectedTags([...selectedTags, id]);
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0)
      return toast.warning("请输入有效金额");
    setLoading(true);

    try {
      const payload: any = {
        type,
        amount: Math.round(Number(amount) * 100),
        note,
        transacted_at: new Date(date).toISOString(),
        tag_ids: selectedTags, // 传给后端的标签数组
      };

      if (type === "transfer") {
        if (accountId === toAccountId)
          throw new Error("转出和转入账户不能相同");
        payload.from_account_id = Number(accountId);
        payload.to_account_id = Number(toAccountId);
      } else {
        payload.account_id = Number(accountId);
        payload.category_id = Number(categoryId);
      }

      await apiFetch("/transactions", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setOpen(false);
      setAmount("");
      setNote("");
      setSelectedTags([]);
      onSuccess();
      toast.success("记录成功");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (loading) return; // 1. 拦截外部点击导致的关闭
        setOpen(val);
        if (!val) {
          // 重置表单
          setAmount("");
          setNote("");
          setSelectedTags([]);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button className="w-full shadow-lg shadow-primary/20">
            <PlusCircleIcon className="mr-2 h-4 w-4" /> 记一笔
          </Button>
        }
      />
      <DialogContent className="sm:max-w-[425px] rounded-3xl glass-card border-none">
        <DialogHeader>
          <DialogTitle>记一笔账</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="flex space-x-2">
            {(["expense", "income", "transfer"] as const).map((t) => (
              <Button
                key={t}
                type="button"
                variant={type === t ? "default" : "outline"}
                className="flex-1 rounded-xl"
                onClick={() => {
                  setType(t);
                  setCategoryId("");
                  if (t === "transfer")
                    setToAccountId(accounts[1]?.id.toString() || "");
                }}
              >
                {t === "expense" ? "支出" : t === "income" ? "收入" : "转账"}
              </Button>
            ))}
          </div>

          <div className="space-y-2">
            <Label>金额 (元)</Label>
            <Input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="rounded-xl bg-background/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{type === "transfer" ? "转出账户" : "账户"}</Label>
              <Select
                value={accountId}
                onValueChange={(val) => setAccountId(val || "")}
              >
                <SelectTrigger className="rounded-xl bg-background/50">
                  <SelectValue placeholder="选择账户">
                    {accounts.find((a) => a.id.toString() === accountId)?.name}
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
            {type === "transfer" ? (
              <div className="space-y-2">
                <Label>转入账户</Label>
                <Select
                  value={toAccountId}
                  onValueChange={(val) => setToAccountId(val || "")}
                >
                  <SelectTrigger className="rounded-xl bg-background/50">
                    <SelectValue placeholder="选择账户">
                      {
                        accounts.find((a) => a.id.toString() === toAccountId)
                          ?.name
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {accounts
                      .filter((a) => a.id.toString() !== accountId)
                      .map((a) => (
                        <SelectItem key={a.id} value={a.id.toString()}>
                          {a.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>分类</Label>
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
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id.toString()}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>日期</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="rounded-xl bg-background/50"
              />
            </div>
            <div className="space-y-2">
              <Label>备注</Label>
              <Input
                placeholder="选填"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="rounded-xl bg-background/50"
              />
            </div>
          </div>

          {/* 新增：标签选择区域 */}
          <div className="space-y-2">
            <Label>标签</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant={
                    selectedTags.includes(tag.id) ? "default" : "outline"
                  }
                  className="cursor-pointer rounded-md"
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.name}{" "}
                  {selectedTags.includes(tag.id) && (
                    <X className="ml-1 h-3 w-3" />
                  )}
                </Badge>
              ))}
            </div>
            <div className="flex space-x-2">
              <Input
                placeholder="新建标签..."
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                className="rounded-xl bg-background/50 flex-1"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleCreateTag}
                className="rounded-xl"
              >
                添加
              </Button>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full rounded-xl mt-4 shadow-lg shadow-primary/20"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                保存中...
              </>
            ) : (
              "保存"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

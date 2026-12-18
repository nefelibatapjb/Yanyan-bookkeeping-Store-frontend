import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { Crown, Eye, Loader2, Shield, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function LedgerMembersModal() {
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      apiFetch<any[]>("/ledgers/members"),
      apiFetch<any[]>("/ledgers/invitations"),
    ])
      .then(([m, inv]) => {
        setMembers(m);
        setInvitations(inv);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (open) loadData();
  }, [open]);

  const handleInvite = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email) return;
    setSubmitting(true);
    try {
      await apiFetch("/ledgers/invite", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      toast.success("邀请已发送（测试模式请查收邮箱）");
      setEmail("");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (userId: number, role: string) => {
    try {
      await apiFetch(`/ledgers/members/${userId}/role`, {
        method: "PUT",
        body: JSON.stringify({ role }),
      });
      toast.success("角色已更新");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleRemove = async (userId: number) => {
    try {
      await apiFetch(`/ledgers/members/${userId}`, { method: "DELETE" });
      toast.success("成员已移除");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const roleIcon = (role: string) => {
    if (role === "owner") return <Crown className="h-4 w-4 text-amber-500" />;
    if (role === "editor") return <Shield className="h-4 w-4 text-primary" />;
    return <Eye className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="rounded-full w-10 h-10 bg-background/50 backdrop-blur border border-white/10 hover:bg-background/80 flex items-center justify-center">
        <Users className="h-5 w-5 text-primary" />
      </DialogTrigger>
      <DialogContent className="rounded-3xl glass-card border-none sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Users className="mr-2 h-5 w-5 text-primary" /> 账本成员管理
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* 邀请表单 */}
          <form onSubmit={handleInvite} className="flex space-x-2">
            <Input
              type="email"
              placeholder="输入对方邮箱发邀请..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="rounded-xl bg-background/50"
            />
            <Button type="submit" disabled={submitting} className="rounded-xl shrink-0">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4 mr-1" />}
              邀请
            </Button>
          </form>

          {loading ? (
            <div className="text-center py-6 text-muted-foreground">加载中...</div>
          ) : (
            <>
              {/* 成员列表 */}
              <div className="space-y-2">
                <Label className="text-muted-foreground">当前成员</Label>
                <div className="space-y-2 max-h-[200px] overflow-auto pr-1">
                  {members.map((m) => (
                    <div key={m.user_id} className="flex items-center justify-between p-3 rounded-2xl bg-background/40">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                          {m.avatar ? <img src={m.avatar.String || m.avatar} className="w-full h-full rounded-full object-cover" /> : "🐱"}
                        </div>
                        <div>
                          <div className="font-medium text-sm">{m.nickname}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {roleIcon(m.role)}
                        <Select value={m.role} onValueChange={(val) => handleRoleChange(m.user_id, val || "")}>
                          <SelectTrigger className="w-[100px] h-8 rounded-lg text-xs bg-background/50">
                            <SelectValue>
                              {m.role === "owner" ? "拥有者" : m.role === "editor" ? "编辑" : "只读"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            <SelectItem value="owner">拥有者</SelectItem>
                            <SelectItem value="editor">编辑</SelectItem>
                            <SelectItem value="viewer">只读</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-rose-500"
                          onClick={() => handleRemove(m.user_id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 邀请记录 */}
              {invitations.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-muted-foreground">邀请记录</Label>
                  <div className="space-y-1 max-h-[120px] overflow-auto">
                    {invitations.map((inv) => (
                      <div key={inv.id} className="flex justify-between text-xs p-2 rounded-xl bg-background/30">
                        <span>{inv.invitee_email}</span>
                        <span className={
                          inv.status === "pending" ? "text-amber-500" :
                          inv.status === "accepted" ? "text-emerald-500" :
                          inv.status === "rejected" ? "text-rose-500" : "text-muted-foreground"
                        }>
                          {inv.status === "pending" ? "等待响应" : inv.status === "accepted" ? "已加入" : inv.status === "rejected" ? "已拒绝" : "已过期"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

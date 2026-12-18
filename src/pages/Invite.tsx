import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { toast } from "@/lib/toast";
import { CheckIcon, XIcon, Loader2, Users } from "lucide-react";
import { motion } from "motion/react";

export default function Invite() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();

  const [info, setInfo] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState<
    "accept" | "reject" | null
  >(null);
  const [status, setStatus] = useState<"idle" | "accepted" | "rejected">(
    "idle",
  );
  const isLoggedIn = !!localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      toast.error("无效的邀请链接");
      navigate("/");
      return;
    }
    const baseUrl =
      import.meta.env.VITE_API_BASE_URL || "http://localhost:8081/api/v1";
    fetch(`${baseUrl}/invitations/${token}`)
      .then((res) => {
        if (!res.ok) throw new Error("邀请无效或已过期");
        return res.json();
      })
      .then((data) => setInfo(data))
      .catch((err) => {
        toast.error(err.message);
        navigate("/");
      });
  }, [token, navigate]);

  const handleAction = async (action: "accept" | "reject") => {
    if (!token) return;
    if (!isLoggedIn) {
      toast.warning("请先登录或注册账号再处理邀请");
      const emailParam = info?.raw_email
        ? `&email=${encodeURIComponent(info.raw_email)}`
        : "";
      navigate(
        `/login?redirect=${encodeURIComponent(`/invite?token=${token}`)}${emailParam}`,
      );
      return;
    }

    setActionLoading(action);
    try {
      await apiFetch(`/invitations/${token}/${action}`, { method: "POST" });
      setStatus(action === "accept" ? "accepted" : "rejected");
      toast.success(action === "accept" ? "已加入共享账本！" : "已拒绝邀请");
      if (action === "accept") {
        setTimeout(() => navigate("/"), 1200);
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  if (!info) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Card className="glass-card rounded-[2rem] w-[420px] border-none">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4 text-primary">
              <Users className="h-8 w-8" />
            </div>
            <CardTitle>邀请加入「{info.ledger_name}」</CardTitle>
            <CardDescription>
              该邀请发送给 {info.invitee_email}，登录后即可处理
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col space-y-3">
            {status === "idle" ? (
              <>
                <Button
                  onClick={() => handleAction("accept")}
                  disabled={!!actionLoading}
                  className="rounded-xl h-12"
                >
                  {actionLoading === "accept" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <CheckIcon className="mr-2 h-4 w-4" />
                  )}
                  接受邀请并加入
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleAction("reject")}
                  disabled={!!actionLoading}
                  className="rounded-xl h-12"
                >
                  {actionLoading === "reject" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <XIcon className="mr-2 h-4 w-4" />
                  )}
                  拒绝
                </Button>
              </>
            ) : (
              <div className="text-center py-4 font-bold text-primary">
                {status === "accepted"
                  ? "🎉 已成功加入，正在跳转..."
                  : "已拒绝该邀请"}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

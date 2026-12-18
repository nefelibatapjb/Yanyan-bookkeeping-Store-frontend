import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/store/auth";
import { KeyRound, Loader2, ShieldCheck, UserCircle } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

export default function Profile() {
  const { nickname, setAuth, token, permissions } = useAuthStore();
  const [newNickname, setNewNickname] = useState(nickname || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const isAdmin = permissions.includes("org:manage"); // 借用之前预留的 org:manage 作为管理员标志

  // 在 useEffect 里（或者从 useAuthStore 里）初始化 avatarUrl
  useEffect(() => {
    // 拉取用户信息（如果你的 store 里没存头像，这里请求一下）
    apiFetch<any>("/me")
      .then((res) => {
        if (res.avatar && res.avatar.Valid) {
          // 注意 sqlc 生成的 nullable 字段结构
          setAvatarUrl(res.avatar.String);
        } else if (typeof res.avatar === "string") {
          setAvatarUrl(res.avatar);
        }
      })
      .catch((err: any) => {
        toast.error(err.message);
      });
  }, []); // 只执行一次，不需要监听 ledger-changed

  const handleUpdateProfile = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoadingProfile(true);
    try {
      await apiFetch("/me/profile", {
        method: "PUT",
        body: JSON.stringify({ nickname: newNickname }),
      });
      toast.success("昵称修改成功");
      // 更新本地状态
      setAuth(token!, newNickname, permissions);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleUpdatePassword = async (
    e: React.SubmitEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    setLoadingPassword(true);
    try {
      await apiFetch("/me/password", {
        method: "PUT",
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
        }),
      });
      toast.success("密码修改成功，下次请用新密码登录");
      setOldPassword("");
      setNewPassword("");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoadingPassword(false);
    }
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("avatar", file);
    setUploading(true);
    try {
      const baseUrl =
        import.meta.env.VITE_API_BASE_URL || "http://localhost:8081/api/v1";
      const res = await fetch(`${baseUrl}/me/avatar`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData, // 注意这里不需要手动设 Content-Type，fetch 会自动带 boundary
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setAvatarUrl(data.avatar_url);
      toast.success("头像更新成功");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6  pb-10">
        <h2 className="text-3xl font-extrabold tracking-tight">个人中心</h2>
        {/* 身份卡片 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="glass-card rounded-3xl border-white/10 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10 text-primary transform scale-[4]">
              <UserCircle />
            </div>
            <CardContent className="p-8 flex items-center space-x-6 relative z-10">
              <div className="relative w-24 h-24 rounded-full group cursor-pointer overflow-hidden border-2 border-white/20 shadow-md">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-primary/20 flex items-center justify-center text-4xl">
                    🐱
                  </div>
                )}
                {/* 悬浮遮罩 */}
                <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  {uploading ? (
                    <Loader2 className="h-6 w-6 text-white animate-spin" />
                  ) : (
                    <span className="text-white text-xs">更换</span>
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleUploadAvatar}
                    disabled={uploading}
                  />
                </label>
              </div>
              <div>
                <h3 className="text-2xl font-bold">{nickname}</h3>
                <div className="flex items-center mt-2 text-sm text-primary bg-primary/10 px-3 py-1 rounded-full w-fit">
                  <ShieldCheck className="h-4 w-4 mr-1" />
                  {isAdmin ? "超级管理员" : "普通用户"}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* 修改昵称 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="glass-card rounded-3xl h-full">
              <CardHeader>
                <CardTitle>修改昵称</CardTitle>
                <CardDescription>在这里换个好听的名字</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="space-y-2">
                    <Label>新昵称</Label>
                    <Input
                      value={newNickname}
                      onChange={(e) => setNewNickname(e.target.value)}
                      required
                      className="rounded-xl bg-background/50"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full rounded-xl"
                    disabled={loadingProfile}
                  >
                    {loadingProfile ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        保存中...
                      </>
                    ) : (
                      "保存修改"
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>

          {/* 修改密码 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="glass-card rounded-3xl h-full">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <KeyRound className="h-5 w-5 mr-2 text-primary" />
                  修改密码
                </CardTitle>
                <CardDescription>定期修改密码保护账户安全</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label>当前密码</Label>
                    <Input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      required
                      className="rounded-xl bg-background/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>新密码</Label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="rounded-xl bg-background/50"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full rounded-xl"
                    disabled={loadingPassword}
                  >
                    {loadingPassword ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        更新中...
                      </>
                    ) : (
                      "确认修改"
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}

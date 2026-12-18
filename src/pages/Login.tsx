import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/auth";
import { motion } from "motion/react";
import { Cat, Mail, Lock, User } from "lucide-react";

export default function Login() {
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect");
  const emailFromUrl = searchParams.get("email");

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState(emailFromUrl || "");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint = isLogin ? "/auth/login" : "/auth/register";
    const BASE_URL =
      import.meta.env.VITE_API_BASE_URL || "http://localhost:8081/api/v1";
    const body = isLogin ? { email, password } : { email, password, nickname };

    try {
      const res = await fetch(`${BASE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "操作失败");

      if (isLogin) {
        const meRes = await fetch(`${BASE_URL}/me`, {
          headers: { Authorization: `Bearer ${data.token}` },
        });
        const me = await meRes.json();
        setAuth(data.token, me.nickname, me.permissions);
        navigate(redirect || "/");
      } else {
        // 注册成功，自动切换到登录状态，邮箱保留，密码清空，昵称清空
        setIsLogin(true);
        setPassword("");
        setNickname("");
        setError("注册成功！请登录 🎉");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen relative overflow-hidden bg-background">
      {/* 背景浮动气泡动效 */}
      <motion.div
        animate={{ y: [0, -20, 0], scale: [1, 1.05, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/20 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ y: [0, 20, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-pink-500/10 rounded-full blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring" as const, stiffness: 200, damping: 20 }}
        className="w-[420px] glass-card rounded-[2.5rem] p-10 relative z-10"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4 text-primary">
            <Cat className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Swallow 记账
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            {isLogin ? "欢迎回来，今天也要好好存钱哦" : "开启你的可爱记账之旅"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />
            <Input
              type="email"
              placeholder="邮箱"
              autoComplete="new-email"
              className="pl-12 h-12 rounded-2xl bg-background/50 border-white/10"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {!isLogin && (
            <div className="relative">
              <User className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="你的昵称"
                className="pl-12 h-12 rounded-2xl bg-background/50 border-white/10"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
              />
            </div>
          )}

          <div className="relative">
            <Lock className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />
            <Input
              type="password"
              placeholder="密码"
              autoComplete="new-password"
              className="pl-12 h-12 rounded-2xl bg-background/50 border-white/10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p
              className={`text-sm text-center ${error.includes("成功") ? "text-emerald-500" : "text-rose-500"}`}
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full h-12 rounded-2xl text-base font-bold shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
            disabled={loading}
          >
            {loading ? "处理中..." : isLogin ? "进入系统" : "注 册"}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          {isLogin ? "还没有账号？" : "已经有账号了？"}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
            className="ml-1 text-primary font-bold hover:underline"
          >
            {isLogin ? "去注册" : "去登录"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

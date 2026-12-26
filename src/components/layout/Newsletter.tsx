import { useState } from "react";
import { toast } from "sonner";

export function Newsletter({ isDark = false }: { isDark?: boolean }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast.error("Enter a valid email address");
        setBusy(true);
        await new Promise((r) => setTimeout(r, 500));
        toast.success("You're in. Watch your inbox.");
        setEmail("");
        setBusy(false);
      }}
      className={`flex items-center gap-2 border-b pb-1.5 transition-colors duration-500 ${
        isDark
          ? "border-white/20 focus-within:border-white"
          : "border-black/15 focus-within:border-zinc-950"
      }`}
    >
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email for early drop access"
        className={`flex-1 min-w-0 bg-transparent py-1.5 outline-none text-xs transition-colors duration-500 ${
          isDark
            ? "text-white placeholder:text-zinc-500"
            : "text-zinc-950 placeholder:text-zinc-400"
        }`}
      />
      <button
        type="submit"
        disabled={busy}
        aria-label="Subscribe"
        className={`inline-flex items-center justify-center rounded-full px-3.5 h-7 font-mono text-[10px] font-medium tracking-[0.14em] uppercase disabled:opacity-40 transition-colors duration-300 shrink-0 ${
          isDark
            ? "bg-white text-zinc-950 hover:bg-zinc-200"
            : "bg-zinc-950 text-white hover:bg-zinc-800"
        }`}
      >
        {busy ? "…" : "Join"}
      </button>
    </form>
  );
}

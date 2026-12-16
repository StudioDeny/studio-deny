import { useState } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { toast } from "sonner";

export function Newsletter() {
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
      className="flex items-center border-b border-black/15 focus-within:border-zinc-950 transition-colors pb-1"
    >
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email for early drop access"
        className="flex-1 bg-transparent py-2 pr-2 outline-none text-xs text-zinc-950 placeholder:text-zinc-400"
      />
      <button
        type="submit"
        disabled={busy}
        aria-label="Subscribe"
        className="inline-flex items-center gap-1 text-[10.5px] font-medium tracking-[0.14em] uppercase text-zinc-950 hover:text-zinc-500 disabled:opacity-40 transition-colors shrink-0 py-1"
      >
        <span>{busy ? "…" : "Join"}</span>
        {!busy && <ArrowRight className="size-3" />}
      </button>
    </form>
  );
}

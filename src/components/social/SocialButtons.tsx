"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, MessageCircle, Plus } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { useViewer } from "@/components/events/hooks";
import { Button, LinkButton } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { canFollow, canStartThread, followId, threadId, type FollowTarget } from "@/lib/social";
import { targetName, type SendResult } from "@/store/socialSlice";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

export function sendError(r: SendResult): string {
  switch (r) {
    case "personal":
      return tx("No phone numbers, emails or addresses.");
    case "abusive":
      return tx("Not sent: breaks the guidelines.");
    case "long":
      return tx("Keep it under 1,000 characters.");
    case "blocked":
      return tx("This conversation is blocked.");
    case "denied":
      return tx("You can't send messages here.");
    default:
      return "";
  }
}

/** How many people follow a business or organiser. */
export function useFollowerCount(type: FollowTarget, targetId: string) {
  return useHayya((s) => s.follows.filter((f) => f.targetType === type && f.targetId === targetId).length);
}

export function FollowButton({ type, targetId, size = "md", className }: { type: FollowTarget; targetId: string; size?: "sm" | "md"; className?: string }) {
  const v = useViewer();
  const following = useHayya((s) => s.follows.some((f) => f.id === followId(v.userId, type, targetId)));
  const toggle = useHayya((s) => s.toggleFollow);
  if (!canFollow(v, type, targetId)) return null;
  return (
    <Button
      size={size}
      variant={following ? "secondary" : "dark"}
      aria-pressed={following}
      className={className}
      icon={following ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      onClick={() => {
        const now = toggle(type, targetId);
        toast(now ? tx("Following {v0}", { v0: tx(targetName(type, targetId)) }) : tx("Unfollowed {v0}", { v0: tx(targetName(type, targetId)) }), now ? tx("You'll hear about their new events.") : undefined, now ? "success" : "info");
      }}
    >
      {following ? tx("Following") : tx("Follow")}
    </Button>
  );
}

/** Residents can write to a business or organiser. Businesses and organisers only reply. */
export function MessageButton({ type, targetId, size = "md", className }: { type: FollowTarget; targetId: string; size?: "sm" | "md"; className?: string }) {
  const v = useViewer();
  const router = useRouter();
  const tid = threadId(v.userId, type, targetId);
  const exists = useHayya((s) => s.dmThreads.some((t) => t.id === tid));
  const start = useHayya((s) => s.startThread);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  if (!canStartThread(v, type, targetId)) return null;
  if (exists)
    return (
      <LinkButton href={`/messages/${tid}`} size={size} variant="secondary" className={className} icon={<MessageCircle className="h-4 w-4" />}>
        {tx("Message")}
      </LinkButton>
    );
  const name = tx(targetName(type, targetId));
  return (
    <>
      <Button size={size} variant="secondary" className={className} icon={<MessageCircle className="h-4 w-4" />} onClick={() => setOpen(true)}>
        {tx("Message")}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title={tx("Message {v0}", { v0: name })}
        footer={
          <Button
            variant="dark"
            disabled={!text.trim()}
            onClick={() => {
              const r = start(type, targetId, text);
              if (r.result === "ok" && r.threadId) {
                setOpen(false);
                setText("");
                router.push(`/messages/${r.threadId}`);
              } else setError(sendError(r.result));
            }}
          >
            {tx("Send")}
          </Button>
        }
      >
        <Textarea
          rows={4}
          value={text}
          maxLength={1000}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          placeholder={tx("Write a message")}
          aria-label={tx("Message")}
        />
        <p className={cx("mt-2 text-[12.5px]", error ? "text-red-700" : "text-ink-3")} role={error ? "alert" : undefined}>
          {error || tx("They see your profile name. No phone numbers or emails.")}
        </p>
      </Modal>
    </>
  );
}

export function FollowerCount({ type, targetId, className }: { type: FollowTarget; targetId: string; className?: string }) {
  const n = useFollowerCount(type, targetId);
  return <span className={cx("text-[13px] text-ink-3", className)}>{n === 1 ? tx("1 follower") : tx("{v0} followers", { v0: n })}</span>;
}

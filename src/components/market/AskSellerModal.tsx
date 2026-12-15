"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { useHayya } from "@/store/useHayya";
import { businessById } from "@/data/businesses";
import { tx } from "@/lib/i18n";

export function AskSellerModal({ open, onClose, businessId, about }: { open: boolean; onClose: () => void; businessId: string; about?: string }) {
  const send = useHayya((s) => s.sendQuestion);
  const biz = businessById(businessId);
  const [msg, setMsg] = useState(about ? `${tx("Hi! A question about “{v0}”:", { v0: about })} ` : "");
  const [err, setErr] = useState("");

  const submit = () => {
    if (msg.trim().length < 10) return setErr("Please write a little more so the seller can help.");
    send(businessId, msg.trim());
    toast(tx("Question sent"));
    setMsg("");
    setErr("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={tx("Ask {v0}", { v0: biz?.name ?? "the seller" })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          <Button onClick={submit} icon={<Send className="h-4 w-4" />}>
            {tx("Send question")}
          </Button>
        </>
      }
    >
      <Textarea label={tx("Your message")} rows={5} value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={600} error={err} />
    </Modal>
  );
}

"use client";

import { useState } from "react";
import { REPORT_REASONS } from "@/lib/roles";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** Report something to the moderators: a reason from the list, plus optional details. */
export function ReportDialog({ open, title, onClose, send }: { open: boolean; title: string; onClose: () => void; send: (reason: string, details: string) => Promise<unknown> }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setReason("");
    setDetails("");
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      title={tx(title)}
      description={tx("Moderators see your report. The person you report doesn't see who sent it.")}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            {tx("Cancel")}
          </Button>
          <Button
            variant="danger"
            disabled={!reason || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await send(reason, details.trim());
                toast(tx("Report sent"), tx("A moderator will look at it."));
                close();
              } catch (e) {
                toast((e as Error).message, undefined, "info");
              } finally {
                setBusy(false);
              }
            }}
          >
            {tx("Send report")}
          </Button>
        </div>
      }
    >
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-[13px] font-semibold text-ink">{tx("What's wrong?")}</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r} className={cx("flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[14px]", reason === r ? "border-ink bg-sand-50" : "border-line")}>
            <input type="radio" name="report-reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-terra-500" />
            {tx(r)}
          </label>
        ))}
      </fieldset>
      <Textarea className="mt-3" label="Details (optional)" rows={2} maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} />
    </Modal>
  );
}

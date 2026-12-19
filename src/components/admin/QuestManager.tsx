"use client";

import { useEffect, useState } from "react";
import { Archive, Pencil, Plus } from "lucide-react";
import { ApiError, api } from "@/lib/platform";
import { QUEST_ACTIVITIES, QUEST_ACTIVITY_IDS, questActive, type QuestActivity, type QuestInput, type QuestLike } from "@/lib/roles";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { fmtDate } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { ModPage, StatusTag, useApiData, useModMode } from "./kit";
import { useToday } from "./DemoModeration";
import { useHayya } from "@/store/useHayya";
import type { QuestSave } from "@/store/demoSlice";

type Quest = QuestLike & { createdAt: string; updatedAt: string };

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Weekly quests for Play: create, edit, publish, unpublish and archive. */
export function QuestManager() {
  const mode = useModMode();
  const demo = mode === "demo";
  const server = useApiData<{ quests: Quest[]; today: string }>(mode === "server" ? "/api/admin/quests" : null);
  const demoQuests = useHayya((s) => s.demoQuests);
  const saveDemo = useHayya((s) => s.saveDemoQuest);
  const setDemoStatus = useHayya((s) => s.setDemoQuestStatus);
  const seed = useHayya((s) => s.seedDemoQuests);
  useEffect(() => {
    if (demo) seed();
  }, [demo, seed]);
  const demoToday = useToday();
  const data = demo ? (demoToday ? { quests: demoQuests, today: demoToday } : null) : server.data;
  const error = demo ? "" : server.error;
  const reload = server.reload;
  const [tab, setTab] = useState<"live" | "scheduled" | "draft" | "past">("live");
  const [editing, setEditing] = useState<Quest | "new" | null>(null);
  const today = data?.today ?? "";
  const all = data?.quests ?? [];
  const groups = {
    live: all.filter((q) => questActive(q, today)),
    scheduled: all.filter((q) => q.status === "published" && q.startsOn > today),
    draft: all.filter((q) => q.status === "draft"),
    past: all.filter((q) => q.status === "archived" || (q.status === "published" && q.endsOn < today)),
  };
  const setStatus = async (q: Quest, status: Quest["status"]) => {
    if (demo) {
      const r = setDemoStatus(q.id, status);
      if (!r.ok) return void toast(Object.values(r.errors)[0] ? tx(Object.values(r.errors)[0]) : tx("Couldn't update the quest"), undefined, "info");
      toast(status === "published" ? tx("Published") : status === "archived" ? tx("Archived") : tx("Moved to drafts"));
      return;
    }
    try {
      await api(`/api/admin/quests/${q.id}`, { method: "PUT", body: { status } });
      toast(status === "published" ? tx("Published") : status === "archived" ? tx("Archived") : tx("Moved to drafts"));
      reload();
    } catch (e) {
      const err = e as ApiError;
      toast(Object.values(err.errors ?? {})[0] ? tx(Object.values(err.errors)[0]) : err.message, undefined, "info");
    }
  };
  return (
    <ModPage
      title="Weekly quests"
      description="Quests appear in Play while they run. Progress uses what Play already counts on each person's device."
      actions={
        <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing("new")}>
          {tx("New quest")}
        </Button>
      }
    >
      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "live", label: "Running now", count: groups.live.length },
          { id: "scheduled", label: "Scheduled", count: groups.scheduled.length },
          { id: "draft", label: "Drafts", count: groups.draft.length },
          { id: "past", label: "Ended or archived", count: groups.past.length },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !data ? (
        <div className="skeleton h-24 rounded-2xl" />
      ) : groups[tab].length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tx("No quests here.")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {groups[tab].map((q) => (
            <li key={q.id} className="flex flex-col rounded-2xl border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-ink">{tx(q.title)}</p>
                <StatusTag status={q.status === "published" && questActive(q, today) ? "active" : q.status} label={q.status === "published" ? (questActive(q, today) ? "Running" : q.startsOn > today ? "Scheduled" : "Ended") : q.status === "draft" ? "Draft" : "Archived"} />
              </div>
              <p className="user-text mt-1 text-[13.5px] text-ink-2">{tx(q.description)}</p>
              <p className="mt-2 text-[12.5px] text-ink-3">
                {tx(QUEST_ACTIVITIES[q.activity].label)} · ×{q.target} · {q.points} {tx("points")}
              </p>
              <p className="text-[12.5px] text-ink-3">
                {fmtDate(`${q.startsOn}T12:00:00+04:00`)} – {fmtDate(`${q.endsOn}T12:00:00+04:00`)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {q.status !== "archived" && (
                  <Button size="sm" variant="secondary" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEditing(q)}>
                    {tx("Edit")}
                  </Button>
                )}
                {q.status === "draft" && (
                  <Button size="sm" variant="olive" onClick={() => setStatus(q, "published")}>
                    {tx("Publish")}
                  </Button>
                )}
                {q.status === "published" && (
                  <Button size="sm" variant="secondary" onClick={() => setStatus(q, "draft")}>
                    {tx("Unpublish")}
                  </Button>
                )}
                {q.status !== "archived" && (
                  <Button size="sm" variant="ghost" icon={<Archive className="h-3.5 w-3.5" />} onClick={() => setStatus(q, "archived")}>
                    {tx("Archive")}
                  </Button>
                )}
                {q.status === "archived" && (
                  <Button size="sm" variant="secondary" onClick={() => setStatus(q, "draft")}>
                    {tx("Restore as draft")}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && today && (
        <QuestForm
          quest={editing === "new" ? null : editing}
          today={today}
          saveLocal={demo ? (v, status, id) => saveDemo(v, status, id) : undefined}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </ModPage>
  );
}

function QuestForm({ quest, today, onClose, onSaved, saveLocal }: { quest: Quest | null; today: string; onClose: () => void; onSaved: () => void; saveLocal?: (v: QuestInput, status: Quest["status"], id?: string) => QuestSave }) {
  const [v, setV] = useState<QuestInput>(
    quest ?? { title: "", description: "", activity: "events", target: 3, points: 100, startsOn: today, endsOn: addDays(today, 6) },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof QuestInput>(k: K, x: QuestInput[K]) => setV((o) => ({ ...o, [k]: x }));
  const save = async (publish: boolean) => {
    if (saveLocal) {
      const r = saveLocal(v, publish ? "published" : (quest?.status ?? "draft"), quest?.id);
      if (!r.ok) {
        setErrors(r.errors);
        return;
      }
      toast(publish ? tx("Published") : tx("Saved"));
      onSaved();
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      if (quest) await api(`/api/admin/quests/${quest.id}`, { method: "PUT", body: { ...v, status: publish ? "published" : quest.status } });
      else await api("/api/admin/quests", { body: { ...v, status: publish ? "published" : "draft" } });
      toast(publish ? tx("Published") : tx("Saved"));
      onSaved();
    } catch (e) {
      const err = e as ApiError;
      setErrors(err.errors ?? {});
      toast(err.message, undefined, "info");
    } finally {
      setBusy(false);
    }
  };
  const err = (k: string) => (errors[k] ? tx(errors[k]) : undefined);
  return (
    <Modal
      open
      onClose={onClose}
      title={quest ? tx("Edit quest") : tx("New quest")}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          {(!quest || quest.status === "draft") && (
            <Button variant="secondary" disabled={busy} onClick={() => save(false)}>
              {tx("Save draft")}
            </Button>
          )}
          <Button disabled={busy} onClick={() => save(true)}>
            {quest?.status === "published" ? tx("Save") : tx("Publish")}
          </Button>
        </div>
      }
    >
      <div className="grid gap-3">
        <Input label="Title" value={v.title} maxLength={60} onChange={(e) => set("title", e.target.value)} error={err("title")} />
        <Textarea label="What people do" rows={2} value={v.description} maxLength={200} onChange={(e) => set("description", e.target.value)} error={err("description")} />
        <Select label="What it counts" value={v.activity} onChange={(e) => set("activity", e.target.value as QuestActivity)} error={err("activity")}>
          {QUEST_ACTIVITY_IDS.map((a) => (
            <option key={a} value={a}>
              {tx(QUEST_ACTIVITIES[a].label)}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <Input label="How many times" type="number" min={1} max={20} value={v.target} onChange={(e) => set("target", Number(e.target.value))} error={err("target")} />
          <Input label="Points" type="number" min={10} max={500} step={10} value={v.points} onChange={(e) => set("points", Number(e.target.value))} error={err("points")} />
          <Input label="Starts" type="date" value={v.startsOn} onChange={(e) => set("startsOn", e.target.value)} error={err("startsOn")} />
          <Input label="Ends" type="date" value={v.endsOn} min={v.startsOn} onChange={(e) => set("endsOn", e.target.value)} error={err("endsOn")} />
        </div>
        <p className="text-[12px] text-ink-3">{tx("Dates are UAE time.")}</p>
      </div>
    </Modal>
  );
}

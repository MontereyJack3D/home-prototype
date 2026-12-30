"use client";

import { useState } from "react";
import type { Site } from "@/data/explore";
import { usePortfolio } from "@/lib/balanceService";
import { useRemoveAccess } from "@/lib/sites";
import { useAppStore, usePersona } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { secondaryCls } from "@/components/flow/kit";
import { ChoiceGroup } from "@/components/onboarding/parts";

/** What a connected site can do: change the account it sees, or take its access back. */
export function ManageSheet({ site, open, onClose, onRemoved }: { site: Site; open: boolean; onClose: () => void; onRemoved?: (msg: string) => void }) {
  const { data } = usePortfolio();
  const patch = useAppStore((s) => s.patch);
  const access = usePersona((p) => p.sites.find((x) => x.siteId === site.id));
  const offline = useAppStore((s) => s.condition === "offline");
  const remove = useRemoveAccess();
  const [said, setSaid] = useState("");
  if (!data || !access) return null;
  return (
    <BottomSheet open={open} onClose={onClose} title={site.name} inPhoneFrame>
      <div className="space-y-4">
        <p className="text-sm text-secondary">
          {access.canSpend ? `${access.access}, without asking again. If you no longer use it, remove that.` : "It can see one account. It can't move anything unless you approve it."}
        </p>
        {!access.canSpend && (
          <ChoiceGroup
            legend="Account it can see"
            name="site-account"
            layout="card"
            options={data.accounts.map((a) => ({ value: a.id, label: a.name }))}
            value={access.accountId ?? "main"}
            onChange={(accountId) => {
              const name = data.accounts.find((a) => a.id === accountId)!.name;
              patch((p) => ({ sites: p.sites.map((x) => (x.id === access.id ? { ...x, accountId, access: `Can see your ${name} address` } : x)) }));
              setSaid(`It now sees ${name}.`);
            }}
          />
        )}
        <p role="status" className={said ? "text-sm text-secondary" : "sr-only"}>
          {said}
        </p>
        <button
          type="button"
          disabled={offline}
          onClick={() => {
            const msg = remove(access);
            onClose();
            onRemoved?.(msg);
          }}
          className={secondaryCls}
        >
          {offline ? "You're offline. Connect to change this" : access.canSpend ? "Remove its access" : "Disconnect"}
        </button>
      </div>
    </BottomSheet>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SHOP } from "@/data/shop";
import { usePortfolio } from "@/lib/balanceService";
import { useRemoveAccess } from "@/lib/sites";
import { useAppStore, usePersona } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { secondaryCls } from "@/components/flow/kit";
import { CollapseIcon, ExpandIcon } from "@/components/icons";
import { ChoiceGroup } from "@/components/onboarding/parts";
import { ConnectSheet } from "@/components/sites/ConnectSheet";

/** Extension only: which site is on the page behind, what it can do, and full screen. */
export function SiteBar() {
  const router = useRouter();
  const ask = useAppStore((s) => s.siteAsk);
  const setAsk = useAppStore((s) => s.setSiteAsk);
  const full = useAppStore((s) => s.extensionFull);
  const setFull = useAppStore((s) => s.setExtensionFull);
  const access = usePersona((p) => p.sites.find((x) => x.siteId === SHOP.id));
  const close = () => setAsk(null);
  const buying = ask?.kind === "buy" ? ask.item : null;
  const linked = !!access;

  // Buying on a site that is already connected goes straight to the review.
  useEffect(() => {
    if (!buying || !linked) return;
    setAsk(null);
    router.push(`/checkout?item=${buying}`);
  }, [buying, linked, setAsk, router]);

  return (
    <>
      <div className="absolute inset-x-0 top-0 z-30 flex h-[52px] items-center gap-2 border-b border-border bg-surface pl-4 pr-1">
        <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${access ? "bg-gain" : "bg-muted"}`} />
        <span className="min-w-0 flex-1 text-sm leading-tight">
          <span className="block truncate font-medium">{SHOP.name}</span>
          <span className="block truncate text-xs text-muted">{access?.access ?? "Not connected. It can't see your wallet"}</span>
        </span>
        <button type="button" onClick={() => setAsk({ kind: access ? "manage" : "connect" })} className="min-h-[44px] shrink-0 px-2 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
          {access ? "Change" : "Connect"}
        </button>
        <button type="button" onClick={() => setFull(!full)} aria-label={full ? "Leave full screen" : "Open full screen"} className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-accent">
          {full ? <CollapseIcon size={18} /> : <ExpandIcon size={18} />}
        </button>
      </div>
      <ConnectSheet site={SHOP} open={ask?.kind === "connect" || (ask?.kind === "buy" && !linked)} onClose={close} onConnected={() => buying && router.push(`/checkout?item=${buying}`)} />
      <Manage open={ask?.kind === "manage" && linked} onClose={close} />
    </>
  );
}

function Manage({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = usePortfolio();
  const patch = useAppStore((s) => s.patch);
  const access = usePersona((p) => p.sites.find((x) => x.siteId === SHOP.id));
  const offline = useAppStore((s) => s.condition === "offline");
  const remove = useRemoveAccess();
  const [said, setSaid] = useState("");
  if (!data || !access) return null;
  const sees = access.accountId ?? "main";
  return (
    <BottomSheet open={open} onClose={onClose} title={SHOP.name} inPhoneFrame>
      <div className="space-y-4">
        <p className="text-sm text-secondary">It can see one account. It can&apos;t move anything unless you approve it.</p>
        <ChoiceGroup
          legend="Account it can see"
          name="site-account"
          layout="card"
          options={data.accounts.map((a) => ({ value: a.id, label: a.name }))}
          value={sees}
          onChange={(accountId) => {
            const name = data.accounts.find((a) => a.id === accountId)!.name;
            patch((p) => ({ sites: p.sites.map((x) => (x.id === access.id ? { ...x, accountId, access: `Can see your ${name} address` } : x)) }));
            setSaid(`It now sees ${name}.`);
          }}
        />
        <p role="status" className={said ? "text-sm text-secondary" : "sr-only"}>
          {said}
        </p>
        <button
          type="button"
          disabled={offline}
          onClick={() => {
            remove(access);
            onClose();
          }}
          className={secondaryCls}
        >
          {offline ? "You're offline. Connect to disconnect it" : "Disconnect"}
        </button>
      </div>
    </BottomSheet>
  );
}

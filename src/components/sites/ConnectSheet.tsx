"use client";

import type { Site } from "@/data/explore";
import { useConnectSite } from "@/lib/sites";
import { useAppStore } from "@/lib/store";
import { usePortfolio } from "@/lib/balanceService";
import { BottomSheet } from "@/components/BottomSheet";
import { AlertTriangleIcon, CheckIcon } from "@/components/icons";
import { primaryCls, secondaryCls } from "@/components/flow/kit";

/** What a site gets when it connects, asked the same way everywhere. */
export function ConnectSheet({ site, open, onClose, onConnected }: { site: Site; open: boolean; onClose: () => void; onConnected?: () => void }) {
  const connect = useConnectSite();
  const offline = useAppStore((s) => s.condition === "offline");
  const { data } = usePortfolio();
  return (
    <BottomSheet open={open} onClose={onClose} title={`Connect to ${site.name}?`} inPhoneFrame>
      <div className="space-y-4">
        <p className="text-sm text-muted">
          {site.host}
          {data && ` · ${data.accountName}`}
        </p>
        <ul className="space-y-3 rounded-card border border-border bg-raised p-4 text-sm">
          <li className="flex gap-3">
            <CheckIcon size={18} strokeWidth={2.25} className="shrink-0 text-gain" />
            It can see your address and what you hold
          </li>
          <li className="flex gap-3">
            <AlertTriangleIcon size={18} className="shrink-0 text-warning" />
            It can&apos;t move anything unless you approve it
          </li>
        </ul>
        <button
          type="button"
          disabled={offline}
          className={primaryCls}
          onClick={() => {
            connect(site);
            onClose();
            onConnected?.();
          }}
        >
          {offline ? "You're offline. Connect to continue" : "Connect"}
        </button>
        <button type="button" onClick={onClose} className={secondaryCls}>
          Not now
        </button>
      </div>
    </BottomSheet>
  );
}

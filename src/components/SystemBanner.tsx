import { AlertTriangleIcon, ShieldIcon } from "@/components/icons";

export type SystemBannerProps = {
  /** safety: a risk to the user's funds. incident: a live service problem. Never promos. */
  variant: "safety" | "incident";
  message: string;
  action?: { label: string; href?: string; onClick?: () => void };
};

const STYLES = {
  safety: { box: "border-loss/50 bg-loss/10", icon: "text-loss", Icon: ShieldIcon, label: "Safety alert" },
  incident: { box: "border-warning/40 bg-warning/10", icon: "text-warning", Icon: AlertTriangleIcon, label: "Service incident" },
} as const;

/** Above the balance. Only for safety alerts and live incidents. */
export function SystemBanner({ variant, message, action }: SystemBannerProps) {
  const s = STYLES[variant];
  const Icon = s.Icon;
  const actionCls = "mt-1 inline-flex min-h-[44px] items-center font-medium text-accent";

  return (
    <div
      role={variant === "safety" ? "alert" : "status"}
      className={`flex gap-3 rounded-card border p-3 text-sm text-fg ${s.box}`}
    >
      <Icon size={18} className={`mt-0.5 shrink-0 ${s.icon}`} />
      <div>
        <span className="sr-only">{s.label}: </span>
        <p>{message}</p>
        {action &&
          (action.href ? (
            <a href={action.href} className={actionCls}>
              {action.label}
            </a>
          ) : (
            <button type="button" onClick={action.onClick} className={actionCls}>
              {action.label}
            </button>
          ))}
      </div>
    </div>
  );
}

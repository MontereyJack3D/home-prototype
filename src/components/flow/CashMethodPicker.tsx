"use client";

import { CASH_METHODS, type CashMethod } from "@/lib/cashOut";
import { ChoiceGroup } from "@/components/onboarding/parts";

export function CashMethodPicker({ value, onChange }: { value: CashMethod; onChange: (m: CashMethod) => void }) {
  return <ChoiceGroup legend="Cash goes to" name="cash-method" layout="card" options={CASH_METHODS.map((c) => ({ value: c.id, label: c.label, hint: c.hint }))} value={value} onChange={onChange} />;
}

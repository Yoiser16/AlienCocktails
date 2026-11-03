import { Suspense } from "react";
import { loadBoard } from "@/domains/ordering/kitchen.service";
import { getAdmin, requireOperator } from "@/domains/staff/staff.service";
import { KitchenBoard } from "@/features/kds/board";
import { UfoIcon } from "@/ui/icons";
import {
  changeStatusAction,
  loadAvailabilityAction,
  loadBoardAction,
  markPaidAction,
  pinLogoutAction,
  proofUrlAction,
  setAvailabilityAction,
} from "../actions";

export default function KitchenPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <UfoIcon className="h-12 w-20 animate-pulse text-neon" />
        </div>
      }
    >
      <Kitchen />
    </Suspense>
  );
}

async function Kitchen() {
  const operator = await requireOperator();
  const [board, admin] = await Promise.all([loadBoard(), getAdmin()]);
  return (
    <KitchenBoard
      initial={board}
      operatorName={operator.name}
      canOpenPanel={admin !== null}
      actions={{
        load: loadBoardAction,
        change: changeStatusAction,
        markPaid: markPaidAction,
        proofUrl: proofUrlAction,
        loadAvailability: loadAvailabilityAction,
        setAvailability: setAvailabilityAction,
        logout: pinLogoutAction,
      }}
    />
  );
}

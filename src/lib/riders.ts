// Riders belong to one university each: a rider never carries an order from another campus.
export type RiderLike = { id: string; university_id: string; is_active: boolean };
export type RiderOrder = { fulfilment: string; university_id: string; status: string };

export function campusRiders<T extends RiderLike>(riders: T[], universityId: string): T[] {
  return riders.filter((r) => r.is_active && r.university_id === universityId);
}

// Why a rider can't take an order, or null when they can.
export function riderProblem(order: RiderOrder, rider: RiderLike): string | null {
  if (order.fulfilment !== "delivery") return "Pickup orders don't need a rider";
  if (order.status === "completed" || order.status === "cancelled")
    return "This order is already closed";
  if (rider.university_id !== order.university_id) return "This rider works on a different campus";
  if (!rider.is_active) return "This rider is not active";
  return null;
}

// When a campus has exactly one active rider, delivery orders go to that rider automatically.
export function autoRider<T extends RiderLike>(order: RiderOrder, riders: T[]): T | null {
  if (order.fulfilment !== "delivery") return null;
  const available = campusRiders(riders, order.university_id);
  const only = available[0];
  return available.length === 1 && only ? only : null;
}

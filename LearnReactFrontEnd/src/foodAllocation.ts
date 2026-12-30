export type FoodBid = {
  growthCapacity: number
  maintenanceNeed: number
}

export function allocateFood(available: number, bids: FoodBid[]): number[] {
  // Maintenance can exceed normal contact-based intake; extra food cannot.
  const priority = bids.map(bid => bid.maintenanceNeed)
  const priorityDemand = priority.reduce((sum, amount) => sum + amount, 0)
  const priorityBudget = Math.min(available, priorityDemand)
  const allocated = priority.map(amount => priorityDemand ? amount * priorityBudget / priorityDemand : 0)
  const remaining = bids.map((bid, index) => Math.max(0, bid.growthCapacity - allocated[index]))
  const remainingDemand = remaining.reduce((sum, amount) => sum + amount, 0)
  const growthBudget = Math.min(available - priorityBudget, remainingDemand)

  return allocated.map((amount, index) =>
    amount + (remainingDemand ? remaining[index] * growthBudget / remainingDemand : 0)
  )
}

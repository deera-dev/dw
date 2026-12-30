import { type QueryKey, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/shared/query-keys'

const PLAN_KEYS = [
  queryKeys.moneyPlan,
  queryKeys.planAutomation,
  queryKeys.moneyTodo,
  queryKeys.purchaseAdvice,
]

export const KEYS_BY_TABLE: Record<string, QueryKey[]> = {
  transactions: [
    queryKeys.transactions,
    queryKeys.allTransactions,
    queryKeys.monthlySummary,
    queryKeys.balance,
    queryKeys.currentMonthExpense,
    ...PLAN_KEYS,
  ],
  accounts: [queryKeys.accounts, queryKeys.balance, queryKeys.planAutomation],
  account_transfers: [queryKeys.accountTransfers],
  money_entries: [
    queryKeys.openMoneyEntries,
    queryKeys.automaticEntries,
    queryKeys.moneyTodo,
    queryKeys.itemPrices,
  ],
  money_day_checks: [queryKeys.moneyDayChecks],
  purchases: [queryKeys.purchases, queryKeys.moneyTodo],
  assistant_settings: [queryKeys.assistantSettings, queryKeys.purchaseAdvice],
  budget_settings: PLAN_KEYS,
  pockets: PLAN_KEYS,
  pocket_categories: PLAN_KEYS,
  pocket_allocations: PLAN_KEYS,
  mail_items: [queryKeys.mailItems],
  mail_origins: [queryKeys.mailOrigins],
  transfer_rules: [queryKeys.transferRules],
  category_rules: [queryKeys.categoryRules],
  known_parties: [queryKeys.knownParties],
  shop_categories: [queryKeys.shopCategories],
  profiles: [queryKeys.profiles],
  meal_plans: [
    queryKeys.mealPlans,
    queryKeys.todayMeals,
    queryKeys.menuAutomation,
    queryKeys.orderIdeas,
  ],
  food_orders: [queryKeys.orderIdeas],
  order_skips: [queryKeys.orderIdeas],
  recipes: [queryKeys.recipes, queryKeys.menuAutomation],
  shopping_items: [queryKeys.shoppingItems, queryKeys.staples],
  staples: [queryKeys.staples],
  staple_signs: [queryKeys.staples],
  item_prices: [queryKeys.itemPrices, queryKeys.staples],
  reminders: [queryKeys.reminders, queryKeys.occurrences, queryKeys.todayReminders],
  water_logs: [queryKeys.waterToday],
  travel_plans: [queryKeys.travelPlans],
  travel_wishlist: [queryKeys.travelWishlist],
  travel_checklist_items: [queryKeys.travelChecklist],
  locations: [queryKeys.locations],
  saved_places: [queryKeys.savedPlaces],
  notes: [queryKeys.notes],
  errands: [queryKeys.errands],
  household_facts: [queryKeys.householdFacts],
  documents: [queryKeys.documents],
  activity_log: [queryKeys.activityLog],
  weight_logs: [queryKeys.weights],
  blood_pressure_logs: [queryKeys.pressures],
  smoking_logs: [queryKeys.smoking],
  exercise_logs: [queryKeys.exercises],
  pregnancy_profile: [queryKeys.pregnancyProfile],
  pregnancy_checklist_items: [queryKeys.pregnancyChecklist],
  pregnancy_emergency_contacts: [queryKeys.pregnancyContacts],
}

export function useRealtimeSync(enabled: boolean) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled) return
    const channel = supabase
      .channel('dw-shared-data')
      .on('postgres_changes', { event: '*', schema: 'public' }, ({ table }) => {
        for (const queryKey of KEYS_BY_TABLE[table] ?? []) {
          queryClient.invalidateQueries({ queryKey })
        }
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [enabled, queryClient])
}

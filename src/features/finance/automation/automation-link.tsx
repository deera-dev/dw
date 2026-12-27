import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { useCategoryRules, useMailOrigins, useTransferRules } from './use-automation'

export function AutomationLink() {
  const { data: origins = [] } = useMailOrigins()
  const { data: transferRules = [] } = useTransferRules()
  const { data: categoryRules = [] } = useCategoryRules()
  if (origins.length + transferRules.length + categoryRules.length === 0) return null
  return (
    <Link to="/money/automation" className="pill mx-gutter mt-4">
      {messages.automation.title}
    </Link>
  )
}

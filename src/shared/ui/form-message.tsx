export function FormMessage({
  problem,
  success = null,
}: {
  problem: string | null
  success?: string | null
}) {
  if (problem) {
    return (
      <p role="alert" className="text-danger">
        {problem}
      </p>
    )
  }
  return success ? <p role="status">{success}</p> : null
}

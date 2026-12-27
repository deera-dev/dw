export function PageTitle({ title }: { title: string }) {
  return (
    <h1 className="px-gutter pt-6 pb-3 font-extrabold text-title tracking-tight">
      {title}
    </h1>
  )
}

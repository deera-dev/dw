export function PageTitle({ title }: { title: string }) {
  return (
    <h1 className="px-gutter pt-5 pb-2 font-extrabold text-title tracking-tight">
      {title}
    </h1>
  )
}

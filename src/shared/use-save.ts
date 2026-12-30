import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'

export function useSave<Input, Output>(
  save: (input: Input) => Promise<Output>,
  changedKeys: QueryKey[],
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: () =>
      Promise.all(
        changedKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  })
}

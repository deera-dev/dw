import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'

export function useSave<Input>(
  save: (input: Input) => Promise<unknown>,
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

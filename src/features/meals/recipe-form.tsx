import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { TextArea } from '@/shared/ui/text-area'
import { useAddRecipe, useDeleteRecipe, useUpdateRecipe } from './use-meals'

type RecipeFormProps = {
  recipe?: Tables<'recipes'>
  onClose: () => void
  onRemoved?: (() => void) | undefined
}

export function RecipeForm({ recipe, onClose, onRemoved }: RecipeFormProps) {
  const userId = useUserId()
  const addRecipe = useAddRecipe()
  const updateRecipe = useUpdateRecipe()
  const deleteRecipe = useDeleteRecipe()
  const [name, setName] = useState(recipe?.name ?? '')
  const [ingredients, setIngredients] = useState(recipe?.ingredients ?? '')
  const [instructions, setInstructions] = useState(recipe?.instructions ?? '')

  function save() {
    if (!name.trim()) return messages.meals.recipeNameMissing
    const values = {
      name: name.trim(),
      ingredients: ingredients.trim() || null,
      instructions: instructions.trim() || null,
    }
    if (recipe) return updateRecipe.mutateAsync({ id: recipe.id, patch: values })
    return addRecipe.mutateAsync({ created_by: userId, ...values })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      onRemoved={onRemoved}
      removal={
        recipe && {
          question: `${messages.meals.deleteRecipe} ${recipe.name}`,
          remove: () => deleteRecipe.mutateAsync(recipe.id),
        }
      }
    >
      <Field
        label={messages.meals.recipeName}
        autoComplete="off"
        value={name}
        onChange={({ target }) => setName(target.value)}
      />
      <TextArea
        label={messages.meals.ingredients}
        value={ingredients}
        onChange={({ target }) => setIngredients(target.value)}
      />
      <TextArea
        label={messages.meals.instructions}
        value={instructions}
        onChange={({ target }) => setInstructions(target.value)}
      />
    </EntryForm>
  )
}

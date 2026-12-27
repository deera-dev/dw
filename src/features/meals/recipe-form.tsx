import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { TextArea } from '@/shared/ui/text-area'
import { type RecipeHelp, useRecipeHelp } from './recipe-help'
import { useAddRecipe, useDeleteRecipe, useUpdateRecipe } from './use-meals'

const text = messages.meals.help

type RecipeFormProps = {
  recipe?: Tables<'recipes'> | undefined
  help?: RecipeHelp | undefined
  onClose: () => void
  onRemoved?: (() => void) | undefined
}

export function RecipeForm({ recipe, help, onClose, onRemoved }: RecipeFormProps) {
  const userId = useUserId()
  const addRecipe = useAddRecipe()
  const updateRecipe = useUpdateRecipe()
  const deleteRecipe = useDeleteRecipe()
  const askHelp = useRecipeHelp()
  const [name, setName] = useState(recipe?.name ?? help?.name ?? '')
  const [ingredients, setIngredients] = useState(
    recipe?.ingredients || help?.ingredients || '',
  )
  const [instructions, setInstructions] = useState(
    recipe?.instructions || help?.instructions || '',
  )
  const isHelped = Boolean(help ?? askHelp.data)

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

  function fillIn() {
    askHelp.mutate(name, {
      onSuccess: (filled) => {
        setIngredients((typed) => typed.trim() || filled.ingredients)
        setInstructions((typed) => typed.trim() || filled.instructions)
      },
    })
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
      {name.trim() && !ingredients.trim() ? (
        <Button quiet className="bg-raised" busy={askHelp.isPending} onClick={fillIn}>
          {text.fill}
        </Button>
      ) : null}
      <FormMessage problem={askHelp.error?.message ?? null} />
      {isHelped ? <p className="text-muted">{text.check}</p> : null}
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

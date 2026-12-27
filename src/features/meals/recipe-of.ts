type Meal = { recipe_id: string | null; menu_description: string }
type Recipe = { id: string; name: string }

const keyOf = (name: string) => name.trim().toLowerCase()

export function recipeOf<Known extends Recipe>(
  { recipe_id: id, menu_description: menu }: Meal,
  recipes: Known[],
): Known | undefined {
  return id
    ? recipes.find((recipe) => recipe.id === id)
    : recipes.find(({ name }) => keyOf(name) === keyOf(menu))
}

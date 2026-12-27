import { Ionicons } from '@expo/vector-icons'
import { FlatList, Pressable, View } from 'react-native'
import { confirmAction } from '../../../shared/lib/confirm'
import { messages } from '../../../shared/messages'
import { colors } from '../../../shared/theme/colors'
import type { Tables } from '../../../shared/types/database'
import Button from '../../../shared/ui/Button'
import EmptyState from '../../../shared/ui/EmptyState'
import { Text } from '../../../shared/ui/Text'
import AddRecipeModal from '../components/AddRecipeModal'
import { useDeleteRecipe, useRecipes, useToggleFavoriteRecipe } from '../hooks/useRecipes'
import { useRecipeFormStore } from '../store/recipeFormStore'

export default function RecipesScreen() {
  const { data: recipes = [] } = useRecipes()
  const openModal = useRecipeFormStore((s) => s.openModal)
  const openEditModal = useRecipeFormStore((s) => s.openEditModal)
  const toggleFavorite = useToggleFavoriteRecipe()
  const deleteRecipe = useDeleteRecipe()

  function handleDelete(item: Tables<'recipes'>) {
    confirmAction({
      title: 'Hapus resep?',
      message: item.name,
      onConfirm: () => deleteRecipe.mutate(item.id),
    })
  }

  return (
    <View className="flex-1 bg-surface">
      <FlatList
        data={recipes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View className="mb-2.5 flex-row items-center justify-between rounded-xl bg-raised p-3.5">
            <Pressable
              onPress={() => openEditModal(item)}
              className="flex-1 flex-row items-center gap-3 pr-3"
            >
              <View className="h-9 w-9 items-center justify-center rounded-full bg-line">
                <Ionicons name="restaurant-outline" size={16} color={colors.ink} />
              </View>
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-ink">{item.name}</Text>
                {item.ingredients ? (
                  <Text className="mt-0.5 text-xs text-muted" numberOfLines={1}>
                    {item.ingredients}
                  </Text>
                ) : null}
                <Text className="mt-1 text-[10px] text-faint">ketuk untuk edit</Text>
              </View>
            </Pressable>
            <Pressable
              onPress={() =>
                toggleFavorite.mutate({ id: item.id, isFavorite: !item.is_favorite })
              }
              className="h-9 w-9 items-center justify-center"
            >
              <Ionicons
                name={item.is_favorite ? 'star' : 'star-outline'}
                size={22}
                color={item.is_favorite ? colors.action : colors.faint}
              />
            </Pressable>
            <Pressable
              hitSlop={10}
              onPress={() => handleDelete(item)}
              className="h-9 w-9 items-center justify-center"
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={<EmptyState text="Belum ada resep tersimpan." />}
      />

      <Button
        className="mx-5 my-3"
        label={messages.actions.addRecipe}
        onPress={openModal}
      />

      <AddRecipeModal />
    </View>
  )
}

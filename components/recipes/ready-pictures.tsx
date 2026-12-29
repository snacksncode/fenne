import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { unique } from 'remeda';
import { ReadyPatterns } from '@/components/ui/pattern';
import { ReadySigns } from '@/components/ui/dish-signs';
import { type RecipeDTO, useRecipes } from '@/data/recipes';
import { inIdleTurn, FIRST_PAUSE } from '@/hooks/use-idle-turn';
import { signsOf } from '@/lib/dish-signs';
import { makeReady, MOST_READY } from '@/lib/ready-photos';

/** The pictures of all the recipes, before any list shows them, so that a card is never there without its picture. */
export function ReadyPictures() {
  const { data: recipes } = useRecipes();
  // iOS empties the memory of an app that is not seen.
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => state === 'active' && setVisit((now) => now + 1));
    return () => listener.remove();
  }, []);
  const [shown, setShown] = useState<RecipeDTO[]>();
  useEffect(() => (recipes ? inIdleTurn(() => setShown(recipes), FIRST_PAUSE) : undefined), [recipes]);
  useEffect(() => {
    if (!shown) return;
    let isOver = false;
    void (async () => {
      for (const recipe of shown.filter(({ photo_id }) => photo_id !== null).slice(0, MOST_READY)) {
        if (isOver) return;
        await makeReady(recipe);
      }
    })();
    return () => {
      isOver = true;
    };
  }, [shown, visit]);
  if (!shown) return null;
  return (
    <View key={visit} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.hidden}>
      <ReadySigns signs={unique(shown.flatMap(signsOf))} />
      <ReadyPatterns />
    </View>
  );
}

const s = StyleSheet.create({
  hidden: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});

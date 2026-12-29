import { Link } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { ActivityIndicator, Keyboard, StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { PICTURE } from '@/components/recipes/columns';
import type { RecipeCardProps } from '@/components/recipes/recipe-card';
import { isSame } from '@/components/recipes/recipe-groups';
import { SignPattern, useSignPaper } from '@/components/ui/dish-signs';
import { Whole } from '@/components/ui/dish-paper';
import { Pattern } from '@/components/ui/pattern';
import { FoundName } from '@/components/ui/found';
import { RecipePhoto, useHasPhoto } from '@/components/ui/recipe-photo';
import { PATTERN_SHADE, patternShade, signPattern } from '@/constants/colors';
import { CARD_RADIUS } from '@/constants/design';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { signsOf } from '@/lib/dish-signs';
import { linkTo } from '@/lib/navigation';
import { tied } from '@/utils/tied';

/** Around a photo, which has the same corners as the card, only so much smaller. */
const INSET = 8;
const PHOTO_RADIUS = CARD_RADIUS - INSET;

/** From the end of the card, wider than any phone. The edges cut the signs through the middle, never so that only a line of one is left. */
const SIGNS = { top: -6, right: 0, bottom: 0, width: 501 };
/** From the side of the card to where its words end. */
const AT_WORDS = PICTURE - 12;

/** A recipe as a low card from side to side: its name, and its photo or main ingredients at the end. */
export function RowCard({ item, time, query, pick }: RecipeCardProps) {
  const c = useColors();
  const paperOf = useSignPaper();
  const recipe = 'recipe' in item ? item.recipe : undefined;
  const { hasPhoto, onLost } = useHasPhoto(recipe);
  const signs = recipe ? signsOf(recipe) : [];
  const meals = useMealColors();
  // Of a dish whose ingredients say nothing, as on a tile.
  const ofTime = time === 'none' ? { paper: c.tile, outline: c.cardOutline } : { paper: meals[time].tile, outline: meals[time].outline };
  const { paper, outline } = !recipe ? { paper: c.card, outline: c.cardOutline } : signs[0] ? paperOf(signs[0], recipe.name) : ofTime;
  const name = recipe ? recipe.name.trim() : pick && 'name' in item ? pick.nameOf(item.name) : '';
  const foundBy = 'recipe' in item ? item.ingredients.join(', ') : '';
  const isSaving = !!pick?.saving && isSame(pick.saving, item);
  const card = (
    <Whole
      isSmall
      color={paper}
      accessibilityLabel={[name, foundBy].filter(Boolean).join(', ')}
      accessibilityState={{ busy: isSaving }}
      onPress={pick && (() => pick.onPick(item))}
    >
      <View style={StyleSheet.absoluteFill}>
        {recipe && hasPhoto && (
          <View style={s.photo}>
            <RecipePhoto recipe={recipe} size="full" onLost={onLost} style={StyleSheet.absoluteFill} />
            <View style={[StyleSheet.absoluteFill, s.photoEdge, { borderColor: c.photoOutline }]} />
          </View>
        )}
        {recipe && !hasPhoto && (signs.length > 0 || time !== 'none') && (
          <View style={s.pattern}>
            <View style={s.signs}>{signs.length > 0 ? <SignPattern signs={signs} /> : time !== 'none' && <Pattern category={time} opacity={signPattern} />}</View>
            <View style={[s.shade, { experimental_backgroundImage: patternShade(paper, 'left') }]} />
          </View>
        )}
        <View style={s.words}>
          <Text variant="cardDish">{recipe ? <FoundName query={query}>{tied(name)}</FoundName> : name}</Text>
          {!!foundBy && <Text variant="subheadline" numberOfLines={1} color="onSurfaceMuted"><FoundName query={query}>{foundBy}</FoundName></Text>}
        </View>
        <View pointerEvents="none" style={s.sign}>
          {isSaving ? <ActivityIndicator color={c.onSurface} /> : !recipe && <Plus size={24} color={c.accentIcon} strokeWidth={2.4} />}
        </View>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.edge, { borderColor: outline }]} />
      </View>
    </Whole>
  );
  return recipe && !pick ? <Link asChild {...linkTo(`/recipe/${recipe.id}`, Keyboard.dismiss)}><Link.AppleZoom>{card}</Link.AppleZoom></Link> : card;
}

const s = StyleSheet.create({
  pattern: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  photo: { position: 'absolute', top: INSET, bottom: INSET, right: INSET, width: PICTURE - 3 * INSET, borderRadius: PHOTO_RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
  photoEdge: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PHOTO_RADIUS, borderCurve: 'continuous' },
  signs: { position: 'absolute', ...SIGNS },
  shade: { position: 'absolute', top: 0, left: 0, bottom: 0, right: AT_WORDS - PATTERN_SHADE },
  words: { position: 'absolute', left: 18, right: AT_WORDS, top: 0, bottom: 0, justifyContent: 'center', gap: 4 },
  sign: { position: 'absolute', right: 18, top: 0, bottom: 0, justifyContent: 'center' },
  edge: { borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous' },
});

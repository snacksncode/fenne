import { Link } from 'expo-router';
import { Keyboard, StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { PICTURE } from '@/components/recipes/columns';
import type { RecipeCardProps } from '@/components/recipes/recipe-card';
import { SignPattern, useSignPaper } from '@/components/ui/dish-signs';
import { Whole } from '@/components/ui/dish-paper';
import { Pattern } from '@/components/ui/pattern';
import { FoundName } from '@/components/ui/found';
import { RecipePhoto, useHasPhoto } from '@/components/ui/recipe-photo';
import { PATTERN_SHADE, patternShade, signPattern } from '@/constants/colors';
import { LOW_RADIUS } from '@/constants/design';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { signsOf } from '@/lib/dish-signs';
import { linkTo } from '@/lib/navigation';
import { tied } from '@/utils/tied';

/** Around a photo, which has the same corners as the card, only so much smaller. */
const INSET = 6;
const PHOTO_RADIUS = LOW_RADIUS - INSET;

/** From the end of the card, wider than any phone. The edges cut the signs through the middle, never so that only a line of one is left. */
const SIGNS = { top: -6, right: 0, bottom: 0, width: 501 };
/** From the side of the card to where its words end. */
const AT_WORDS = PICTURE - 12;

/** A recipe as a low card from side to side: its name, and its photo or main ingredients at the end. */
export function RowCard({ item: { recipe, ingredients }, time, query, onPick }: RecipeCardProps) {
  const c = useColors();
  const paperOf = useSignPaper();
  const { hasPhoto, onLost } = useHasPhoto(recipe);
  const signs = signsOf(recipe);
  const meals = useMealColors();
  // Of a dish whose ingredients say nothing, as on a tile.
  const ofTime = time === 'none' ? { paper: c.tile, outline: c.cardOutline } : { paper: meals[time].tile, outline: meals[time].outline };
  const { paper, outline } = signs[0] ? paperOf(signs[0], recipe.name) : ofTime;
  const name = recipe.name.trim();
  const foundBy = ingredients.join(', ');
  const card = (
    <Whole
      isSmall
      radius={LOW_RADIUS}
      color={paper}
      accessibilityLabel={[name, foundBy].filter(Boolean).join(', ')}
      onPress={onPick && (() => onPick(recipe))}
    >
      <View style={StyleSheet.absoluteFill}>
        {hasPhoto && (
          <View style={s.photo}>
            <RecipePhoto recipe={recipe} size="card" onLost={onLost} style={StyleSheet.absoluteFill} />
            <View style={[StyleSheet.absoluteFill, s.photoEdge, { borderColor: c.photoOutline }]} />
          </View>
        )}
        {!hasPhoto && (signs.length > 0 || time !== 'none') && (
          <View style={s.pattern}>
            <View style={s.signs}>{signs.length > 0 ? <SignPattern isWide signs={signs} /> : time !== 'none' && <Pattern category={time} opacity={signPattern} />}</View>
            <View style={[s.shade, { experimental_backgroundImage: patternShade(paper, 'left') }]} />
          </View>
        )}
        <View style={s.words}>
          <Text variant="cardDish"><FoundName query={query}>{tied(name)}</FoundName></Text>
          {!!foundBy && <Text variant="subheadline" numberOfLines={1} color="onSurfaceMuted"><FoundName query={query}>{foundBy}</FoundName></Text>}
        </View>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.edge, { borderColor: outline }]} />
      </View>
    </Whole>
  );
  return !onPick ? <Link asChild {...linkTo(`/recipe/${recipe.id}`, Keyboard.dismiss)}><Link.AppleZoom>{card}</Link.AppleZoom></Link> : card;
}

const s = StyleSheet.create({
  pattern: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  photo: { position: 'absolute', top: INSET, bottom: INSET, right: INSET, width: PICTURE - 3 * INSET, borderRadius: PHOTO_RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
  photoEdge: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PHOTO_RADIUS, borderCurve: 'continuous' },
  signs: { position: 'absolute', ...SIGNS },
  shade: { position: 'absolute', top: 0, left: 0, bottom: 0, right: AT_WORDS - PATTERN_SHADE },
  words: { position: 'absolute', left: 18, right: AT_WORDS, top: 0, bottom: 0, justifyContent: 'center', gap: 4 },
  edge: { borderWidth: 1, borderRadius: LOW_RADIUS, borderCurve: 'continuous' },
});

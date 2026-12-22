import { SheetRegister } from '@/lib/sheet-context';

import {
  AisleCategory,
  IngredientFormData,
  MealType,
  MealEntryDTO,
  ProductDTO,
  RecipeDTO,
} from '@/api/types';

import { SelectUnitSheet } from '@/components/bottomSheets/select-unit-sheet';
import { Unit } from '@/lib/quantity';
import { SelectCategorySheet } from '@/components/bottomSheets/select-category-sheet';
import { EditIngredientSheet } from '@/components/bottomSheets/edit-ingredient-sheet';
import { ScheduleMealSheet } from '@/components/bottomSheets/schedule-meal-sheet';
import { RecipeOptionsSheet } from '@/components/bottomSheets/recipe-options-sheet';
import { LeaveFamilySheet } from '@/components/bottomSheets/leave-family-sheet';
import { ChangePasswordSheet } from '@/components/bottomSheets/change-password-sheet';
import { ChangeDetailsSheet } from '@/components/bottomSheets/change-details-sheet';
import { EditMealSheet } from '@/components/bottomSheets/edit-meal-sheet';
import { InviteFamilyMemberSheet } from '@/components/bottomSheets/invite-family-member-sheet';
import { SelectDateSheet } from '@/components/bottomSheets/select-date-sheet';
import { TutorialSheet } from '@/components/bottomSheets/tutorial-sheet';
import { ConvertGuestSheet } from '@/components/bottomSheets/convert-guest-sheet';
import { DeleteAccountSheet } from '@/components/bottomSheets/delete-account-sheet';
import { RecipeFilterSheet, MealFilter } from '@/components/bottomSheets/recipe-filter-sheet';
import { ProductEditSheet } from '@/components/bottomSheets/product-edit-sheet';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'select-unit-sheet': {
      data: { unit: Unit };
      result: Unit;
    };
    'select-category-sheet': {
      result: AisleCategory;
    };
    'edit-ingredient-sheet': {
      data: { ingredient?: IngredientFormData };
      result: IngredientFormData;
    };
    'schedule-meal-sheet': {
      data:
        | {
            type: 'meal';
            dateString: string;
            mealType?: MealType;
          }
        | {
            type: 'restaurant';
            dateString: string;
            defaultMealType?: MealType;
            defaultRestaurant?: string;
          };
    };
    'recipe-options-sheet': {
      data: { recipe: RecipeDTO };
    };
    'leave-family-sheet': {};
    'change-password-sheet': {};
    'change-details-sheet': {};
    'convert-guest-sheet': {};
    'edit-meal-sheet': {
      data: {
        entry: MealEntryDTO & { mealType: MealType; dateString: string };
      };
    };
    'invite-family-member-sheet': {};
    'select-date-sheet': {
      data?: {
        initialDate?: string;
        mode?: 'schedule' | 'select';
      };
      result: string | undefined;
    };

    'tutorial-sheet': {};
    'delete-account-sheet': {
      data?: { variant?: 'account' | 'guest' };
      result: boolean;
    };
    'recipe-filter-sheet': {
      data: { current: MealFilter };
      result: MealFilter;
    };
    'product-edit-sheet': {
      data: { product: ProductDTO };
      result: ProductDTO;
    };
  }
}

export const Sheets = () => (
  <SheetRegister
    sheets={{
      'select-unit-sheet': SelectUnitSheet,
      'select-category-sheet': SelectCategorySheet,
      'edit-ingredient-sheet': EditIngredientSheet,
      'schedule-meal-sheet': ScheduleMealSheet,
      'recipe-options-sheet': RecipeOptionsSheet,
      'leave-family-sheet': LeaveFamilySheet,
      'change-password-sheet': ChangePasswordSheet,
      'change-details-sheet': ChangeDetailsSheet,
      'convert-guest-sheet': ConvertGuestSheet,
      'edit-meal-sheet': EditMealSheet,
      'invite-family-member-sheet': InviteFamilyMemberSheet,
      'select-date-sheet': SelectDateSheet,
      'tutorial-sheet': TutorialSheet,
      'delete-account-sheet': DeleteAccountSheet,
      'recipe-filter-sheet': RecipeFilterSheet,
      'product-edit-sheet': ProductEditSheet,
    }}
  />
);

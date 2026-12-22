import { SheetRegister } from '@/lib/sheet-context';

import {
  AisleCategory,
  MealType,
  MealEntryDTO,
} from '@/api/types';

import { SelectCategorySheet } from '@/components/bottomSheets/select-category-sheet';
import { ScheduleMealSheet } from '@/components/bottomSheets/schedule-meal-sheet';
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

declare module '@/lib/sheet-context' {
  interface Sheets {
    'select-category-sheet': {
      result: AisleCategory;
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
  }
}

export const Sheets = () => (
  <SheetRegister
    sheets={{
      'select-category-sheet': SelectCategorySheet,
      'schedule-meal-sheet': ScheduleMealSheet,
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
    }}
  />
);

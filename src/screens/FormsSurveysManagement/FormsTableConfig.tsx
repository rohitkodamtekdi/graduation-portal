import React from 'react';
import { Pressable, Text } from '@ui';
import { LucideIcon, Menu } from '@ui';
import { ColumnDef } from '@app-types/components';
import { TYPOGRAPHY } from '@constants/TYPOGRAPHY';
import { theme } from '@config/theme';
import { styles as dataTableStyles } from '@components/DataTable/Styles';
import { MenuItemData } from '@components/ui/Menu';
import { FormListItem } from '@app-types/templateManagement';
import FormStatusBadge from './FormStatusBadge';
import { formsSurveysStyles as styles } from './Styles';

export interface FormActionHandlers {
  onView: (form: FormListItem) => void;
}

const menuIcon = {
  iconColor: theme.tokens.colors.textMutedForeground,
  iconSizeValue: 16,
};

// Questions are edited and duplicated inside the form (View Form). Duplicating a whole form and View Data
// have no API yet, so they stay "coming soon".
const FORM_MENU_ITEMS: MenuItemData[] = [
  {
    key: 'view',
    label: 'admin.formsSurveys.actionMenu.view',
    textValue: 'View Form',
    iconName: 'Eye',
    ...menuIcon,
  },
  {
    key: 'edit',
    label: 'admin.formsSurveys.actionMenu.edit',
    textValue: 'Edit',
    iconName: 'Pencil',
    ...menuIcon,
  },
  {
    key: 'duplicate',
    label: 'admin.formsSurveys.actionMenu.duplicate',
    textValue: 'Duplicate',
    iconName: 'Copy',
    isComingSoon: true,
    ...menuIcon,
  },
  {
    key: 'view-data',
    label: 'admin.formsSurveys.actionMenu.viewData',
    textValue: 'View Data',
    iconName: 'Database',
    isComingSoon: true,
    ...menuIcon,
  },
];

const getCustomTrigger = (triggerProps: any) => (
  <Pressable {...triggerProps} {...dataTableStyles.customTrigger}>
    <LucideIcon
      name="MoreVertical"
      size={20}
      color={theme.tokens.colors.textForeground}
    />
  </Pressable>
);

const ActionsColumn: React.FC<{
  form: FormListItem;
  handlers: FormActionHandlers;
}> = ({ form, handlers }) => {
  const handleSelect = (key: string) => {
    if (key === 'view' || key === 'edit') handlers.onView(form);
  };

  return (
    <Menu
      items={FORM_MENU_ITEMS}
      placement="bottom right"
      offset={5}
      trigger={getCustomTrigger}
      onSelect={handleSelect}
    />
  );
};

/** Formats a date as e.g. "20 Nov 2024" */
export const formatFormDate = (value: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-ZA', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
};

export const getFormsColumns = (
  handlers: FormActionHandlers,
  t: (key: string, params?: Record<string, any>) => string,
): ColumnDef<FormListItem>[] => [
  {
    key: 'name',
    label: 'admin.formsSurveys.table.formName',
    flex: 2,
    render: form => (
      <Pressable onPress={() => handlers.onView(form)}>
        <Text {...TYPOGRAPHY.paragraph} {...styles.formNameText}>
          {form.name}
        </Text>
      </Pressable>
    ),
    mobileConfig: { leftRank: 1, showLabel: false },
  },
  {
    key: 'templateType',
    label: 'admin.formsSurveys.table.type',
    flex: 1.3,
    render: form => (
      <Text {...TYPOGRAPHY.paragraph} {...styles.cellText}>
        {t(`admin.formsSurveys.templateType.${form.templateType}`)}
      </Text>
    ),
    mobileConfig: { leftRank: 2, showLabel: true },
  },
  {
    key: 'childCount',
    label: 'admin.formsSurveys.table.usedIn',
    flex: 1.3,
    render: form => (
      <Text {...TYPOGRAPHY.paragraph} {...styles.cellText}>
        {t(
          form.templateType === 'project'
            ? 'admin.formsSurveys.table.projectsCount'
            : 'admin.formsSurveys.table.copiesCount',
          { count: form.childCount },
        )}
      </Text>
    ),
    mobileConfig: { leftRank: 3, showLabel: true },
  },
  {
    key: 'lastUpdated',
    label: 'admin.formsSurveys.table.lastUpdated',
    flex: 1,
    render: form => (
      <Text {...TYPOGRAPHY.paragraph} {...styles.cellText}>
        {formatFormDate(form.lastUpdated)}
      </Text>
    ),
    mobileConfig: { leftRank: 4, showLabel: true },
  },
  {
    key: 'status',
    label: 'admin.formsSurveys.table.status',
    flex: 0.8,
    render: form => <FormStatusBadge status={form.status} />,
    mobileConfig: { rightRank: 1, showLabel: false },
  },
  {
    key: 'actions',
    label: 'admin.formsSurveys.table.actions',
    flex: 0.6,
    render: form => <ActionsColumn form={form} handlers={handlers} />,
    mobileConfig: { fullWidthRank: 1, showLabel: false },
  },
];

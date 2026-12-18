import React, { useState } from 'react';
import { Pressable, Text } from '@ui';
import { ColumnDef } from '@app-types/components';
import { TYPOGRAPHY } from '@constants/TYPOGRAPHY';
import { FormListItem } from '@app-types/templateManagement';
import FormStatusBadge from './FormStatusBadge';
import { formsSurveysStyles as styles } from './Styles';

export interface FormActionHandlers {
  onView: (form: FormListItem) => void;
}

const FormNameCell: React.FC<{ form: FormListItem; onView: (form: FormListItem) => void }> = ({
  form,
  onView,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Pressable
      {...styles.formNameLink}
      onPress={() => onView(form)}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
    >
      <Text
        {...TYPOGRAPHY.paragraph}
        {...styles.formNameText}
        {...(isHovered ? styles.formNameTextHovered : {})}
      >
        {form.name}
      </Text>
    </Pressable>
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
    render: form => <FormNameCell form={form} onView={handlers.onView} />,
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
];

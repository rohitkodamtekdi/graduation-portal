import React, { useState } from 'react';
import { HStack, Text, Pressable } from '@ui';
import { ColumnDef } from '@app-types/components';
import { TYPOGRAPHY } from '@constants/TYPOGRAPHY';
import { useLanguage } from '@contexts/LanguageContext';
// import { Template } from '@constants/TEMPLATE_MANAGEMENT_MOCK_DATA';
import { Template } from '@app-types/templateManagement';
import { templateManagementStyles as styles } from './Styles';

/**
 * Status Badge Component
 */
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const { t } = useLanguage();
  const isActive = status === 'Active';

  return (
    <HStack
      {...(isActive ? styles.statusBadgeActive : styles.statusBadgeInactive)}
      {...styles.statusBadge}
    >
      <Text
        {...TYPOGRAPHY.bodySmall}
        {...styles.statusBadgeText}
      >
        {/* {status} */}
        {t(isActive ? 'admin.templates.statusActive' : 'admin.templates.statusInactive')}
      </Text>
    </HStack>
  );
};

export interface TemplateActionHandlers {
  onView: (template: Template) => void;
}

/**
 * Template Name Cell Component
 */
const TemplateNameCell: React.FC<{ template: Template; onView: (template: Template) => void }> = ({
  template,
  onView,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Pressable
      {...styles.templateNameLink}
      onPress={() => onView(template)}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
    >
      <Text
        {...TYPOGRAPHY.paragraph}
        {...styles.templateNameText}
        {...(isHovered ? styles.templateNameTextHovered : {})}
      >
        {template.templateName}
      </Text>
    </Pressable>
  );
};

/**
 * Tasks Cell Component
 */
const TasksCell: React.FC<{ template: Template }> = ({ template }) => {
  const { t } = useLanguage();
  
  return (
    <Text {...TYPOGRAPHY.paragraph} {...styles.tasksText}>
      {template.tasks} {t('admin.templates.tasksLabel')}
    </Text>
  );
};

/**
 * All possible columns for Templates Table
 */
export const getTemplatesColumns = (handlers: TemplateActionHandlers): ColumnDef<Template>[] => [
  {
    key: 'templateName',
    label: 'admin.templates.templateName',
    flex: 2.5,
    render: (template) => <TemplateNameCell template={template} onView={handlers.onView} />,
    mobileConfig: {
      leftRank: 1,
      showLabel: false,
    },
  },
  {
    key: 'status',
    label: 'admin.templates.status',
    flex: 1,
    render: (template) => <StatusBadge status={template.status} />,
    mobileConfig: {
      rightRank: 1,
      showLabel: false,
    },
  },
  {
    key: 'creator',
    label: 'admin.templates.creator',
    flex: 1.2,
    render: (template) => (
      <Text {...TYPOGRAPHY.paragraph} {...styles.creatorText}>
        {/* {template.creator} */}
        {template.creator || '—'}
      </Text>
    ),
    mobileConfig: {
      leftRank: 2,
      showLabel: false,
    },
  },
  {
    key: 'tasks',
    label: 'admin.templates.tasks',
    flex: 1,
    render: (template) => <TasksCell template={template} />,
    mobileConfig: {
      rightRank: 2,
      showLabel: false,
    },
  },
  {
    key: 'createdDate',
    label: 'admin.templates.createdDate',
    flex: 1.2,
    render: (template) => (
      <Text {...TYPOGRAPHY.paragraph} {...styles.createdDateText}>
        {/* {template.createdDate} */}
        {template.createdDate || '—'}
      </Text>
    ),
    mobileConfig: {
      leftRank: 3,
      showLabel: false,
    },
  },
];


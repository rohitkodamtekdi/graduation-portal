import React from 'react';
import { HStack, Text } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import { FormStatus } from '@app-types/templateManagement';
import { formsSurveysStyles as styles } from './Styles';

const STATUS_STYLES: Record<
  FormStatus,
  { box: object; text: object; labelKey: string }
> = {
  Active: {
    box: styles.statusActive,
    text: styles.statusActiveText,
    labelKey: 'admin.formsSurveys.status.active',
  },
  Inactive: {
    box: styles.statusInactive,
    text: styles.statusInactiveText,
    labelKey: 'admin.formsSurveys.status.inactive',
  },
};

const FormStatusBadge: React.FC<{ status: FormStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const config = STATUS_STYLES[status] || STATUS_STYLES.Active;

  return (
    <HStack {...styles.statusBadge} {...config.box}>
      <Text {...styles.statusBadgeText} {...config.text}>
        {t(config.labelKey)}
      </Text>
    </HStack>
  );
};

export default FormStatusBadge;

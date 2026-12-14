import React, { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Box, Text, VStack } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import TitleHeader from '@components/TitleHeader';
import DataTable from '@components/DataTable';
import FilterButton from '@components/Filter';
import { FormListItem } from '@app-types/templateManagement';
import { getForms } from '../../services/templateManagementService';
import { getFormsColumns } from './FormsTableConfig';
import { formsSurveysStyles as styles } from './Styles';

const ALL_TYPES = 'all';

/** Forms and Surveys Management (admin): observation forms from samiksha */
const FormsSurveysManagementScreen = () => {
  const { t } = useLanguage();
  const navigation = useNavigation();
  const [forms, setForms] = useState<FormListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);

  const handleFilterChange = useCallback((filters: Record<string, any>) => {
    setTypeFilter(filters.templateType || ALL_TYPES);
  }, []);

  // Type options come from the loaded forms, so a new template type shows up without a code change
  const filterOptions = useMemo(() => {
    const types = Array.from(new Set(forms.map(form => form.templateType)));
    return [
      {
        nameKey: 'admin.formsSurveys.table.type',
        attr: 'templateType',
        type: 'select',
        data: [
          { labelKey: 'admin.formsSurveys.filters.allTypes', value: ALL_TYPES },
          ...types.map(type => ({
            label: t(`admin.formsSurveys.templateType.${type}`, {
              defaultValue: type,
            }),
            value: type,
          })),
        ],
      },
    ];
  }, [forms, t]);

  const filteredForms = useMemo(
    () =>
      typeFilter === ALL_TYPES
        ? forms
        : forms.filter(form => form.templateType === typeFilter),
    [forms, typeFilter],
  );

  // Reload on focus so edits made in a form show here when coming back
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setIsLoading(true);
      getForms()
        .then(list => {
          if (!active) return;
          setForms(list);
          setError('');
        })
        .catch((err: any) => {
          if (active)
            setError(
              err?.response?.data?.message ||
                t('admin.formsSurveys.loadFailed'),
            );
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
      return () => {
        active = false;
      };
    }, [t]),
  );

  const columns = useMemo(
    () =>
      getFormsColumns(
        {
          onView: form => {
            // @ts-ignore - route params are not typed for admin screens
            navigation.navigate('form-view', { formId: form.id });
          },
        },
        t,
      ),
    [navigation, t],
  );

  return (
    <VStack>
      <TitleHeader
        title="admin.menu.formsAndSurveysManagement"
        description="admin.formsSurveys.description"
      />

      <FilterButton
        data={filterOptions}
        onFilterChange={handleFilterChange}
        _container={styles.filterContainer}
      />

      <Box {...styles.tableContainer}>
        <Box {...styles.tableHeaderContainer}>
          <Text {...styles.tableHeaderTitle}>
            {t('admin.formsSurveys.tableTitle')}
          </Text>
          <Text {...styles.tableHeaderDescription}>
            {t('admin.formsSurveys.tableDescription')}
          </Text>
        </Box>

        <DataTable
          data={filteredForms}
          columns={columns}
          getRowKey={form => form.id}
          isLoading={isLoading}
          emptyMessage={error || t('admin.formsSurveys.noForms')}
          pagination={{ enabled: true, pageSize: 10, maxPageNumbers: 5 }}
        />
      </Box>
    </VStack>
  );
};

export default FormsSurveysManagementScreen;

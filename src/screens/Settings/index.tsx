import React, { useCallback, useEffect, useState } from 'react';
import { Switch } from 'react-native';
import { Box, Button, HStack, LucideIcon, Spinner, Text, VStack, useAlert } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import TitleHeader from '@components/TitleHeader';
import { titleHeaderStyles } from '@components/TitleHeader/Styles';
import { theme } from '@config/theme';
import { AdminSettings } from '@app-types/templateManagement';
import { getAdminSettings, updateAdminSettings } from '../../services/templateManagementService';
import { settingsStyles as styles } from './Styles';

type SettingKey = keyof AdminSettings;

interface SettingsGroup {
  /** Translation key of the group heading, if any */
  titleKey?: string;
  keys: SettingKey[];
  /** The group only applies while this setting is on */
  dependsOn?: SettingKey;
}

interface SettingsSection {
  /** Translation key prefix under admin.settings */
  id: 'templateManagement' | 'formsSurveys';
  titleKey: string;
  icon: string;
  groups: SettingsGroup[];
}

const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    id: 'templateManagement',
    titleKey: 'admin.menu.templateManagement',
    icon: 'FileText',
    groups: [{ keys: ['canAddTask', 'canEditTask', 'canDeleteTask'] }],
  },
  {
    id: 'formsSurveys',
    titleKey: 'admin.menu.formsAndSurveysManagement',
    icon: 'ClipboardList',
    groups: [
      { keys: ['canEditQuestion', 'canDuplicateQuestion', 'canDeleteQuestion'] },
      {
        titleKey: 'admin.settings.formsSurveys.optionsTitle',
        keys: ['canAddOption', 'canEditOption', 'canDeleteOption'],
        dependsOn: 'canEditQuestion',
      },
    ],
  },
];

// Admin Settings: each toggle is saved as soon as it changes
const SettingsScreen = () => {
  const { t } = useLanguage();
  const { showAlert } = useAlert();
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingKey, setSavingKey] = useState<SettingKey | null>(null);

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setSettings(await getAdminSettings());
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (key: SettingKey, value: boolean) => {
    if (!settings) return;
    const previous = settings;
    setSettings({ ...settings, [key]: value });
    setSavingKey(key);
    try {
      setSettings(await updateAdminSettings({ [key]: value }));
      showAlert('success', t('admin.settings.saved'));
    } catch (err: any) {
      setSettings(previous);
      showAlert('error', err?.response?.data?.message || t('admin.settings.saveFailed'));
    } finally {
      setSavingKey(null);
    }
  };

  const renderGroup = (section: SettingsSection, group: SettingsGroup, index: number) => {
    if (!settings) return null;
    const isOff = !!group.dependsOn && !settings[group.dependsOn];
    return (
      <VStack key={index}>
        {group.titleKey && (
          <VStack {...styles.groupHeader}>
            <Text {...styles.groupTitle}>{t(group.titleKey)}</Text>
            {isOff && <Text {...styles.settingHelper}>{t(`admin.settings.${section.id}.optionsOff`)}</Text>}
          </VStack>
        )}
        {group.keys.map(key => (
          <HStack key={key} {...styles.settingRow} opacity={isOff ? 0.5 : 1}>
            <VStack flex={1}>
              <Text {...styles.settingLabel}>{t(`admin.settings.${section.id}.${key}`)}</Text>
              <Text {...styles.settingHelper}>{t(`admin.settings.${section.id}.${key}Helper`)}</Text>
            </VStack>
            <Switch
              value={settings[key]}
              disabled={savingKey !== null || isOff}
              onValueChange={value => handleToggle(key, value)}
              trackColor={{ false: theme.tokens.colors.borderColor, true: theme.tokens.colors.primary500 }}
              accessibilityLabel={t(`admin.settings.${section.id}.${key}`)}
            />
          </HStack>
        ))}
      </VStack>
    );
  };

  return (
    <VStack>
      <TitleHeader title="common.settings" description="admin.settings.description" />

      {SETTINGS_SECTIONS.map(section => (
        <Box key={section.id} {...styles.card}>
          <HStack {...styles.cardHeader}>
            <LucideIcon name={section.icon} size={20} color={theme.tokens.colors.textForeground} />
            <Text {...styles.cardTitle}>{t(section.titleKey)}</Text>
          </HStack>
          <Text {...styles.cardDescription}>{t(`admin.settings.${section.id}.description`)}</Text>

          {loadFailed ? (
            <HStack space="md" alignItems="center" flexWrap="wrap">
              <Text {...styles.errorText}>{t('admin.settings.loadFailed')}</Text>
              <Button {...titleHeaderStyles.outlineButton} onPress={load}>
                <Text {...titleHeaderStyles.outlineButtonText}>{t('admin.settings.retry')}</Text>
              </Button>
            </HStack>
          ) : !settings ? (
            <Spinner size="small" color="$primary500" alignSelf="flex-start" />
          ) : (
            section.groups.map((group, index) => renderGroup(section, group, index))
          )}
        </Box>
      ))}
    </VStack>
  );
};

export default SettingsScreen;

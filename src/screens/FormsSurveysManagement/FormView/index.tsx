import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, Switch } from 'react-native';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import {
  Box,
  HStack,
  Input,
  InputField,
  LucideIcon,
  Pressable,
  Spinner,
  Text,
  Textarea,
  TextareaInput,
  VStack,
  useAlert,
} from '@ui';
import Modal from '@components/ui/Modal';
import Select from '@components/ui/Inputs/Select';
import { useLanguage } from '@contexts/LanguageContext';
import { usePlatform } from '@utils/platform';
import { theme } from '@config/theme';
import {
  AdminSettings,
  DEFAULT_ADMIN_SETTINGS,
  FormCard,
  FormCopyTarget,
  FormDetails,
  FormQuestion,
  FormQuestionOption,
  FormQuestionUpdate,
  FormTab,
  FormTemplateType,
} from '@app-types/templateManagement';
import {
  copyFormQuestion,
  deleteFormQuestion,
  editFormQuestion,
  getAdminSettings,
  getFormDetails,
  reorderFormQuestions,
} from '../../../services/templateManagementService';
import FormStatusBadge from '../FormStatusBadge';
import { formViewStyles as styles } from './Styles';

// samiksha response types that have a label; anything else is shown as it is
const RESPONSE_TYPE_KEYS: Record<string, string> = {
  text: 'admin.formsSurveys.responseTypes.text',
  number: 'admin.formsSurveys.responseTypes.number',
  radio: 'admin.formsSurveys.responseTypes.radio',
  multiselect: 'admin.formsSurveys.responseTypes.multiselect',
  date: 'admin.formsSurveys.responseTypes.date',
  slider: 'admin.formsSurveys.responseTypes.slider',
  matrix: 'admin.formsSurveys.responseTypes.matrix',
};

const SELECT_TYPES = ['radio', 'multiselect'];
const TEXT_MAX_LENGTH = 500;

const iconColor = theme.tokens.colors.textMutedForeground;

// Duplicated questions get "_COPY_<timestamp>" in their code (samiksha)
const COPY_CODE_MARKER = '_COPY_';

// Short question code: "Q1" for the original, "Q1_COPY" for a duplicate (the timestamps are left out)
const shortQuestionCode = (externalId: string) => {
  const code = externalId.split('_')[0];
  return externalId.includes(COPY_CODE_MARKER) ? `${code}_COPY` : code;
};

/** Read-only preview of one question as the LC sees it, with Edit, Duplicate and Delete actions */
const QuestionPreview: React.FC<{
  question: FormQuestion;
  index: number;
  optionLabelOf: (externalId: string, value: any) => string;
  /** Each action is left out when it is turned off in Settings */
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  isBusy: boolean;
  canDrag?: boolean;
}> = ({
  question,
  index,
  optionLabelOf,
  onEdit,
  onDuplicate,
  onDelete,
  isBusy,
  canDrag,
}) => {
  const { t } = useLanguage();
  const typeKey = RESPONSE_TYPE_KEYS[question.responseType];
  const isSelect = SELECT_TYPES.includes(question.responseType);

  return (
    <VStack space="sm">
      <HStack space="sm" alignItems="flex-start" justifyContent="space-between">
        {canDrag && (
          <Box
            pt="$0.5"
            accessibilityLabel={t('admin.formsSurveys.view.dragToReorder')}
          >
            <LucideIcon name="GripVertical" size={16} color={iconColor} />
          </Box>
        )}
        <VStack flex={1} space="xs">
          <Text {...styles.fieldLabel}>
            {index + 1}. {question.questionText}
            {question.required && <Text {...styles.required}> *</Text>}
          </Text>
          {!!question.questionTextSecondary && (
            <Text {...styles.optionText}>{question.questionTextSecondary}</Text>
          )}
        </VStack>
        <HStack space="xs">
          {onEdit && (
            <Pressable {...styles.iconButton} onPress={onEdit} disabled={isBusy}>
              <LucideIcon name="Pencil" size={14} color={iconColor} />
            </Pressable>
          )}
          {onDuplicate && (
            <Pressable
              {...styles.iconButton}
              onPress={onDuplicate}
              disabled={isBusy}
            >
              <LucideIcon name="Copy" size={14} color={iconColor} />
            </Pressable>
          )}
          {onDelete && (
            <Pressable
              {...styles.iconButton}
              onPress={onDelete}
              disabled={isBusy}
            >
              <LucideIcon name="Trash2" size={14} color={iconColor} />
            </Pressable>
          )}
        </HStack>
      </HStack>

      {isSelect && question.options.length > 0 ? (
        <VStack {...styles.optionsBox}>
          {question.options.map(option => (
            <HStack key={String(option.value)} space="sm" alignItems="center">
              <LucideIcon
                name={question.responseType === 'radio' ? 'Circle' : 'Square'}
                size={14}
                color={iconColor}
              />
              <Text {...styles.optionText}>{option.label}</Text>
            </HStack>
          ))}
        </VStack>
      ) : (
        <HStack {...styles.disabledInput} alignItems="center">
          <Text {...styles.placeholderText}>
            {t('admin.formsSurveys.view.answerPlaceholder')}
          </Text>
        </HStack>
      )}

      {!!question.hint && <Text {...styles.fieldMeta}>{question.hint}</Text>}

      {question.conditions.length > 0 && (
        <Box {...styles.conditionBox}>
          {question.conditions.map((condition, conditionIndex) => (
            <Text key={conditionIndex} {...styles.conditionText}>
              {t('admin.formsSurveys.view.shownWhen', {
                question: condition.parentQuestionText,
                answer: optionLabelOf(
                  condition.parentExternalId,
                  condition.value,
                ),
              })}
            </Text>
          ))}
        </Box>
      )}

      <HStack space="md" alignItems="center" flexWrap="wrap">
        <HStack space="xs" alignItems="center">
          <LucideIcon name="FileText" size={12} color={iconColor} />
          <Text {...styles.fieldMeta}>
            {typeKey ? t(typeKey) : question.responseType}
          </Text>
        </HStack>
        <Text {...styles.fieldMeta}>
          {shortQuestionCode(question.externalId)}
        </Text>
      </HStack>
    </VStack>
  );
};

type EditableOption = FormQuestionOption & { key: string };

// Same rule samiksha uses on save: continue the pattern (R16 -> R17), skipping values used before
const previewNewValues = (
  question: FormQuestion,
  options: EditableOption[],
) => {
  const used = [
    ...question.options.map(o => String(o.value)),
    ...question.removedOptionValues,
  ];
  const prefix = (
    used.find(value => /^[A-Za-z]*\d+$/.test(value)) || 'R'
  ).replace(/\d+$/, '');
  let next = used.reduce((max, value) => {
    const match = value.match(/^[A-Za-z]*(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const preview: Record<string, string> = {};
  options.forEach(option => {
    if (option.value === '') preview[option.key] = `${prefix}${++next}`;
  });
  return preview;
};

type OptionRules = Pick<AdminSettings, 'canAddOption' | 'canEditOption' | 'canDeleteOption'>;

/**
 * Edit modal: question text, secondary text, options and hint. Existing options keep their value (answers are saved
 * with it); new options get the next value from samiksha. An option another question depends on cannot be removed.
 * Adding, relabelling and removing existing options follow the Settings toggles (new options stay editable).
 */
const EditQuestionModal: React.FC<{
  question: FormQuestion | null;
  templateType: FormTemplateType;
  /** Option value -> text of the question shown based on it */
  lockedOptions: Record<string, string>;
  optionRules: OptionRules;
  onClose: () => void;
  onSave: (data: FormQuestionUpdate) => Promise<void>;
}> = ({ question, templateType, lockedOptions, optionRules, onClose, onSave }) => {
  const { t } = useLanguage();
  const [values, setValues] = useState<Omit<FormQuestionUpdate, 'options'>>({});
  const [options, setOptions] = useState<EditableOption[]>([]);
  const [required, setRequired] = useState(false);
  const [showTextError, setShowTextError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const hasOptions = !!question && SELECT_TYPES.includes(question.responseType);

  useEffect(() => {
    if (question) {
      setValues({
        questionText: question.questionText,
        questionTextSecondary: question.questionTextSecondary,
        hint: question.hint || '',
      });
      setOptions(
        question.options.map(option => ({
          ...option,
          key: String(option.value),
        })),
      );
      setRequired(question.required);
      setShowTextError(false);
    }
  }, [question]);

  const handleSave = async () => {
    if (
      !values.questionText?.trim() ||
      (hasOptions && (!options.length || options.some(o => !o.label.trim())))
    ) {
      setShowTextError(true);
      return;
    }
    setIsSaving(true);
    try {
      await onSave({
        questionText: values.questionText.trim(),
        questionTextSecondary: (values.questionTextSecondary || '').trim(),
        hint: (values.hint || '').trim(),
        validation: { required },
        ...(hasOptions && {
          options: options.map(({ value, label }) => ({
            value,
            label: label.trim(),
          })),
        }),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const setOptionLabel = (key: string, label: string) =>
    setOptions(prev =>
      prev.map(option => (option.key === key ? { ...option, label } : option)),
    );
  const removeOption = (key: string) =>
    setOptions(prev => prev.filter(option => option.key !== key));
  const newValues = question ? previewNewValues(question, options) : {};
  const addOption = () =>
    setOptions(prev => [
      ...prev,
      { key: `new-${Date.now()}`, value: '', label: '' },
    ]);

  return (
    <Modal
      isOpen={!!question}
      onClose={isSaving ? () => {} : onClose}
      size="lg"
      headerIcon={
        <LucideIcon
          name="Pencil"
          size={20}
          color={theme.tokens.colors.primary500}
        />
      }
      headerTitle={t('admin.formsSurveys.edit.title')}
      showCloseButton
      cancelButtonText={t('common.cancel')}
      confirmButtonText={t('admin.formsSurveys.edit.save')}
      confirmLoading={isSaving}
      onCancel={onClose}
      onConfirm={handleSave}
    >
      <VStack space="md">
        <VStack space="xs">
          <Text {...styles.modalLabel}>
            {t('admin.formsSurveys.edit.questionText')}
            <Text color="$error600"> *</Text>
          </Text>
          <Textarea
            isDisabled={isSaving}
            isInvalid={showTextError && !values.questionText?.trim()}
          >
            <TextareaInput
              value={values.questionText || ''}
              maxLength={TEXT_MAX_LENGTH}
              onChangeText={(questionText: string) =>
                setValues(prev => ({ ...prev, questionText }))
              }
            />
          </Textarea>
        </VStack>

        <VStack space="xs">
          <Text {...styles.modalLabel}>
            {t('admin.formsSurveys.edit.secondaryText')}
          </Text>
          <Input isDisabled={isSaving}>
            <InputField
              value={values.questionTextSecondary || ''}
              maxLength={TEXT_MAX_LENGTH}
              onChangeText={(questionTextSecondary: string) =>
                setValues(prev => ({ ...prev, questionTextSecondary }))
              }
            />
          </Input>
        </VStack>

        {hasOptions && (
          <VStack space="xs">
            <Text {...styles.modalLabel}>
              {t('admin.formsSurveys.edit.options')}
            </Text>
            <Text {...styles.fieldMeta}>
              {t('admin.formsSurveys.edit.optionsHelper')}
            </Text>
            {!(
              optionRules.canAddOption &&
              optionRules.canEditOption &&
              optionRules.canDeleteOption
            ) && (
              <Text {...styles.fieldMeta}>
                {t('admin.formsSurveys.edit.optionChangesOff')}
              </Text>
            )}
            {options.map(option => {
              const isExisting = option.value !== '';
              const lockedBy = isExisting
                ? lockedOptions[String(option.value)]
                : undefined;
              const canRemove = !isExisting || optionRules.canDeleteOption;
              return (
                <VStack key={option.key} space="xs">
                  <HStack space="sm" alignItems="center">
                    <Box {...styles.optionValueBadge}>
                      <Text {...styles.fieldMeta}>
                        {option.value === ''
                          ? newValues[option.key]
                          : String(option.value)}
                      </Text>
                    </Box>
                    <Input
                      flex={1}
                      {...styles.optionInput}
                      isDisabled={
                        isSaving || (isExisting && !optionRules.canEditOption)
                      }
                      isInvalid={showTextError && !option.label.trim()}
                    >
                      <InputField
                        value={option.label}
                        maxLength={TEXT_MAX_LENGTH}
                        placeholder={t(
                          'admin.formsSurveys.edit.optionPlaceholder',
                        )}
                        onChangeText={(label: string) =>
                          setOptionLabel(option.key, label)
                        }
                      />
                    </Input>
                    {canRemove && (
                      <Pressable
                        {...styles.iconButton}
                        opacity={lockedBy || options.length === 1 ? 0.4 : 1}
                        disabled={
                          isSaving || !!lockedBy || options.length === 1
                        }
                        onPress={() => removeOption(option.key)}
                      >
                        <LucideIcon
                          name="Trash2"
                          size={14}
                          color={theme.tokens.colors.error600}
                        />
                      </Pressable>
                    )}
                  </HStack>
                  {!!lockedBy && (
                    <Text {...styles.fieldMeta}>
                      {t('admin.formsSurveys.edit.optionLocked', {
                        question: lockedBy,
                      })}
                    </Text>
                  )}
                </VStack>
              );
            })}
            {optionRules.canAddOption && (
              <Pressable
                {...styles.addOptionButton}
                onPress={addOption}
                disabled={isSaving}
              >
                <HStack space="xs" alignItems="center">
                  <LucideIcon
                    name="Plus"
                    size={14}
                    color={theme.tokens.colors.primary500}
                  />
                  <Text {...styles.addOptionText}>
                    {t('admin.formsSurveys.edit.addOption')}
                  </Text>
                </HStack>
              </Pressable>
            )}
          </VStack>
        )}

        <VStack space="xs">
          <Text {...styles.modalLabel}>
            {t('admin.formsSurveys.edit.hint')}
          </Text>
          <Input isDisabled={isSaving}>
            <InputField
              value={values.hint || ''}
              maxLength={TEXT_MAX_LENGTH}
              onChangeText={(hint: string) =>
                setValues(prev => ({ ...prev, hint }))
              }
            />
          </Input>
        </VStack>

        <HStack alignItems="center" justifyContent="space-between" space="md">
          <VStack flex={1}>
            <Text {...styles.modalLabel}>
              {t('admin.formsSurveys.edit.required')}
            </Text>
            <Text {...styles.fieldMeta}>
              {t(
                required
                  ? 'admin.formsSurveys.edit.requiredOn'
                  : 'admin.formsSurveys.edit.requiredOff',
              )}
            </Text>
          </VStack>
          <Switch
            value={required}
            disabled={isSaving}
            onValueChange={setRequired}
            trackColor={{
              false: theme.tokens.colors.borderColor,
              true: theme.tokens.colors.primary500,
            }}
            accessibilityLabel={t('admin.formsSurveys.edit.required')}
          />
        </HStack>

        {showTextError && (
          <Text fontSize="$xs" color="$error600">
            {t('admin.formsSurveys.edit.textRequired')}
          </Text>
        )}

        <Box {...styles.warningBox}>
          <HStack space="sm" alignItems="flex-start">
            <LucideIcon name="AlertTriangle" size={16} color="$warning600" />
            <Text flex={1} {...styles.warningText}>
              {t(`admin.formsSurveys.changeScope.${templateType}`)}
            </Text>
          </HStack>
        </Box>
      </VStack>
    </Modal>
  );
};

interface DragHandlers {
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
}

// A question that can be dragged to a new place in its card (web: HTML5 drag and drop, as in Template Management)
const DraggableQuestion: React.FC<
  DragHandlers & {
    index: number;
    isDragging: boolean;
    isDropTarget: boolean;
    children: React.ReactNode;
  }
> = props => {
  const ref = useRef<any>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const element = ref.current as HTMLElement | null;
    if (Platform.OS !== 'web' || !element?.addEventListener) return undefined;

    element.setAttribute('draggable', 'true');
    const onDragStart = (event: DragEvent) => {
      event.dataTransfer?.setData('text/plain', String(latest.current.index));
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      latest.current.onDragStart(latest.current.index);
    };
    const onDragOver = (event: DragEvent) => {
      event.preventDefault();
      latest.current.onDragOver(latest.current.index);
    };
    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      latest.current.onDrop(latest.current.index);
    };
    const onDragEnd = () => latest.current.onDragEnd();

    element.addEventListener('dragstart', onDragStart);
    element.addEventListener('dragover', onDragOver);
    element.addEventListener('drop', onDrop);
    element.addEventListener('dragend', onDragEnd);
    return () => {
      element.removeEventListener('dragstart', onDragStart);
      element.removeEventListener('dragover', onDragOver);
      element.removeEventListener('drop', onDrop);
      element.removeEventListener('dragend', onDragEnd);
    };
  }, []);

  return (
    <VStack
      ref={ref}
      space="lg"
      {...(props.isDropTarget ? styles.dropTarget : {})}
      opacity={props.isDragging ? 0.4 : 1}
    >
      {props.children}
    </VStack>
  );
};

/** One card's questions; drag a question to reorder it within the card (saved on drop) */
const CardQuestions: React.FC<{
  card: FormCard;
  optionLabelOf: (externalId: string, value: any) => string;
  isBusy: boolean;
  onEdit?: (question: FormQuestion) => void;
  onDuplicate?: (question: FormQuestion) => void;
  onDelete?: (question: FormQuestion) => void;
  onReorder: (ordered: FormQuestion[]) => Promise<boolean>;
}> = ({
  card,
  optionLabelOf,
  isBusy,
  onEdit,
  onDuplicate,
  onDelete,
  onReorder,
}) => {
  // Local order so a dropped question moves at once; reset whenever fresh data arrives
  const [questions, setQuestions] = useState(card.questions);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const canDrag = Platform.OS === 'web' && questions.length > 1 && !isBusy;

  useEffect(() => {
    setQuestions(card.questions);
  }, [card.questions]);

  const resetDrag = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  const handleDrop = async (toIndex: number) => {
    const fromIndex = dragIndex;
    resetDrag();
    if (fromIndex === null || fromIndex === toIndex) return;

    const previous = questions;
    const next = [...questions];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setQuestions(next);
    if (!(await onReorder(next))) setQuestions(previous);
  };

  return (
    <VStack space="lg">
      {questions.map((question, index) => {
        const content = (
          <>
            {index > 0 && <Box {...styles.divider} my="$0" />}
            <QuestionPreview
              question={question}
              index={index}
              optionLabelOf={optionLabelOf}
              isBusy={isBusy}
              canDrag={canDrag}
              onEdit={onEdit && (() => onEdit(question))}
              onDuplicate={onDuplicate && (() => onDuplicate(question))}
              onDelete={onDelete && (() => onDelete(question))}
            />
          </>
        );
        return canDrag ? (
          <DraggableQuestion
            key={question.id}
            index={index}
            isDragging={dragIndex === index}
            isDropTarget={overIndex === index && dragIndex !== index}
            onDragStart={setDragIndex}
            onDragOver={setOverIndex}
            onDrop={handleDrop}
            onDragEnd={resetDrag}
          >
            {content}
          </DraggableQuestion>
        ) : (
          <VStack key={question.id} space="lg">
            {content}
          </VStack>
        );
      })}
    </VStack>
  );
};

const findCard = (tabs: FormTab[], question: FormQuestion) => {
  for (const tab of tabs) {
    const card = tab.cards.find(item =>
      item.questions.some(q => q.id === question.id),
    );
    if (card) return { tab, card };
  }
  return null;
};

/** Duplicate modal: pick the destination tab and card; same card = right below the original, else at the card's end */
const DuplicateQuestionModal: React.FC<{
  question: FormQuestion | null;
  tabs: FormTab[];
  templateType: FormTemplateType;
  onClose: () => void;
  onConfirm: (target: FormCopyTarget, tabCode: string) => Promise<void>;
}> = ({ question, tabs, templateType, onClose, onConfirm }) => {
  const { t } = useLanguage();
  const [tabCode, setTabCode] = useState('');
  const [cardKey, setCardKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const source = question ? findCard(tabs, question) : null;

  useEffect(() => {
    if (source) {
      setTabCode(source.tab.code);
      setCardKey(source.card.key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  const cardLabel = (card: FormCard) =>
    card.title ||
    t('admin.formsSurveys.view.untitledCard', { page: card.page || '-' });
  const tab = tabs.find(item => item.code === tabCode);
  const card = tab?.cards.find(item => item.key === cardKey);
  const isSameCard = !!source && cardKey === source.card.key;
  const dropsCondition =
    !!question &&
    !!source &&
    tabCode !== source.tab.code &&
    question.conditions.length > 0;

  const handleConfirm = async () => {
    if (!question || !tab || !card) return;
    const anchor = isSameCard
      ? question
      : card.questions[card.questions.length - 1];
    setIsSaving(true);
    try {
      await onConfirm(
        { criteriaId: anchor.criteriaId, afterQuestionId: anchor.id },
        tab.code,
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={!!question}
      onClose={isSaving ? () => {} : onClose}
      size="md"
      headerIcon={
        <LucideIcon
          name="Copy"
          size={20}
          color={theme.tokens.colors.primary500}
        />
      }
      headerTitle={t('admin.formsSurveys.duplicate.title')}
      showCloseButton
      cancelButtonText={t('common.cancel')}
      confirmButtonText={t('admin.formsSurveys.duplicate.confirm')}
      confirmLoading={isSaving}
      onCancel={onClose}
      onConfirm={handleConfirm}
    >
      <VStack space="md">
        <Text {...styles.settingLabel}>{question?.questionText}</Text>

        <VStack space="xs">
          <Text {...styles.modalLabel}>
            {t('admin.formsSurveys.duplicate.source')}
          </Text>
          <Box {...styles.disabledInput}>
            <Text {...styles.placeholderText}>
              {source ? `${source.tab.name} › ${cardLabel(source.card)}` : '-'}
            </Text>
          </Box>
        </VStack>

        <VStack space="xs">
          <Text {...styles.modalLabel}>
            {t('admin.formsSurveys.duplicate.destinationTab')}
          </Text>
          <Select
            options={tabs.map(item => ({ value: item.code, label: item.name }))}
            value={tabCode}
            disabled={isSaving}
            onChange={(code: string) => {
              setTabCode(code);
              const next = tabs.find(item => item.code === code);
              const keep =
                source && source.tab.code === code
                  ? source.card.key
                  : next?.cards[0]?.key;
              setCardKey(keep || '');
            }}
          />
        </VStack>

        <VStack space="xs">
          <Text {...styles.modalLabel}>
            {t('admin.formsSurveys.duplicate.destinationCard')}
          </Text>
          <Select
            options={(tab?.cards || []).map(item => ({
              value: item.key,
              label: cardLabel(item),
            }))}
            value={cardKey}
            disabled={isSaving}
            onChange={(key: string) => setCardKey(key)}
          />
        </VStack>

        <Text {...styles.fieldMeta}>
          {isSameCard
            ? t('admin.formsSurveys.duplicate.placeBelow')
            : t('admin.formsSurveys.duplicate.placeEnd', {
                card: card ? cardLabel(card) : '',
              })}
        </Text>

        {dropsCondition && (
          <Box {...styles.warningBox}>
            <HStack space="sm" alignItems="flex-start">
              <LucideIcon name="AlertTriangle" size={16} color="$warning600" />
              <Text flex={1} {...styles.warningText}>
                {t('admin.formsSurveys.duplicate.conditionDropped')}
              </Text>
            </HStack>
          </Box>
        )}

        <Text {...styles.fieldMeta}>
          {t(`admin.formsSurveys.changeScope.${templateType}`)}
        </Text>
      </VStack>
    </Modal>
  );
};

/** Delete confirmation; not offered when other questions are shown based on it or it is the only question of its tab */
const DeleteQuestionModal: React.FC<{
  question: FormQuestion | null;
  tabs: FormTab[];
  questions: FormQuestion[];
  templateType: FormTemplateType;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}> = ({ question, tabs, questions, templateType, onClose, onConfirm }) => {
  const { t } = useLanguage();
  const [isDeleting, setIsDeleting] = useState(false);
  const dependents = question
    ? questions.filter(item =>
        item.conditions.some(
          condition => condition.parentExternalId === question.externalId,
        ),
      )
    : [];
  const isLastInTab =
    !!question && (findCard(tabs, question)?.tab.questionCount ?? 0) <= 1;
  const canDelete = !!question && !dependents.length && !isLastInTab;

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={!!question}
      onClose={isDeleting ? () => {} : onClose}
      size="md"
      headerIcon={
        <LucideIcon
          name="Trash2"
          size={20}
          color={theme.tokens.colors.error600}
        />
      }
      headerTitle={t('admin.formsSurveys.delete.title')}
      showCloseButton
      cancelButtonText={t('common.cancel')}
      confirmButtonText={
        canDelete ? t('admin.formsSurveys.delete.confirm') : undefined
      }
      confirmButtonColor={theme.tokens.colors.error600}
      confirmLoading={isDeleting}
      onCancel={onClose}
      onConfirm={canDelete ? handleConfirm : undefined}
    >
      <VStack space="md">
        <Text {...styles.settingLabel}>{question?.questionText}</Text>

        {canDelete ? (
          <>
            <Text {...styles.fieldMeta}>
              {t('admin.formsSurveys.delete.message')}
            </Text>
            <Text {...styles.fieldMeta}>
              {t(`admin.formsSurveys.delete.scope.${templateType}`)}
            </Text>
          </>
        ) : (
          <Box {...styles.warningBox}>
            <HStack space="sm" alignItems="flex-start">
              <LucideIcon name="AlertTriangle" size={16} color="$warning600" />
              <Text flex={1} {...styles.warningText}>
                {dependents.length
                  ? t('admin.formsSurveys.delete.usedByQuestions', {
                      questions: dependents
                        .map(item => `"${item.questionText}"`)
                        .join(', '),
                    })
                  : t('admin.formsSurveys.delete.lastInTab')}
              </Text>
            </HStack>
          </Box>
        )}
      </VStack>
    </Modal>
  );
};

/** View Form: questions by tab and card, as the LC sees them; questions can be edited, duplicated and deleted */
const FormViewScreen = () => {
  const { t } = useLanguage();
  const { isMobile } = usePlatform();
  const { showAlert } = useAlert();
  const navigation = useNavigation();
  const route = useRoute();
  const formId =
    (route.params as { formId?: string } | undefined)?.formId || '';

  const [form, setForm] = useState<FormDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTab, setSelectedTab] = useState('');
  const [editing, setEditing] = useState<FormQuestion | null>(null);
  const [duplicating, setDuplicating] = useState<FormQuestion | null>(null);
  const [deleting, setDeleting] = useState<FormQuestion | null>(null);
  // Question actions stay hidden until Settings load; the utility service blocks a turned-off action anyway
  const [settings, setSettings] = useState<AdminSettings | null>(null);

  useEffect(() => {
    getAdminSettings()
      .then(setSettings)
      .catch(() => setSettings(DEFAULT_ADMIN_SETTINGS));
  }, []);

  const load = useCallback(async () => {
    if (!formId) return;
    try {
      const details = await getFormDetails(formId);
      setForm(details);
      setSelectedTab(current =>
        details.tabs.some(tab => tab.code === current)
          ? current
          : details.tabs[0]?.code || '',
      );
      setError('');
    } catch (err: any) {
      setError(
        err?.response?.data?.message || t('admin.formsSurveys.loadFailed'),
      );
    } finally {
      setIsLoading(false);
    }
  }, [formId, t]);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      load();
    }, [load]),
  );

  // Conditions store the parent's option value; show its label instead
  const optionLabelOf = useMemo(() => {
    const byExternalId: Record<string, FormQuestion> = {};
    form?.questions.forEach(q => (byExternalId[q.externalId] = q));
    return (externalId: string, value: any) => {
      const values = Array.isArray(value) ? value : [value];
      const options = byExternalId[externalId]?.options || [];
      return values
        .map(
          v =>
            options.find(option => String(option.value) === String(v))?.label ??
            String(v),
        )
        .join(', ');
    };
  }, [form]);

  // Options of the question being edited that another question's condition uses (cannot be removed)
  const lockedOptions = useMemo(() => {
    const locked: Record<string, string> = {};
    if (!editing) return locked;
    form?.questions.forEach(q =>
      q.conditions
        .filter(condition => condition.parentExternalId === editing.externalId)
        .forEach(condition =>
          (Array.isArray(condition.value)
            ? condition.value
            : [condition.value]
          ).forEach((value: any) => (locked[String(value)] = q.questionText)),
        ),
    );
    return locked;
  }, [form, editing]);

  const goBack = () => {
    // @ts-ignore - route names are not typed for admin screens
    navigation.navigate('forms-surveys-management');
  };

  const handleEditSave = async (data: FormQuestionUpdate) => {
    if (!editing) return;
    try {
      await editFormQuestion(editing.id, data);
      showAlert('success', t('admin.formsSurveys.edit.saved'));
      setEditing(null);
      await load();
    } catch (err: any) {
      showAlert(
        'error',
        err?.response?.data?.message || t('admin.formsSurveys.edit.saveFailed'),
      );
    }
  };

  const handleDuplicate = async (target: FormCopyTarget, tabCode: string) => {
    if (!duplicating) return;
    try {
      await copyFormQuestion(duplicating.id, duplicating.criteriaId, target);
      showAlert('success', t('admin.formsSurveys.duplicate.done'));
      setDuplicating(null);
      setSelectedTab(tabCode);
      await load();
    } catch (err: any) {
      showAlert(
        'error',
        err?.response?.data?.message ||
          t('admin.formsSurveys.duplicate.failed'),
      );
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteFormQuestion(deleting.id);
      showAlert('success', t('admin.formsSurveys.delete.done'));
      setDeleting(null);
      await load();
    } catch (err: any) {
      showAlert(
        'error',
        err?.response?.data?.message || t('admin.formsSurveys.delete.failed'),
      );
    }
  };

  // A card's questions are in one criteria (checked on the data), so the new order goes to that criteria
  const handleReorder = async (ordered: FormQuestion[]) => {
    try {
      await reorderFormQuestions(
        ordered[0].criteriaId,
        ordered.map(question => question.id),
      );
      showAlert('success', t('admin.formsSurveys.reorder.saved'));
      await load();
      return true;
    } catch (err: any) {
      showAlert(
        'error',
        err?.response?.data?.message || t('admin.formsSurveys.reorder.failed'),
      );
      return false;
    }
  };

  const backButton = (
    <Pressable {...styles.backButton} onPress={goBack}>
      <HStack space="sm" alignItems="center">
        <LucideIcon
          name="ArrowLeft"
          size={16}
          color={theme.tokens.colors.textForeground}
        />
        <Text {...styles.backButtonText}>
          {t('admin.formsSurveys.view.backToForms')}
        </Text>
      </HStack>
    </Pressable>
  );

  if (isLoading && !form) {
    return (
      <VStack {...styles.container}>
        {backButton}
        <Box py="$10" alignItems="center">
          <Spinner size="large" />
        </Box>
      </VStack>
    );
  }

  if (!form) {
    return (
      <VStack {...styles.container}>
        {backButton}
        <Box {...styles.card}>
          <Text {...styles.settingLabel}>
            {error || t('admin.formsSurveys.loadFailed')}
          </Text>
        </Box>
      </VStack>
    );
  }

  const activeTab =
    form.tabs.find(tab => tab.code === selectedTab) || form.tabs[0];

  const infoRows = [
    {
      key: 'type',
      label: t('admin.formsSurveys.table.type'),
      value: t(`admin.formsSurveys.templateType.${form.templateType}`),
    },
    {
      key: 'sections',
      label: t('admin.formsSurveys.view.totalSections'),
      value: t('admin.formsSurveys.view.sectionsCount', {
        count: form.tabs.length,
      }),
    },
    {
      key: 'questions',
      label: t('admin.formsSurveys.view.totalQuestions'),
      value: t('admin.formsSurveys.view.questionsCount', {
        count: form.questions.length,
      }),
    },
  ];

  return (
    <VStack {...styles.container}>
      {/* Back button, form name and status */}
      <VStack space="sm">
        {backButton}
        <HStack space="sm" alignItems="center" flexWrap="wrap" mt="$1">
          <Text {...styles.title}>{form.name}</Text>
          <FormStatusBadge status={form.status} />
        </HStack>
      </VStack>

      <HStack
        space="lg"
        flexDirection={isMobile ? 'column' : 'row'}
        alignItems="flex-start"
      >
        {/* Tabs and their cards, as in the LC app */}
        <VStack
          space="md"
          flex={isMobile ? undefined : 2}
          width={isMobile ? '100%' : undefined}
        >
          <VStack>
            <Text {...styles.sectionHeading}>
              {t('admin.formsSurveys.view.formPreview')}
            </Text>
            <Text {...styles.description}>
              {t('admin.formsSurveys.view.previewHelper')}
            </Text>
          </VStack>

          <HStack {...styles.tabBar}>
            {form.tabs.map(tab => {
              const isActive = tab.code === activeTab?.code;
              return (
                <Pressable
                  key={tab.code}
                  {...styles.tab}
                  {...(isActive && styles.tabActive)}
                  onPress={() => setSelectedTab(tab.code)}
                >
                  <HStack space="xs" alignItems="center">
                    <Text
                      {...styles.tabText}
                      {...(isActive && styles.tabTextActive)}
                    >
                      {tab.name}
                    </Text>
                    <Box {...styles.tabCount}>
                      <Text {...styles.tabCountText}>{tab.questionCount}</Text>
                    </Box>
                  </HStack>
                </Pressable>
              );
            })}
          </HStack>

          {activeTab?.cards.map(card => (
            <Box key={card.key} {...styles.card}>
              <HStack
                alignItems="center"
                justifyContent="space-between"
                mb="$3"
              >
                <Text {...styles.cardTitle} mb="$0">
                  {card.title ||
                    t('admin.formsSurveys.view.untitledCard', {
                      page: card.page || '-',
                    })}
                </Text>
                <Text {...styles.fieldMeta}>
                  {t('admin.formsSurveys.view.questionsCount', {
                    count: card.questions.length,
                  })}
                </Text>
              </HStack>
              <CardQuestions
                card={card}
                optionLabelOf={optionLabelOf}
                isBusy={isLoading}
                onEdit={settings?.canEditQuestion ? setEditing : undefined}
                onDuplicate={
                  settings?.canDuplicateQuestion ? setDuplicating : undefined
                }
                onDelete={settings?.canDeleteQuestion ? setDeleting : undefined}
                onReorder={handleReorder}
              />
            </Box>
          ))}
        </VStack>

        {/* Form information */}
        <VStack
          space="md"
          flex={isMobile ? undefined : 1}
          width={isMobile ? '100%' : undefined}
        >
          <Text {...styles.sectionHeading}>
            {t('admin.formsSurveys.view.formSettings')}
          </Text>

          <Box {...styles.card}>
            <Text {...styles.settingsCardTitle}>
              {t('admin.formsSurveys.view.formInformation')}
            </Text>
            {infoRows.map((row, index) => (
              <VStack key={row.key}>
                {index > 0 && <Box {...styles.divider} />}
                <Text {...styles.infoLabel}>{row.label}</Text>
                <Text {...styles.infoValue}>{row.value}</Text>
              </VStack>
            ))}
          </Box>
        </VStack>
      </HStack>

      <EditQuestionModal
        question={editing}
        templateType={form.templateType}
        lockedOptions={lockedOptions}
        optionRules={settings || DEFAULT_ADMIN_SETTINGS}
        onClose={() => setEditing(null)}
        onSave={handleEditSave}
      />

      <DuplicateQuestionModal
        question={duplicating}
        tabs={form.tabs}
        templateType={form.templateType}
        onClose={() => setDuplicating(null)}
        onConfirm={handleDuplicate}
      />

      <DeleteQuestionModal
        question={deleting}
        tabs={form.tabs}
        questions={form.questions}
        templateType={form.templateType}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </VStack>
  );
};

export default FormViewScreen;

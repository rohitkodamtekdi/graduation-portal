/**
 * Template Management (admin) types.
 * An IDP template is a pathway category (e.g. Entrepreneurship Pathway); its pillars are the
 * pathway's child categories, and pillar tasks come from the project templates linked to them.
 */

export type TemplateStatus = 'Active' | 'Inactive';

export interface TemplateTask {
  /** Task _id, used to update the task */
  taskId: string;
  /** Display id (externalId, or _id when missing) */
  id: string;
  name: string;
  description: string;
  /** Title of the project template this task belongs to */
  projectTemplate: string;
  /** _id of that project template; tasks are reordered within it */
  projectTemplateId: string;
  /** True when the task's project template is used by more than one pathway */
  isShared: boolean;
  /** Sub-task _ids, removed from the template together with the task */
  childTaskIds: string[];
}

/**
 * A direct child category of a pillar (e.g. Livelihoods > Retail and Trade).
 * Only this level is shown: the IDP flow lets the LC pick only these, not deeper levels.
 */
export interface TemplateSubCategory {
  id: string;
  name: string;
  description: string;
  status: TemplateStatus;
}

export interface TemplatePillar {
  id: string;
  name: string;
  description: string;
  status: TemplateStatus;
  /** Direct child categories of the pillar */
  subCategories: TemplateSubCategory[];
  /** session_category for new session tasks in this pillar ('' when none) */
  sessionCategory: string;
  /** Project templates linked to this pillar; a new task is added to one of these */
  projectTemplates: PillarProjectTemplate[];
  tasks: TemplateTask[];
}

export interface Template {
  id: string;
  externalId?: string;
  templateName: string;
  description: string;
  status: TemplateStatus;
  creator: string;
  createdDate: string;
  lastUpdated: string;
  lastUpdatedBy: string;
  tasks: number;
  pillars: TemplatePillar[];
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  status?: 'active' | 'inactive';
}

export interface TaskUpdate {
  name?: string;
  description?: string;
}

export interface PillarProjectTemplate {
  id: string;
  title: string;
  /** Used by more than one pathway, so a new task shows up in all of them */
  isShared: boolean;
  /** Task _ids not shown on screen (deleted tasks, sub-tasks); kept after the shown tasks when the order is saved */
  otherTaskIds: string[];
  /** externalIds of the deleted tasks; kept at the end of taskSequence when the order is saved */
  otherTaskSequence: string[];
}

/** '' = plain task; the others make the task schedulable in the LC's IDP */
export type TaskSupportType = '' | 'training' | 'additional_service' | 'asset';

/** Admin Settings: which Template Management and Forms and Surveys actions are allowed (all on by default) */
export interface AdminSettings {
  canAddTask: boolean;
  canEditTask: boolean;
  canDeleteTask: boolean;
  canEditQuestion: boolean;
  canDuplicateQuestion: boolean;
  canDeleteQuestion: boolean;
  /** Options of multiple choice questions, changed while editing a question */
  canAddOption: boolean;
  canEditOption: boolean;
  canDeleteOption: boolean;
}

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  canAddTask: true,
  canEditTask: true,
  canDeleteTask: true,
  canEditQuestion: true,
  canDuplicateQuestion: true,
  canDeleteQuestion: true,
  canAddOption: true,
  canEditOption: true,
  canDeleteOption: true,
};

export interface TaskCreate {
  name: string;
  description?: string;
  supportOfferingType?: TaskSupportType;
  sessionCategory?: string;
}

/**
 * Forms and Surveys (admin): observation forms from samiksha, read and edited through brac-utility.
 * A form is a template solution; LCs fill its child copies (one per project, or one shared for standalone forms).
 */
export type FormStatus = 'Active' | 'Inactive';

/** project = filled as a task inside a project (one child per project); standalone = one shared child */
export type FormTemplateType = 'project' | 'standalone';

export interface FormListItem {
  id: string;
  name: string;
  externalId: string;
  templateType: FormTemplateType;
  /** Number of child solutions (copies the LCs fill) */
  childCount: number;
  lastUpdated: string;
  status: FormStatus;
}

export interface FormQuestionOption {
  value: string | number;
  label: string;
}

export interface FormQuestionCondition {
  parentExternalId: string;
  operator: string;
  value: any;
  parentQuestionText: string;
}

export interface FormQuestion {
  id: string;
  externalId: string;
  /** Template criteria holding the question (needed to duplicate it) */
  criteriaId: string;
  /** Tab code, e.g. S1 */
  sectionCode: string;
  questionText: string;
  questionTextSecondary: string;
  responseType: string;
  options: FormQuestionOption[];
  /** Values of deleted options; never given to a new option */
  removedOptionValues: string[];
  page?: string;
  sectionHeader: string | null;
  hint: string | null;
  /** LC must answer it (validation.required) */
  required: boolean;
  /** Shown only when these answers are given (empty when always shown) */
  conditions: FormQuestionCondition[];
}

/** A card inside a tab: the tab's questions with the same page; titled by their sectionHeader */
export interface FormCard {
  key: string;
  page: string;
  title: string;
  questions: FormQuestion[];
}

/** A tab of the form as the LC sees it (Basic Info, Income..): one section code across the form's criteria */
export interface FormTab {
  code: string;
  name: string;
  cards: FormCard[];
  questionCount: number;
}

export interface FormDetails {
  id: string;
  name: string;
  externalId: string;
  status: FormStatus;
  templateType: FormTemplateType;
  tabs: FormTab[];
  /** Every question in tab order */
  questions: FormQuestion[];
}

export interface FormImpact {
  childSolutions: number;
  observations: number;
  inProgressSubmissions: number;
  completedSubmissions: number;
}

/** Where a duplicate goes: right after this question of that criteria */
export interface FormCopyTarget {
  criteriaId: string;
  afterQuestionId: string;
}

export interface FormQuestionUpdate {
  questionText?: string;
  questionTextSecondary?: string;
  options?: FormQuestionOption[];
  hint?: string;
  /** Only required is changed; the question's other validation rules stay as they are */
  validation?: { required: boolean };
}

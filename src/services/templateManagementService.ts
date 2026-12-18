import api from './api';
import { API_ENDPOINTS } from './apiEndpoints';
import { BRAC_UTILITY_ENDPOINTS } from './bracUtilityEndpoints';
import offlineStorage from './offlineStorage';
import { STORAGE_KEYS } from '@constants/STORAGE_KEYS';
import {
  CategoryUpdate,
  FormCard,
  FormCopyTarget,
  FormDetails,
  FormImpact,
  FormListItem,
  FormQuestion,
  FormQuestionUpdate,
  FormTab,
  PillarProjectTemplate,
  TaskCreate,
  AdminSettings,
  TaskUpdate,
  Template,
  TemplatePillar,
  TemplateStatus,
  TemplateSubCategory,
  TemplateTask,
} from '@app-types/templateManagement';

const TEMPLATES_PAGE_SIZE = 100;
const MAX_TEMPLATE_PAGES = 20;
const IDP_KEYWORD = 'idp';

const isRemoved = (item: any) => item?.isDeleted === true || item?.deleted === true;

// List APIs send `result: {}` (not an array) when nothing is found
const asArray = (value: any): any[] => (Array.isArray(value) ? value : []);

const toStatus = (status?: string): TemplateStatus => (status === 'active' ? 'Active' : 'Inactive');

// Categories created without a description get the model default 'default'; treat it as empty
const toDescription = (description?: string) => (description && description !== 'default' ? description : '');

const toDate = (value?: string) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const toDateTime = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${toDate(value)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// session_category of a pillar's session tasks, from the pillar externalId (e.g. L1_LH_EMP -> livelihoods)
const SESSION_CATEGORY_BY_PILLAR_PREFIX: Record<string, string> = {
  L1_SE_: 'social_empowerment',
  L1_FI_: 'financial_inclusion',
  L1_LH_: 'livelihoods',
};
const toSessionCategory = (externalId?: string) =>
  Object.entries(SESSION_CATEGORY_BY_PILLAR_PREFIX).find(([prefix]) => externalId?.startsWith(prefix))?.[1] || '';

const bySequence = (a: any, b: any) => (a?.sequenceNumber ?? 0) - (b?.sequenceNumber ?? 0);

// The templates list API returns at most 100 per page, so read every page
const fetchAllProjectTemplates = async (): Promise<any[]> => {
  const all: any[] = [];
  for (let page = 1; page <= MAX_TEMPLATE_PAGES; page++) {
    const response = await api.get(
      `${API_ENDPOINTS.PROJECT_TEMPLATES_WITH_TASKS}&page=${page}&limit=${TEMPLATES_PAGE_SIZE}`,
    );
    const batch = asArray(response.data?.result);
    all.push(...batch);
    if (batch.length < TEMPLATES_PAGE_SIZE) break;
  }
  return all.filter(template => !isRemoved(template));
};

// Creator/updater are stored as user ids; names are looked up once. Unknown ids fall back to '—' in the UI.
const fetchUserNames = async (userIds: string[]): Promise<Record<string, string>> => {
  const ids = [...new Set(userIds)].map(Number).filter(id => !Number.isNaN(id));
  if (ids.length === 0) return {};

  try {
    // Same source api.ts uses for the tenant headers: the logged-in user's stored data
    const userData = await offlineStorage.read<any>(STORAGE_KEYS.AUTH_USER).catch(() => null);
    const tenantCode = userData?.tenant_code || 'brac';
    const response = await api.post(
      `${API_ENDPOINTS.USERS_LIST}?tenant_code=${tenantCode}&type=all&page=1&limit=${ids.length}`,
      { user_ids: ids },
    );
    return asArray(response.data?.result?.data).reduce<Record<string, string>>((names, user) => {
      names[String(user.id)] = user.name;
      return names;
    }, {});
  } catch {
    return {};
  }
};

// All category ids and external ids under a category (any depth), including itself
const getCategorySubtreeKeys = (category: any, childrenByParent: Map<string, any[]>) => {
  const keys = new Set<string>([category._id, category.externalId].filter(Boolean));
  const stack = [category._id];
  while (stack.length) {
    (childrenByParent.get(stack.pop() as string) || []).forEach(child => {
      keys.add(child._id);
      if (child.externalId) keys.add(child.externalId);
      stack.push(child._id);
    });
  }
  return keys;
};

const latestBy = (items: any[], field: 'updatedAt' | 'createdAt', newest = true) =>
  items
    .filter(item => item?.[field])
    .sort((a, b) => (newest ? -1 : 1) * String(a[field]).localeCompare(String(b[field])))[0];

/**
 * Builds the IDP templates for Template Management:
 * pathways (root IDP categories) -> pillars (child categories) -> tasks of linked project templates.
 * Uses the admin categories API so inactive pathways and pillars are included.
 */
export const getIdpTemplates = async (): Promise<Template[]> => {
  const [categoriesResponse, projectTemplates] = await Promise.all([
    api.get(API_ENDPOINTS.IDP_TEMPLATE_CATEGORIES),
    fetchAllProjectTemplates(),
  ]);

  const categories = asArray(categoriesResponse.data?.result).filter(category => !isRemoved(category));

  const childrenByParent = new Map<string, any[]>();
  categories.forEach(category => {
    if (!category.parentId) return;
    const siblings = childrenByParent.get(String(category.parentId)) || [];
    siblings.push(category);
    childrenByParent.set(String(category.parentId), siblings);
  });

  // Only the pillar's direct children: the IDP flow lets the LC pick only this level
  const toSubCategories = (parentId: string): TemplateSubCategory[] =>
    [...(childrenByParent.get(parentId) || [])].sort(bySequence).map(category => ({
      id: category._id,
      name: category.name || '',
      description: toDescription(category.description),
      status: toStatus(category.status),
    }));

  const pathways = categories
    .filter(category => !category.parentId && (category.keywords || []).includes(IDP_KEYWORD))
    .sort(bySequence);

  const linkedTo = (template: any, keys: Set<string>) =>
    (template.categories || []).some((c: any) => keys.has(c?._id) || keys.has(c?.externalId));

  // Pillar -> linked project templates, and project template -> pathways using it (to flag shared tasks)
  const pathwaysByTemplate = new Map<string, Set<string>>();
  const pillarsByPathway = pathways.map(pathway => {
    const pillars = [...(childrenByParent.get(String(pathway._id)) || [])].sort(bySequence).map(pillar => {
      const keys = getCategorySubtreeKeys(pillar, childrenByParent);
      const templates = projectTemplates.filter(template => linkedTo(template, keys));
      templates.forEach(template => {
        const used = pathwaysByTemplate.get(template._id) || new Set<string>();
        used.add(pathway._id);
        pathwaysByTemplate.set(template._id, used);
      });
      return { pillar, templates };
    });
    return { pathway, pillars };
  });

  // The list API already returns tasks in the template's taskSequence order, which the reorder saves
  const toTasks = (projectTemplate: any): TemplateTask[] =>
    asArray(projectTemplate.tasks)
      .filter((task: any) => task && !isRemoved(task))
      .map((task: any) => ({
        taskId: task._id,
        id: task.externalId || task._id,
        name: task.name || '',
        description: task.description || '',
        projectTemplate: projectTemplate.title || '',
        projectTemplateId: projectTemplate._id,
        isShared: (pathwaysByTemplate.get(projectTemplate._id)?.size || 0) > 1,
        childTaskIds: asArray(task.children).map((child: any) => child?._id).filter(Boolean),
      }));

  const built = pillarsByPathway.map(({ pathway, pillars }) => {
    const templates = [...new Map(pillars.flatMap(p => p.templates).map(t => [t._id, t])).values()];
    const everything = [pathway, ...pillars.map(p => p.pillar), ...templates];
    return {
      pathway,
      pillars: pillars.map(({ pillar, templates: pillarTemplates }): TemplatePillar => ({
        id: pillar._id,
        name: pillar.name || '',
        description: toDescription(pillar.description),
        status: toStatus(pillar.status),
        subCategories: toSubCategories(String(pillar._id)),
        sessionCategory: toSessionCategory(pillar.externalId),
        projectTemplates: pillarTemplates.map(template => {
          const rawTasks = asArray(template.tasks).filter(Boolean);
          const removed = rawTasks.filter(isRemoved);
          return {
            id: template._id,
            title: template.title || '',
            isShared: (pathwaysByTemplate.get(template._id)?.size || 0) > 1,
            otherTaskIds: [
              ...removed.map((task: any) => task._id),
              ...rawTasks.flatMap((task: any) => asArray(task.children).map((child: any) => child?._id)),
            ].filter(Boolean),
            otherTaskSequence: removed.map((task: any) => task.externalId).filter(Boolean),
          };
        }),
        tasks: pillarTemplates.flatMap(toTasks),
      })),
      created: pathway.createdAt ? pathway : latestBy(templates, 'createdAt', false),
      updated: latestBy(everything, 'updatedAt'),
    };
  });

  const names = await fetchUserNames(
    built.flatMap(({ created, updated }) => [created?.createdBy, updated?.updatedBy].filter(Boolean)),
  );

  return built.map(({ pathway, pillars, created, updated }) => ({
    id: pathway._id,
    externalId: pathway.externalId,
    templateName: pathway.name || '',
    description: toDescription(pathway.description),
    status: toStatus(pathway.status),
    creator: names[String(created?.createdBy)] || '',
    createdDate: toDate(created?.createdAt),
    lastUpdated: toDateTime(updated?.updatedAt),
    lastUpdatedBy: names[String(updated?.updatedBy)] || '',
    tasks: pillars.reduce((total, pillar) => total + pillar.tasks.length, 0),
    pillars,
  }));
};

/** Admin: update a pathway or pillar (name, description, status). Applies to new IDPs only. */
export const updateIdpCategory = async (categoryId: string, data: CategoryUpdate) => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.IDP_TEMPLATE_UPDATE_CATEGORY(categoryId), data);
  return response.data;
};

/** Admin: update a task (name, description). Applies to new IDPs only. */
export const updateIdpTask = async (taskId: string, data: TaskUpdate) => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.IDP_TEMPLATE_UPDATE_TASK(taskId), data);
  return response.data;
};

/**
 * Admin: save a new task order for a project template (saved by the existing template update API).
 * New IDPs follow taskSequence. Applies to new IDPs only.
 */
const taskList = (projectTemplate: PillarProjectTemplate, orderedTasks: TemplateTask[], droppedTaskIds: string[] = []) => ({
  tasks: [
    ...orderedTasks.map(task => task.taskId),
    ...projectTemplate.otherTaskIds.filter(id => !droppedTaskIds.includes(id)),
  ],
  taskSequence: [...orderedTasks.map(task => task.id), ...projectTemplate.otherTaskSequence],
});

export const reorderIdpTasks = async (projectTemplate: PillarProjectTemplate, orderedTasks: TemplateTask[]) => {
  const response = await api.post(
    BRAC_UTILITY_ENDPOINTS.IDP_TEMPLATE_REORDER_TASKS(projectTemplate.id),
    taskList(projectTemplate, orderedTasks),
  );
  return response.data;
};

/**
 * Admin: delete a task (and its sub-tasks) by saving the template's task list without it.
 * The task document stays; only new IDPs leave it out.
 */
export const deleteIdpTask = async (
  projectTemplate: PillarProjectTemplate,
  remainingTasks: TemplateTask[],
  task: TemplateTask,
) => {
  const response = await api.post(
    BRAC_UTILITY_ENDPOINTS.IDP_TEMPLATE_DELETE_TASK(projectTemplate.id),
    taskList(projectTemplate, remainingTasks, task.childTaskIds),
  );
  return response.data;
};

/** Admin Settings: which Template Management and Forms and Surveys actions are allowed (all on until turned off) */
export const getAdminSettings = async (): Promise<AdminSettings> => {
  const response = await api.get(BRAC_UTILITY_ENDPOINTS.ADMIN_SETTINGS);
  return response.data?.result;
};

export const updateAdminSettings = async (changes: Partial<AdminSettings>): Promise<AdminSettings> => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.ADMIN_UPDATE_SETTINGS, changes);
  return response.data?.result;
};

/** Admin: add a task at the end of a project template. Applies to new IDPs only. */
export const createIdpTask = async (templateId: string, data: TaskCreate) => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.IDP_TEMPLATE_CREATE_TASK(templateId), data);
  return response.data;
};

// Forms and Surveys (admin)
const FORMS_PAGE_SIZE = 100;

/** Admin: observation form templates (the samiksha list API returns at most 100 per page, so read every page) */
export const getForms = async (): Promise<FormListItem[]> => {
  const all: any[] = [];
  for (let page = 1; page <= MAX_TEMPLATE_PAGES; page++) {
    const response = await api.get(`${BRAC_UTILITY_ENDPOINTS.FORMS_LIST}?page=${page}&limit=${FORMS_PAGE_SIZE}`);
    const batch = asArray(response.data?.result?.data);
    all.push(...batch);
    if (batch.length < FORMS_PAGE_SIZE) break;
  }
  return all.map(form => ({
    id: form._id,
    name: form.name || '',
    externalId: form.externalId || '',
    templateType: form.templateType === 'project' ? 'project' : 'standalone',
    childCount: form.childCount || 0,
    lastUpdated: form.updatedAt || form.createdAt || '',
    status: toStatus(form.status),
  }));
};

const toQuestion = (question: any, criteriaId: string): FormQuestion => ({
  id: question._id,
  externalId: question.externalId || '',
  criteriaId,
  sectionCode: question.sectionCode || '',
  questionText: question.questionText || '',
  questionTextSecondary: question.questionTextSecondary || '',
  responseType: question.responseType || '',
  options: asArray(question.options).map((option: any) => ({ value: option?.value, label: option?.label ?? '' })),
  removedOptionValues: asArray(question.removedOptionValues).map(String),
  page: question.page,
  sectionHeader: question.sectionHeader || null,
  hint: question.hint || null,
  required: question.validation?.required === true || question.validation?.required === 'true',
  conditions: asArray(question.visibleIfResolved),
});

const pageNumber = (page: string) => Number((page.match(/\d+/) || [])[0] ?? Number.MAX_SAFE_INTEGER);

/** Tabs (section codes, named by solution.sections) with cards (same page) as the LC app shows them */
const toTabs = (questions: FormQuestion[], sectionNames: Record<string, string>): FormTab[] => {
  const codes = [...Object.keys(sectionNames)];
  questions.forEach(q => !codes.includes(q.sectionCode) && codes.push(q.sectionCode));

  return codes
    .map(code => {
      const cards: FormCard[] = [];
      questions
        .filter(q => q.sectionCode === code)
        .forEach(question => {
          const page = question.page || '';
          let card = cards.find(item => item.page === page);
          if (!card) {
            card = { key: `${code}-${page}`, page, title: '', questions: [] };
            cards.push(card);
          }
          card.questions.push(question);
          if (!card.title && question.sectionHeader) card.title = question.sectionHeader;
        });
      cards.sort((a, b) => pageNumber(a.page) - pageNumber(b.page));
      return {
        code,
        name: sectionNames[code] || code,
        cards,
        questionCount: cards.reduce((total, card) => total + card.questions.length, 0),
      };
    })
    .filter(tab => tab.questionCount > 0);
};

/** Admin: one form with its tabs, cards and questions, in the order the LC sees them */
export const getFormDetails = async (formId: string): Promise<FormDetails> => {
  const response = await api.get(BRAC_UTILITY_ENDPOINTS.FORM_DETAILS(formId));
  const { solution = {}, criteria = [] } = response.data?.result || {};
  const questions: FormQuestion[] = asArray(criteria).flatMap((item: any) =>
    asArray(item.questions).map((question: any) => toQuestion(question, item._id)),
  );
  const tabs = toTabs(questions, solution.sections || {});
  return {
    id: solution._id,
    name: solution.name || '',
    externalId: solution.externalId || '',
    status: toStatus(solution.status),
    templateType: solution.templateType === 'project' ? 'project' : 'standalone',
    tabs,
    questions: tabs.flatMap(tab => tab.cards.flatMap(card => card.questions)),
  };
};

/** Admin: how many LC copies, observations and submissions a change to this form reaches */
export const getFormImpact = async (formId: string): Promise<FormImpact> => {
  const response = await api.get(BRAC_UTILITY_ENDPOINTS.FORM_IMPACT(formId));
  const result = response.data?.result || {};
  return {
    childSolutions: result.childSolutions || 0,
    observations: result.observations || 0,
    inProgressSubmissions: result.inProgressSubmissions || 0,
    completedSubmissions: result.completedSubmissions || 0,
  };
};

/** Admin: edit a question; samiksha updates the template (and the shared LC copy for standalone forms). Answers already given are not changed. */
export const editFormQuestion = async (questionId: string, data: FormQuestionUpdate) => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.FORM_EDIT_QUESTION(questionId), data);
  return response.data;
};

/** Admin: duplicate a question right after target.afterQuestionId (any tab/card of the form) */
export const copyFormQuestion = async (questionId: string, criteriaId: string, target: FormCopyTarget) => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.FORM_COPY_QUESTION(questionId), {
    criteriaId,
    targetCriteriaId: target.criteriaId,
    afterQuestionId: target.afterQuestionId,
  });
  return response.data;
};

/** Admin: new order of one card's questions (they keep the card's places in the tab) */
export const reorderFormQuestions = async (criteriaId: string, questionIds: string[]) => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.FORM_REORDER_QUESTIONS(criteriaId), { questionIds });
  return response.data;
};

/** Admin: delete a question from the template (and the shared LC copy for standalone forms) */
export const deleteFormQuestion = async (questionId: string) => {
  const response = await api.post(BRAC_UTILITY_ENDPOINTS.FORM_DELETE_QUESTION(questionId));
  return response.data;
};

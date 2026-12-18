// brac-utility is called directly, not through the /api gateway.
// BRAC_UTILITY_API_BASE_URL is the full base url, e.g. http://localhost:3567/brac-utility/v1
// (literal `process.env.NAME` only: webpack DefinePlugin replaces it at build time)
// @ts-ignore - process.env is injected at build time
const utilityBaseUrl = (process.env.BRAC_UTILITY_API_BASE_URL || '').trim().replace(/\/+$/, '');

const utilityUrl = (path: string) => {
  // Without this an unset variable would send the request to API_BASE_URL
  if (!utilityBaseUrl) throw new Error('BRAC_UTILITY_API_BASE_URL is not configured. Add it to your .env file.');
  return `${utilityBaseUrl}${path}`;
};

export const BRAC_UTILITY_ENDPOINTS = {
  // Template Management (admin): brac-utility checks the admin and calls the internal project APIs
  IDP_TEMPLATE_UPDATE_CATEGORY: (categoryId: string) => utilityUrl(`/templates/updateCategory/${categoryId}`),
  IDP_TEMPLATE_UPDATE_TASK: (taskId: string) => utilityUrl(`/templates/updateTask/${taskId}`),
  IDP_TEMPLATE_CREATE_TASK: (templateId: string) => utilityUrl(`/templates/createTask/${templateId}`),
  IDP_TEMPLATE_REORDER_TASKS: (templateId: string) => utilityUrl(`/templates/reorderTasks/${templateId}`), // tasks + taskSequence
  IDP_TEMPLATE_DELETE_TASK: (templateId: string) => utilityUrl(`/templates/deleteTask/${templateId}`), // tasks + taskSequence without the task
  // Admin Settings: what admins may do in Template Management and Forms and Surveys
  get ADMIN_SETTINGS() {
    return utilityUrl('/templates/settings');
  },
  get ADMIN_UPDATE_SETTINGS() {
    return utilityUrl('/templates/updateSettings');
  },
  // Forms and Surveys (admin): observation forms in samiksha, through brac-utility (admin check)
  // A getter: used as a string, but the variable is only checked when it is read
  get FORMS_LIST() {
    return utilityUrl('/templates/formList');
  },
  FORM_DETAILS: (formId: string) => utilityUrl(`/templates/formDetails/${formId}`),
  FORM_IMPACT: (formId: string) => utilityUrl(`/templates/formImpact/${formId}`),
  FORM_EDIT_QUESTION: (questionId: string) => utilityUrl(`/templates/editQuestion/${questionId}`),
  FORM_COPY_QUESTION: (questionId: string) => utilityUrl(`/templates/copyQuestion/${questionId}`),
  FORM_REORDER_QUESTIONS: (criteriaId: string) => utilityUrl(`/templates/reorderQuestions/${criteriaId}`),
  FORM_DELETE_QUESTION: (questionId: string) => utilityUrl(`/templates/deleteQuestion/${questionId}`),
  REASSIGN_PARTICIPANTS: () => utilityUrl('/reassignment/start'),
};

const card = {
  bg: '$white' as const,
  borderWidth: 1,
  borderColor: '$borderColor' as const,
  borderRadius: '$xl' as const,
  p: '$4' as const,
};

const smallMuted = {
  fontSize: '$xs' as const,
  color: '$textMutedForeground' as const,
};

export const formViewStyles = {
  container: {
    space: 'lg' as const,
    pb: '$6' as const,
  },
  backButton: {
    alignSelf: 'flex-start' as const,
    bg: '$white' as const,
    borderWidth: 1,
    borderColor: '$borderLight300' as const,
    borderRadius: '$md' as const,
    px: '$3' as const,
    py: '$1.5' as const,
  },
  backButtonText: {
    fontSize: '$sm' as const,
    fontWeight: '$medium' as const,
    color: '$textForeground' as const,
  },
  title: {
    fontSize: '$2xl' as const,
    fontWeight: '$medium' as const,
    color: '$textForeground' as const,
  },
  sectionHeading: {
    fontSize: '$lg' as const,
    fontWeight: '$medium' as const,
    color: '$textForeground' as const,
  },
  description: {
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
    mt: '$1' as const,
  },
  card,
  cardTitle: {
    fontSize: '$md' as const,
    fontWeight: '$medium' as const,
    color: '$textForeground' as const,
    mb: '$3' as const,
  },
  settingsCardTitle: {
    fontSize: '$sm' as const,
    fontWeight: '$medium' as const,
    color: '$textForeground' as const,
    mb: '$3' as const,
  },
  fieldLabel: {
    fontSize: '$sm' as const,
    color: '$textForeground' as const,
  },
  required: {
    color: '$error600' as const,
  },
  // Read-only look for preview inputs
  disabledInput: {
    bg: '$backgroundLight50' as const,
    borderWidth: 1,
    borderColor: '$borderLight200' as const,
    borderRadius: '$md' as const,
    px: '$3' as const,
    py: '$2' as const,
  },
  placeholderText: {
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
  },
  optionsBox: {
    bg: '$backgroundLight50' as const,
    borderRadius: '$lg' as const,
    p: '$3' as const,
    space: 'sm' as const,
  },
  optionText: {
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
  },
  fieldMeta: smallMuted,
  settingLabel: {
    fontSize: '$sm' as const,
    color: '$textForeground' as const,
  },
  settingHelper: {
    ...smallMuted,
    mt: '$2' as const,
  },
  infoLabel: smallMuted,
  infoValue: {
    fontSize: '$sm' as const,
    color: '$textForeground' as const,
    mt: '$1' as const,
  },
  divider: {
    height: 1,
    bg: '$borderLight200' as const,
    my: '$3' as const,
  },
  iconButton: {
    p: '$1.5' as const,
    borderRadius: '$md' as const,
    borderWidth: 1,
    borderColor: '$borderLight200' as const,
    bg: '$white' as const,
  },
  conditionBox: {
    bg: '$info50' as const,
    borderWidth: 1,
    borderColor: '$info200' as const,
    borderRadius: '$md' as const,
    px: '$3' as const,
    py: '$2' as const,
  },
  conditionText: { fontSize: '$xs' as const, color: '$info700' as const },
  modalLabel: {
    fontSize: '$sm' as const,
    fontWeight: '$medium' as const,
    color: '$textForeground' as const,
  },
  optionValueBadge: {
    bg: '$backgroundLight100' as const,
    borderRadius: '$md' as const,
    px: '$2' as const,
    py: '$1' as const,
    width: 44,
    alignItems: 'center' as const,
  },
  warningBox: {
    bg: '$warning50' as const,
    borderWidth: 1,
    borderColor: '$warning200' as const,
    borderRadius: '$lg' as const,
    p: '$3' as const,
  },
  warningText: { fontSize: '$xs' as const, color: '$warning700' as const },
  optionInput: {
    bg: '$white' as const,
    borderWidth: 1,
    borderColor: '$borderLight300' as const,
  },
  addOptionButton: {
    alignSelf: 'flex-start' as const,
    borderWidth: 1,
    borderStyle: 'dashed' as const,
    borderColor: '$primary500' as const,
    borderRadius: '$md' as const,
    px: '$3' as const,
    py: '$1.5' as const,
    mt: '$1' as const,
  },
  addOptionText: { fontSize: '$sm' as const, color: '$primary500' as const },
  // Tab bar like the LC app's form tabs
  tabBar: {
    bg: '$backgroundLight100' as const,
    borderRadius: '$lg' as const,
    p: '$1' as const,
    flexWrap: 'wrap' as const,
    gap: '$1' as const,
  },
  tab: {
    px: '$3' as const,
    py: '$1.5' as const,
    borderRadius: '$md' as const,
  },
  tabActive: { bg: '$white' as const },
  tabText: { fontSize: '$sm' as const, color: '$textMutedForeground' as const },
  tabTextActive: {
    color: '$textForeground' as const,
    fontWeight: '$medium' as const,
  },
  tabCount: {
    bg: '$backgroundLight200' as const,
    borderRadius: '$full' as const,
    px: '$1.5' as const,
  },
  tabCountText: {
    fontSize: '$2xs' as const,
    color: '$textMutedForeground' as const,
  },
  // Line above the question a dragged question will be dropped on
  dropTarget: {
    borderTopWidth: 2,
    borderTopColor: '$primary500' as const,
    pt: '$2' as const,
  },
};

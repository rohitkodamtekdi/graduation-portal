const cellText = {
  fontWeight: '$normal' as const,
  fontSize: '$sm' as const,
  color: '$textForeground' as const,
};

export const formsSurveysStyles = {
  filterContainer: {
    mt: '$4' as const,
  },
  tableContainer: {
    bg: '$white' as const,
    padding: '$6' as const,
    borderRadius: '$xl' as const,
    borderWidth: 1,
    borderColor: '$borderColor' as const,
    mt: '$6' as const,
  },
  tableHeaderContainer: {
    mb: '$6' as const,
  },
  tableHeaderTitle: {
    fontWeight: '$normal' as const,
    fontSize: '$lg' as const,
    color: '$textForeground' as const,
  },
  tableHeaderDescription: {
    fontWeight: '$normal' as const,
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
    mt: '$1' as const,
  },
  formNameLink: {
    alignSelf: 'flex-start' as const,
    $web: { cursor: 'pointer' as const },
  },
  formNameText: {
    ...cellText,
    fontWeight: '$medium' as const,
  },
  formNameTextHovered: {
    color: '$primary500' as const,
    textDecorationLine: 'underline' as const,
  },
  cellText: {
    ...cellText,
    color: '$textMutedForeground' as const,
  },
  // Status badges: Active (green), Inactive (red)
  statusBadge: {
    paddingHorizontal: '$2' as const,
    paddingVertical: '$0.5' as const,
    borderRadius: '$md' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    alignSelf: 'flex-start' as const,
  },
  statusBadgeText: {
    fontWeight: '$medium' as const,
    fontSize: '$xs' as const,
  },
  statusActive: { bg: '$success600' as const },
  statusActiveText: { color: '$white' as const },
  statusInactive: { bg: '$error100' as const },
  statusInactiveText: { color: '$error700' as const },
};

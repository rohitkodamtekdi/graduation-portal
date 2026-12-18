export const settingsStyles = {
  card: {
    bg: '$white' as const,
    padding: '$6' as const,
    borderRadius: '$xl' as const,
    borderWidth: 1,
    borderColor: '$borderColor' as const,
    mt: '$6' as const,
  },
  cardHeader: {
    space: 'sm' as const,
    alignItems: 'center' as const,
    mb: '$1' as const,
  },
  cardTitle: {
    fontSize: '$lg' as const,
    fontWeight: '$semibold' as const,
    color: '$textForeground' as const,
  },
  cardDescription: {
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
    mb: '$4' as const,
  },
  groupHeader: {
    pt: '$5' as const,
    pb: '$2' as const,
    borderTopWidth: 1,
    borderColor: '$borderColor' as const,
  },
  groupTitle: {
    fontSize: '$sm' as const,
    fontWeight: '$semibold' as const,
    color: '$textForeground' as const,
    textTransform: 'uppercase' as const,
  },
  settingRow: {
    space: 'md' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    py: '$4' as const,
    borderTopWidth: 1,
    borderColor: '$borderColor' as const,
  },
  settingLabel: {
    fontSize: '$md' as const,
    fontWeight: '$medium' as const,
    color: '$textForeground' as const,
  },
  settingHelper: {
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
    mt: '$0.5' as const,
  },
  errorText: {
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
  },
};

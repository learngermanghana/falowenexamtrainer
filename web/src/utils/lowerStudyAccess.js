// An optional practice pass never supplies a seat or marking entitlement.
export function practiceOnly(profile, level) {
  return !!(profile?.blockedEnrollmentLevels?.includes(level) ||
    profile?.revisionLevels?.includes(level) ||
    profile?.lowerStudyPasses?.some(pass=>pass.level===level));
}

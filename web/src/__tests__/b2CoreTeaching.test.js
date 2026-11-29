import { B2_CORE_TEACHING, getB2CoreTeaching } from "../data/b2CoreTeaching";
import { B2_CORE_CHAPTERS } from "../data/b2CoreCurriculum";
test("all twenty B2 core chapters have aligned teaching and practice", () => {
  expect(B2_CORE_TEACHING).toHaveLength(20);
  B2_CORE_TEACHING.forEach((profile, index) => {
    expect(profile.topic).toBe(B2_CORE_CHAPTERS[index].topic);
    expect(profile.sourceDays).toEqual(B2_CORE_CHAPTERS[index].sourceDays);
    expect(profile.ideas).toHaveLength(5);
    expect(profile.vocabulary).toHaveLength(3);
    for (const key of ["grammar","explanation","example","exercise","solution","question","writing","summary"]) expect(profile[key]).toBeTruthy();
    profile.sourceDays.forEach(day => expect(getB2CoreTeaching(day)).toBe(profile));
  });
  expect(getB2CoreTeaching(28)).toBeNull();
});

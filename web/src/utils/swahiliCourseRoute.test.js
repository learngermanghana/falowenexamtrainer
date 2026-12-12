import { getSwahiliCampusRoute, isSwahiliCampusLesson } from "./swahiliCourseRoute";

const swahiliStudent = {
  user: { uid: "student-swahili" },
  studentProfile: { program: "swahili" },
};

describe("Kiswahili uses the existing Falowen Campus shell", () => {
  test("opens the signed-in Kiswahili course overview in Campus", () => {
    expect(getSwahiliCampusRoute({ pathname: "/swahili", ...swahiliStudent }))
      .toBe("/campus/course");
    expect(getSwahiliCampusRoute({ pathname: "/swahili/", ...swahiliStudent }))
      .toBe("/campus/course");
  });

  test("preserves workbook lesson and tab links when moving to Campus", () => {
    expect(getSwahiliCampusRoute({
      pathname: "/swahili/day-1",
      search: "?view=submit",
      ...swahiliStudent,
    })).toBe("/campus/course/swahili/day-1?view=submit");

    expect(getSwahiliCampusRoute({
      pathname: "/swahili/day-6/",
      search: "?teacher=1",
      ...swahiliStudent,
    })).toBe("/campus/course/swahili/day-6?teacher=1");
  });

  test("continues to serve public previews to visitors and non-Swahili accounts", () => {
    expect(getSwahiliCampusRoute({ pathname: "/swahili", user: null, studentProfile: null }))
      .toBeNull();
    expect(getSwahiliCampusRoute({
      pathname: "/swahili/day-1",
      user: { uid: "student-german" },
      studentProfile: { program: "german" },
    })).toBeNull();
  });

  test("opens both ends of the added range and rejects out-of-range lessons", () => {
    expect(getSwahiliCampusRoute({ pathname: "/swahili/day-2", ...swahiliStudent }))
      .toBe("/campus/course/swahili/day-2");
    expect(getSwahiliCampusRoute({ pathname: "/swahili/day-20", search: "?view=submit", ...swahiliStudent }))
      .toBe("/campus/course/swahili/day-20?view=submit");
    expect(getSwahiliCampusRoute({ pathname: "/swahili/day-21", ...swahiliStudent }))
      .toBeNull();
    expect(getSwahiliCampusRoute({ pathname: "/campus/course/swahili/day-6", ...swahiliStudent }))
      .toBeNull();
  });

  test("accepts a case-insensitive programme value", () => {
    expect(getSwahiliCampusRoute({
      pathname: "/swahili",
      user: { uid: "student-swahili" },
      studentProfile: { program: " Kiswahili " },
    })).toBeNull();
    expect(getSwahiliCampusRoute({
      pathname: "/swahili",
      user: { uid: "student-swahili" },
      studentProfile: { program: " SWAHILI " },
    })).toBe("/campus/course");
  });
});

test("B1 accepts new chapter URLs and historical workbook links",()=>{
  for(const day of [18,19,20,26,27,28]) expect(isSwahiliCampusLesson(`/campus/course/swahili/b1/day-${day}`)).toBe(true);
  expect(isSwahiliCampusLesson("/campus/course/swahili/b1/day-21")).toBe(false);
});

test("B2 chapter URLs are bounded to the 20-chapter syllabus",()=>{for(let day=1;day<=20;day++)expect(isSwahiliCampusLesson("/campus/course/swahili/b2/day-"+day)).toBe(true);for(const day of ["0","21","01","2/submit"])expect(isSwahiliCampusLesson("/campus/course/swahili/b2/day-"+day)).toBe(false);});

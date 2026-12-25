import i18n from "./index";

const flatten = (object, prefix = "") => Object.entries(object).flatMap(([key, value]) => {
  const path = prefix ? prefix + "." + key : key;
  return typeof value === "string" ? [[path, value]] : flatten(value, path);
});
const variables = value => [...value.matchAll(/{{\s*(\w+)\s*}}/g)].map(([, name]) => name).sort();

test.each(["de", "fr", "sw"])("%s supplies Course Book interface labels and preserves interpolation", (language) => {
  const english = i18n.getResource("en", "translation", "courseBookUi");
  for (const [key, text] of flatten(english)) {
    const local = i18n.getResource(language, "translation", "courseBookUi." + key);
    expect(typeof local).toBe("string");
    expect(local.length).toBeGreaterThan(0);
    expect(variables(local)).toEqual(variables(text));
  }
});

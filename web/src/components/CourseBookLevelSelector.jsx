import React, { useState } from "react";
import { LowerStudyOffer, canOfferLowerStudy } from "./LowerStudyOffer";
import { useTranslation } from "react-i18next";
import { courseBookStyles } from "./courseBookStyles";

export default function CourseBookLevelSelector({ levels, value, onChange, profile }) {
  const { t } = useTranslation();
  const [choice,setChoice]=useState("");
  const locked=canOfferLowerStudy(profile)?profile.lowerStudyOffer.levels:[];
  return (<>
    <label style={{ display: "grid", gap: 4, minWidth: 120 }}>
      <span style={{ color: "#dbeafe", fontSize: 12, fontWeight: 800 }}>{t("courseBookUi.level", { defaultValue: "Level" })}</span>
      <select style={courseBookStyles.heroSelect} value={value} onChange={e=>locked.includes(e.target.value)?setChoice(e.target.value):onChange(e.target.value)}>
        {levels.map((level) => (
          <option key={level} value={level}>{level}{profile?.revisionLevels?.includes(level)?" · Revision":profile?.lowerStudyPasses?.some(p=>p.level===level)?" · Self-study":""}</option>
        ))}
        {locked.map(level=><option key={level} value={level}>{level} · Unlock</option>)}
      </select>
    </label>
    {locked.includes(choice)&&<LowerStudyOffer profile={profile} initial={choice} onClose={()=>setChoice("")} />}
    </>
  );
}

import fs from "node:fs";
import path from "node:path";

const read = (file) => fs.readFileSync(path.resolve(__dirname, "../../public/classes", file), "utf8");

test("payment agreement and German brochure PDF use the same current contract rules", () => {
  document.body.innerHTML = '<section class="card"><div id="scheduleList"></div></section>';
  window.FalowenUnifiedCatalogueMode = true;
  const makeAgreement = new Function(read("brochure.js") + "\nreturn renderAgreement;")();
  const terms = window.FalowenCourseContractCopy;
  makeAgreement({ title: "Sample class", tuitionGhs: 3000 }, 2000, 1000);
  // Subsequent FX/catalogue refreshes must not duplicate a previously enhanced card.
  document.getElementById("agreementCard").id = "payment-agreement-section";
  makeAgreement({ title: "Sample class", tuitionGhs: 3000 }, 2000, 1000);
  expect(document.querySelectorAll("#agreementList")).toHaveLength(1);
  const agreement = document.getElementById("agreementList");
  expect(agreement).toHaveTextContent("6 months of course access");
  expect(agreement).toHaveTextContent("recorded contract dates");
  expect(agreement).not.toHaveTextContent(/1,000 per month|revoked access/i);

  const source = read("brochure-download.js");
  // Evaluate the real PDF page builder without starting a download or loading CDNs.
  const render = new Function(source.replace('  window.downloadClassBrochure = downloadBrochure;', '  return buildBrochure;').replace(/^\(function \(\) \{/, 'return (function () {'))();
  for (const isSelfLearning of [false, true]) {
    const rendered = render({ classTitle: "Sample class", level: "A1", isSelfLearning, meetings: [], reviews: [], meta: [] });
    const pages = rendered.querySelectorAll(".pdf-page");
    const pdfPolicy = rendered.querySelector(".pdf-contract-page");
    expect(pages).toHaveLength(isSelfLearning ? 3 : 4);
    expect(pdfPolicy.querySelector(".pdf-page-footer")).toHaveTextContent(`Page ${pages.length} of ${pages.length}`);
    for (const clause of [terms.ended, terms.extension, terms.recovery]) {
      expect(agreement).toHaveTextContent(clause);
      expect(pdfPolicy).toHaveTextContent(clause);
    }
  }
  delete window.FalowenUnifiedCatalogueMode;
  delete window.FalowenCourseContractCopy;
});

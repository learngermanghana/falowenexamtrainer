import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Workbook from "./B1Day17PublicOfficeWorkbook";

test("Day 17 includes six skills, self-check and the historical workbook route", () => {
  render(<MemoryRouter><Workbook /></MemoryRouter>);
  for (const name of [/Grammatik/, /Wortschatz/, /Sprechen/, /Schreiben/, /Lesen/, /Hören/]) {
    expect(screen.getByRole("heading", {name})).toBeTruthy();
  }
  expect(screen.getByRole("link", {name:/Früheres Workbook/}).getAttribute("href")).toContain("edition=legacy");
  expect(screen.getByLabelText("Telefonansage des Bürgerbüros").getAttribute("src")).toMatch(/\.mp3$/);
  const check = screen.getAllByRole("button", {name:"Antworten prüfen"})[0];
  expect(check.disabled).toBe(true);
  for(const answer of ["des Umbaus", "der Schließung", "Könnten Sie mir sagen, ob ich eine Kopie brauche?"]) {
    fireEvent.click(screen.getByRole("radio", {name:answer}));
  }
  fireEvent.click(check);
  expect(screen.getAllByRole("status")).toHaveLength(3);
});

import React from "react";
import {createRoot} from "react-dom/client";
import A1DayOneAdventure from "./components/A1DayOneAdventure/A1DayOneAdventure";
import "./publicGame.css";

// Anonymous play deliberately has no campus storage key.
createRoot(document.getElementById("try")).render(<A1DayOneAdventure />);

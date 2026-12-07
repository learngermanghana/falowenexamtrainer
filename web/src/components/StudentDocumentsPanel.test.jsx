import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import StudentDocumentsPanel from "./StudentDocumentsPanel";
import { getActionCodeSettings, reload, sendEmailVerification } from "../firebase";

jest.mock("../firebase", () => ({
  getActionCodeSettings: jest.fn(() => ({ url: "https://www.falowen.app", handleCodeInApp: false })),
  reload: jest.fn(),
  sendEmailVerification: jest.fn(),
}));
jest.mock("../services/backendUrl", () => ({ getBackendUrl: () => "https://example.com/api" }));

const originalFetch = global.fetch;
beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({ok:true,json:async()=>({credential:null})});
});
afterEach(() => {
  cleanup();
  global.fetch = originalFetch;
  jest.clearAllMocks();
});

test("unverified learners can request a verification email and refresh the server token", async () => {
  const user = {
    uid: "learner-1", email: "student@example.com", emailVerified: false,
    getIdToken: jest.fn().mockResolvedValue("fresh-token"),
  };
  sendEmailVerification.mockResolvedValue(undefined);
  reload.mockImplementation(async (currentUser) => {
    currentUser.emailVerified = true;
  });
  render(<StudentDocumentsPanel user={user} studentProfile={{ level: "A1" }} />);

  const transcript = screen.getByRole("button", { name: "Download transcript PDF" });
  expect(transcript).toBeDisabled();
  expect(screen.getByRole("button", { name: "Download certificate" })).toBeDisabled();

  fireEvent.click(screen.getByRole("button", { name: "Send verification email" }));
  await waitFor(() => expect(sendEmailVerification).toHaveBeenCalledWith(user, getActionCodeSettings()));
  expect(await screen.findByText(/Verification email sent to student@example.com/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /I've verified my email/i }));
  await waitFor(() => expect(user.getIdToken).toHaveBeenCalledWith(true));
  await waitFor(() => expect(transcript).not.toBeDisabled());
  expect(screen.getByText(/Email verified — school documents/)).toBeInTheDocument();
});

test("unverified learners cannot download documents without completing verification", async () => {
  const user = {
    uid: "learner-2", email: "student@example.com", emailVerified: false,
    getIdToken: jest.fn(),
  };
  reload.mockResolvedValue(undefined);
  render(<StudentDocumentsPanel user={user} studentProfile={{ level: "A2" }} />);
  fireEvent.click(screen.getByRole("button", { name: /I've verified my email/i }));
  expect(await screen.findByText(/not verified yet/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Download transcript PDF" })).toBeDisabled();
});

 test("trial learners see the reason and all six download actions are disabled", () => {
  render(<StudentDocumentsPanel user={{uid:"trial",emailVerified:true}} studentProfile={{level:"A1",trialStatus:"active",paid:0}} />);
  expect(screen.getByRole("alert")).toHaveTextContent(/free trial/i);
  expect(screen.getAllByRole("button", {name:/download/i})).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", {name:"Enrollment and payment documents"}));
  expect(screen.getAllByRole("button", {name:/download/i})).toHaveLength(6);
  screen.getAllByRole("button", {name:/download/i}).forEach(button => expect(button).toBeDisabled());
 });

test("certificate download unlocks contextual LinkedIn consent; publication uses server metadata", async () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = jest.fn(() => "blob:certificate");
  URL.revokeObjectURL = jest.fn();
  const anchor = jest.spyOn(HTMLAnchorElement.prototype,"click").mockImplementation(()=>{});
  global.fetch.mockImplementation(async (url,opts={}) => {
    if (!opts.method) return {ok:true,json:async()=>({credential:null})};
    if (url.endsWith("/revoke")) return {ok:true,json:async()=>({ok:true})};
    if (JSON.parse(opts.body).publishCredential) return {ok:true,json:async()=>({credential:{
      verified:true,id:"abc",courseTitle:"German Language – A1",publicUrl:"https://falowen.app/api/credentials/abc"
    }})};
    return {ok:true,blob:async()=>({size:128,type:"application/pdf"}),headers:{get:()=>null}};
  });
  try {
    render(<StudentDocumentsPanel user={{uid:"learner",emailVerified:true,getIdToken:jest.fn().mockResolvedValue("token")}} studentProfile={{level:"A1",verifiedCredentials:{german:{A1:{verified:true,publicUrl:"https://falowen.app/fake"}}}}}/>);
    expect(screen.queryByRole("button",{name:"Add to LinkedIn"})).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"Download certificate"}));
    fireEvent.click(await screen.findByRole("button",{name:"Add to LinkedIn"}));
    const publish=screen.getByRole("button",{name:"Verify & publish certificate link"});
    expect(publish).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(publish);
    expect(await screen.findByRole("link",{name:"Add to LinkedIn"})).toBeInTheDocument();
    const publication=global.fetch.mock.calls.find(([,opts])=>opts.body&&JSON.parse(opts.body).publishCredential);
    expect(JSON.parse(publication[1].body)).toEqual({level:"A1",publishCredential:true});
    fireEvent.click(screen.getByText("Sharing settings"));
    fireEvent.click(screen.getByRole("button",{name:"Withdraw public sharing"}));
    await waitFor(()=>expect(screen.queryByRole("link",{name:"Add to LinkedIn"})).not.toBeInTheDocument());
  } finally { anchor.mockRestore(); URL.createObjectURL=originalCreate; URL.revokeObjectURL=originalRevoke; }
});

test("existing server-issued credentials automatically appear without another download", async () => {
  global.fetch.mockResolvedValue({ok:true,json:async()=>({credential:{verified:true,id:"existing",courseTitle:"German Language – A1",publicUrl:"https://falowen.app/api/credentials/existing"}})});
  render(<StudentDocumentsPanel user={{uid:"learner",emailVerified:true,getIdToken:jest.fn().mockResolvedValue("token")}} studentProfile={{level:"A1"}}/>);
  expect(await screen.findByRole("link",{name:"Add to LinkedIn"})).toBeInTheDocument();
  expect(screen.queryByRole("button",{name:"Check existing verification link"})).not.toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

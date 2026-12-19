import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  DEMO_AUTH_ACCOUNT,
  hydrateDemoUser,
  validateDemoCredentials,
} from "../src/utils/authHelpers.js";
import { validateAndSummarizeBackup } from "../src/utils/backupHelpers.js";
import {
  normalizeLocationKey,
  parseLocationParts,
  pickBestGeocodeCandidate,
} from "../src/weather.js";
import { isWorkerUnavailableToday } from "../src/utils/workerHelpers.js";
import { generateProjectProgressAlerts } from "../src/utils/progressHelpers.js";

describe("9. Educational Demo Authentication Validation", () => {
  it("accepts only matching demo credentials or customized workspace email with demo password", () => {
    const valid = validateDemoCredentials({
      email: DEMO_AUTH_ACCOUNT.email,
      password: DEMO_AUTH_ACCOUNT.password,
    });
    assert.equal(valid.ok, true);
    assert.equal(valid.session.mode, "demo");

    const customEmailValid = validateDemoCredentials({
      email: "site.lead@buildwise.in",
      password: DEMO_AUTH_ACCOUNT.password,
      workspaceEmail: "site.lead@buildwise.in",
    });
    assert.equal(customEmailValid.ok, true);
  });

  it("rejects arbitrary emails, invalid formats, short passwords, and wrong passwords", () => {
    assert.equal(
      validateDemoCredentials({
        email: "attacker@example.com",
        password: DEMO_AUTH_ACCOUNT.password,
      }).ok,
      false
    );
    assert.equal(
      validateDemoCredentials({
        email: DEMO_AUTH_ACCOUNT.email,
        password: "wrong-password",
      }).ok,
      false
    );
    assert.equal(
      validateDemoCredentials({
        email: "not-an-email",
        password: DEMO_AUTH_ACCOUNT.password,
      }).ok,
      false
    );
    assert.equal(
      validateDemoCredentials({
        email: DEMO_AUTH_ACCOUNT.email,
        password: "123",
      }).ok,
      false
    );
  });

  it("authenticates tashu123@buildwise.in, rejects legacy anshika.gupta@buildwise.in, and migrates legacy persisted demo user", () => {
    assert.equal(DEMO_AUTH_ACCOUNT.email, "tashu123@buildwise.in");
    assert.equal(DEMO_AUTH_ACCOUNT.password, "buildwise123");

    const okRes = validateDemoCredentials({
      email: "tashu123@buildwise.in",
      password: "buildwise123",
    });
    assert.equal(okRes.ok, true);

    const legacyRes = validateDemoCredentials({
      email: "anshika.gupta@buildwise.in",
      password: "buildwise123",
      workspaceEmail: "anshika.gupta@buildwise.in",
    });
    assert.equal(legacyRes.ok, false);
    assert.match(legacyRes.error, /tashu123@buildwise\.in/);

    const defaultUser = {
      name: "Tashu",
      firstName: "Tashu",
      designation: "Site Manager",
      email: "tashu123@buildwise.in",
      avatarInitials: "T",
    };

    const migrated = hydrateDemoUser(
      {
        name: "Anshika Gupta",
        firstName: "Anshika",
        designation: "Site Manager",
        email: "anshika.gupta@buildwise.in",
        avatarInitials: "AG",
      },
      defaultUser
    );
    assert.deepEqual(migrated, defaultUser);

    const custom = hydrateDemoUser(
      {
        name: "Ravi Kumar",
        firstName: "Ravi",
        designation: "Project Lead",
        email: "ravi@buildwise.in",
        avatarInitials: "RK",
      },
      defaultUser
    );
    assert.equal(custom.email, "ravi@buildwise.in");
    assert.equal(custom.name, "Ravi Kumar");
  });
});

describe("10. Weather Full-Location Parsing & Disambiguation", () => {
  it("parses city, district/state abbreviations, and country tokens accurately", () => {
    const dhar = parseLocationParts("Dhar, Madhya Pradesh, India");
    assert.equal(dhar.city, "Dhar");
    assert.deepEqual(dhar.contextTokens, ["madhya pradesh", "india"]);

    const indore = parseLocationParts("Indore, MP, IN");
    assert.equal(indore.city, "Indore");
    assert.deepEqual(indore.contextTokens, ["madhya pradesh", "india"]);

    assert.equal(
      normalizeLocationKey("Dhar,  Madhya Pradesh , India "),
      "dhar, madhya pradesh, india"
    );
  });

  it("selects the exact administrative region and rejects mismatched region queries", () => {
    const candidates = [
      {
        name: "Dhar",
        admin1: "Himachal Pradesh",
        country: "India",
        country_code: "IN",
        latitude: 31.1,
        longitude: 77.2,
        population: 12000,
      },
      {
        name: "Dhar",
        admin1: "Madhya Pradesh",
        admin2: "Dhar",
        country: "India",
        country_code: "IN",
        latitude: 22.6013,
        longitude: 75.3025,
        population: 95000,
      },
      {
        name: "Dhar",
        admin1: "Punjab",
        country: "Pakistan",
        country_code: "PK",
        latitude: 32.5,
        longitude: 74.1,
        population: 200000,
      },
    ];

    const mpPick = pickBestGeocodeCandidate(
      candidates,
      parseLocationParts("Dhar, Madhya Pradesh, India")
    );
    assert.ok(mpPick);
    assert.equal(mpPick.admin1, "Madhya Pradesh");
    assert.equal(mpPick.country, "India");

    const mismatch = pickBestGeocodeCandidate(
      candidates,
      parseLocationParts("Dhar, Texas, USA")
    );
    assert.equal(mismatch, null);
  });
});

describe("11. JSON Backup Schema Validation & Preview", () => {
  it("validates valid BuildWise JSON backups and produces accurate summary counts", () => {
    const payload = JSON.stringify({
      platform: "BuildWise",
      schemaVersion: 1,
      exportedAt: "2026-12-05T10:00:00.000Z",
      projects: [{ id: "proj-1", name: "Site A" }],
      surveyRecords: [{ id: "SRV-1" }, { id: "SRV-2" }],
      materials: [{ id: "MAT-1" }],
      workers: [{ id: "W-1" }, { id: "W-2" }, { id: "W-3" }],
      curingPours: [{ id: "POUR-1" }],
      progressActivities: [{ id: "ACT-1" }],
    });
    const res = validateAndSummarizeBackup(payload);
    assert.equal(res.ok, true);
    assert.equal(res.summary.projectsCount, 1);
    assert.equal(res.summary.surveysCount, 2);
    assert.equal(res.summary.materialsCount, 1);
    assert.equal(res.summary.workersCount, 3);
    assert.equal(res.summary.curingPoursCount, 1);
    assert.equal(res.summary.progressActivitiesCount, 1);
  });

  it("rejects malformed JSON, wrong platform, missing collections, and empty projects", () => {
    assert.equal(validateAndSummarizeBackup("{bad json").ok, false);
    assert.equal(validateAndSummarizeBackup("[]").ok, false);
    assert.equal(
      validateAndSummarizeBackup({ platform: "OtherApp", projects: [{ id: "1", name: "X" }] }).ok,
      false
    );
    assert.equal(
      validateAndSummarizeBackup({
        platform: "BuildWise",
        projects: [],
        surveyRecords: [],
        materials: [],
        workers: [],
      }).ok,
      false
    );
    assert.equal(
      validateAndSummarizeBackup({
        platform: "BuildWise",
        projects: [{ id: "1", name: "Site A" }],
        surveyRecords: "not-an-array",
        materials: [],
        workers: [],
      }).ok,
      false
    );
  });
});

describe("12. Cross-Module Regression Guards (Workers & Progress)", () => {
  it("correctly evaluates .unavailable boolean on isWorkerUnavailableToday for dashboard counts", () => {
    const today = "2026-12-05";
    const workers = [
      { id: "W-1", availabilityStatus: "Available" },
      { id: "W-2", availabilityStatus: "Available" },
      { id: "W-3", availabilityStatus: "Inactive" },
    ];
    const attendance = [
      { workerId: "W-1", date: today, status: "Present" },
      { workerId: "W-2", date: today, status: "On Leave" },
    ];
    const availableNow = workers.filter(
      (w) =>
        w.availabilityStatus === "Available" &&
        !isWorkerUnavailableToday(w, attendance, today).unavailable
    );
    assert.equal(availableNow.length, 1);
    assert.equal(availableNow[0].id, "W-1");
  });

  it("maps curing alert message cleanly into progress alert detail", () => {
    const alerts = generateProjectProgressAlerts({
      project: { id: "proj-1", name: "Site A" },
      activities: [],
      milestones: [],
      materials: [],
      workAllocations: [],
      curingPours: [],
      curingAlerts: [
        {
          id: "cal-1",
          relatedProjectId: "proj-1",
          relatedPourId: "POUR-1",
          resolved: false,
          severity: "critical",
          title: "Curing inspection missed",
          message: "Slab S1 Morning check is overdue by 1 day.",
        },
      ],
      todayStr: "2026-12-05",
    });
    const curingQa = alerts.find((a) => a.id === "p-cur-cal-1");
    assert.ok(curingQa);
    assert.equal(curingQa.detail, "Slab S1 Morning check is overdue by 1 day.");
  });
});

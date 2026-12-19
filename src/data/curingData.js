import { addDaysStr, getLocalDateStr } from "../utils/workerHelpers.js";

const TODAY = getLocalDateStr();

export const INITIAL_CURING_POURS = [
  {
    id: "POUR-101",
    projectId: "proj-abc-res",
    projectName: "ABC Residential Building",
    elementName: "Slab S-101",
    elementType: "Slab",
    location: "Block A • 2nd Floor Podium",
    concreteGrade: "M30",
    castingDate: addDaysStr(TODAY, -5),
    castingTime: "08:30",
    mixDetails: "OPC 53 • w/c 0.44 • Slump 100mm • 42 m³ RMC",
    curingMethod: "Ponding",
    plannedDurationDays: 7,
    specificationRef: "IS 456:2000 Cl. 13.5 (7-Day OPC Moist Curing)",
    supervisor: "Anshika Gupta",
    assignedWorkerId: "W-001",
    assignedWorkerName: "Ramesh Kumar",
    curingStartDate: addDaysStr(TODAY, -5),
    expectedCompletionDate: addDaysStr(TODAY, 1),
    actualCompletionDate: "",
    status: "Active",
    remarks: "Edge bunding completed around perimeter; standing water depth maintained at 25mm.",
  },
  {
    id: "POUR-102",
    projectId: "proj-abc-res",
    projectName: "ABC Residential Building",
    elementName: "Column C-12",
    elementType: "Column",
    location: "Block B • Grid B1-B8",
    concreteGrade: "M25",
    castingDate: addDaysStr(TODAY, -3),
    castingTime: "10:15",
    mixDetails: "OPC 53 • w/c 0.45 • Slump 110mm • 14.5 m³",
    curingMethod: "Wet coverings",
    plannedDurationDays: 7,
    specificationRef: "IS 456:2000 Cl. 13.5 (Hessian Burlap Wrapping)",
    supervisor: "R. Sharma",
    assignedWorkerId: "W-002",
    assignedWorkerName: "Suresh Patel",
    curingStartDate: addDaysStr(TODAY, -3),
    expectedCompletionDate: addDaysStr(TODAY, 3),
    actualCompletionDate: "",
    status: "Active",
    remarks: "Wrapped in double-layer wet hessian cloth immediately after side shuttering removal.",
  },
  {
    id: "POUR-103",
    projectId: "proj-abc-res",
    projectName: "ABC Residential Building",
    elementName: "Beam B-07",
    elementType: "Beam",
    location: "Block A • 2nd Floor Transfer Grid",
    concreteGrade: "M30",
    castingDate: addDaysStr(TODAY, -2),
    castingTime: "11:00",
    mixDetails: "OPC 53 • w/c 0.42 • Slump 95mm • 18 m³",
    curingMethod: "Continuous water spraying",
    plannedDurationDays: 7,
    specificationRef: "Project QA Spec Sec 4.2",
    supervisor: "Anshika Gupta",
    assignedWorkerId: "W-003",
    assignedWorkerName: "Amit Singh",
    curingStartDate: addDaysStr(TODAY, -2),
    expectedCompletionDate: addDaysStr(TODAY, 4),
    actualCompletionDate: "",
    status: "Active",
    remarks: "Side forms stripped at 24h; sprinkler misting active across beam soffit and sides.",
  },
  {
    id: "POUR-104",
    projectId: "proj-skyline",
    projectName: "Skyline Commercial Tower",
    elementName: "Raft Footing F-04",
    elementType: "Foundation",
    location: "Core Tower • Basement Sector C",
    concreteGrade: "M35",
    castingDate: addDaysStr(TODAY, -6),
    castingTime: "07:00",
    mixDetails: "PPC + GGBS Blend • w/c 0.40 • 95 m³ Mass Pour",
    curingMethod: "Ponding",
    plannedDurationDays: 10,
    specificationRef: "IS 456:2000 Cl. 13.5 (10-Day Blended Cement)",
    supervisor: "Rohan Verma",
    assignedWorkerId: "W-010",
    assignedWorkerName: "Imran Khan",
    curingStartDate: addDaysStr(TODAY, -6),
    expectedCompletionDate: addDaysStr(TODAY, 3),
    actualCompletionDate: "",
    status: "Delayed",
    remarks: "Monitor thermal gradient and maintain continuous water ponding.",
  },
  {
    id: "POUR-105",
    projectId: "proj-emerald",
    projectName: "Emerald Villa Township",
    elementName: "Plinth Beam PB-14",
    elementType: "Beam",
    location: "Villa Cluster A • Plot 14",
    concreteGrade: "M25",
    castingDate: addDaysStr(TODAY, -9),
    castingTime: "09:30",
    mixDetails: "OPC 43 • w/c 0.48 • 11 m³",
    curingMethod: "Wet coverings",
    plannedDurationDays: 7,
    specificationRef: "IS 456:2000 Cl. 13.5",
    supervisor: "Vikram Joshi",
    assignedWorkerId: "W-014",
    assignedWorkerName: "Nitin Dubey",
    curingStartDate: addDaysStr(TODAY, -9),
    expectedCompletionDate: addDaysStr(TODAY, -3),
    actualCompletionDate: addDaysStr(TODAY, -3),
    status: "Completed",
    remarks: "7-day moist curing cycle completed and signed off.",
  },
];

export const INITIAL_CURING_SCHEDULES = [
  {
    id: "SCH-101",
    pourId: "POUR-101",
    projectId: "proj-abc-res",
    elementName: "Slab S-101",
    method: "Ponding",
    startDate: addDaysStr(TODAY, -5),
    durationDays: 7,
    endDate: addDaysStr(TODAY, 1),
    shifts: ["Morning", "Evening"],
    specificationRef: "IS 456:2000 Cl. 13.5 (7-Day OPC Moist Curing)",
    basisNote: "Standard OPC structural slab baseline (7 days) with twice-daily ponding inspection.",
    approved: true,
    approvedBy: "Anshika Gupta",
    approvedAt: addDaysStr(TODAY, -5),
    status: "Active",
  },
  {
    id: "SCH-102",
    pourId: "POUR-102",
    projectId: "proj-abc-res",
    elementName: "Column C-12",
    method: "Wet coverings",
    startDate: addDaysStr(TODAY, -3),
    durationDays: 7,
    endDate: addDaysStr(TODAY, 3),
    shifts: ["Morning", "Midday", "Evening"],
    specificationRef: "IS 456:2000 Cl. 13.5 (Hessian Burlap Wrapping)",
    basisNote: "Vertical column exposed to wind; 3-shift burlap re-wetting plan.",
    approved: true,
    approvedBy: "R. Sharma",
    approvedAt: addDaysStr(TODAY, -3),
    status: "Active",
  },
  {
    id: "SCH-103",
    pourId: "POUR-103",
    projectId: "proj-abc-res",
    elementName: "Beam B-07",
    method: "Continuous water spraying",
    startDate: addDaysStr(TODAY, -2),
    durationDays: 7,
    endDate: addDaysStr(TODAY, 4),
    shifts: ["Morning", "Midday", "Evening"],
    specificationRef: "Project QA Spec Sec 4.2",
    basisNote: "Transfer beam spraying schedule across 3 daily shifts.",
    approved: true,
    approvedBy: "Anshika Gupta",
    approvedAt: addDaysStr(TODAY, -2),
    status: "Active",
  },
  {
    id: "SCH-104",
    pourId: "POUR-104",
    projectId: "proj-skyline",
    elementName: "Raft Footing F-04",
    method: "Ponding",
    startDate: addDaysStr(TODAY, -6),
    durationDays: 10,
    endDate: addDaysStr(TODAY, 3),
    shifts: ["Morning", "Evening"],
    specificationRef: "IS 456:2000 Cl. 13.5 (10-Day Blended Cement)",
    basisNote: "Blended PPC/GGBS mass foundation extended to 10 days moist curing.",
    approved: true,
    approvedBy: "Rohan Verma",
    approvedAt: addDaysStr(TODAY, -6),
    status: "Active",
  },
  {
    id: "SCH-105",
    pourId: "POUR-105",
    projectId: "proj-emerald",
    elementName: "Plinth Beam PB-14",
    method: "Wet coverings",
    startDate: addDaysStr(TODAY, -9),
    durationDays: 7,
    endDate: addDaysStr(TODAY, -3),
    shifts: ["Morning", "Evening"],
    specificationRef: "IS 456:2000 Cl. 13.5",
    basisNote: "7-day wet hessian schedule completed.",
    approved: true,
    approvedBy: "Vikram Joshi",
    approvedAt: addDaysStr(TODAY, -9),
    status: "Completed",
  },
];

function buildInitialTasksAndLogs() {
  const tasks = [];
  const logs = [];

  // Helper to seed deterministic tasks + matching logs
  const seedSchedule = (sch, pour, patternFn) => {
    for (let d = 0; d < sch.durationDays; d += 1) {
      const date = addDaysStr(sch.startDate, d);
      const dayNum = d + 1;
      sch.shifts.forEach((shift) => {
        const taskId = `CTSK-${pour.id}-D${dayNum}-${shift.slice(0, 3).toUpperCase()}`;
        const outcome = patternFn({ date, dayNum, shift, sch, pour });
        const logId = outcome.createLog ? `CLOG-${pour.id}-D${dayNum}-${shift.slice(0, 3).toUpperCase()}` : "";

        tasks.push({
          id: taskId,
          scheduleId: sch.id,
          pourId: pour.id,
          projectId: pour.projectId,
          projectName: pour.projectName,
          elementName: pour.elementName,
          dayNumber: dayNum,
          plannedDate: date,
          shift,
          shiftLabel:
            shift === "Morning"
              ? "Morning (6 AM - 9 AM)"
              : shift === "Midday"
              ? "Midday (12 PM - 3 PM)"
              : "Evening (6 PM - 9 PM)",
          plannedTime: shift === "Morning" ? "07:30" : shift === "Midday" ? "13:30" : "18:30",
          method: sch.method,
          status: outcome.status,
          completedAt: outcome.status === "Completed" ? `${date} ${shift === "Morning" ? "08:15" : shift === "Midday" ? "14:00" : "19:10"}` : "",
          logId,
        });

        if (outcome.createLog) {
          logs.push({
            id: logId,
            taskId,
            pourId: pour.id,
            projectId: pour.projectId,
            projectName: pour.projectName,
            elementName: pour.elementName,
            date,
            time: shift === "Morning" ? "08:15" : shift === "Midday" ? "14:00" : "19:10",
            shift,
            method: sch.method,
            durationHours: outcome.durationHours || 2,
            status: outcome.status,
            moistureCondition: outcome.moistureCondition || "Surface Wet / Ponded",
            workerId: pour.assignedWorkerId || "",
            workerName: pour.assignedWorkerName || pour.supervisor,
            supervisor: pour.supervisor,
            remarks: outcome.remarks || "Scheduled curing inspection verified.",
            photoName: "",
            photoDataUrl: "",
            materialConsumed: null,
          });
        }
      });
    }
  };

  // POUR-101: Slab S-101 (started 5d ago, 7d total -> Day 6 is TODAY)
  seedSchedule(INITIAL_CURING_SCHEDULES[0], INITIAL_CURING_POURS[0], ({ date, shift }) => {
    if (date < TODAY) {
      return {
        status: "Completed",
        createLog: true,
        durationHours: 2.5,
        moistureCondition: "Surface Wet / Ponded",
        remarks: "Ponding bunds intact; 25mm water depth verified.",
      };
    }
    if (date === TODAY) {
      if (shift === "Morning") {
        return {
          status: "Completed",
          createLog: true,
          durationHours: 2,
          moistureCondition: "Surface Wet / Ponded",
          remarks: "All slabs cured; water topped up.",
        };
      }
      return { status: "Pending", createLog: false };
    }
    return { status: "Pending", createLog: false };
  });

  // POUR-102: Column C-12 (started 3d ago, 7d total -> Day 4 is TODAY)
  seedSchedule(INITIAL_CURING_SCHEDULES[1], INITIAL_CURING_POURS[1], ({ date, shift }) => {
    if (date < TODAY) {
      return {
        status: "Completed",
        createLog: true,
        durationHours: 1.5,
        moistureCondition: "Covered with Wet Hessian",
        remarks: "Burlap saturated; no dry patches observed.",
      };
    }
    if (date === TODAY) {
      if (shift === "Morning" || shift === "Midday") {
        return {
          status: "Completed",
          createLog: true,
          durationHours: 1.5,
          moistureCondition: "Covered with Wet Hessian",
          remarks: shift === "Midday" ? "Normal moisture retention." : "Morning re-wetting complete.",
        };
      }
      return { status: "Pending", createLog: false };
    }
    return { status: "Pending", createLog: false };
  });

  // POUR-103: Beam B-07 (started 2d ago, 7d total -> Day 3 is TODAY)
  seedSchedule(INITIAL_CURING_SCHEDULES[2], INITIAL_CURING_POURS[2], ({ date, shift }) => {
    if (date < TODAY) {
      return {
        status: "Completed",
        createLog: true,
        durationHours: 2,
        moistureCondition: "Moist / Damp",
        remarks: "Sprinkler misting cycle logged.",
      };
    }
    if (date === TODAY) {
      if (shift === "Morning") {
        return {
          status: "Completed",
          createLog: true,
          durationHours: 2,
          moistureCondition: "Moist / Damp",
          remarks: "Morning beam soffit spray logged.",
        };
      }
      return { status: "Pending", createLog: false };
    }
    return { status: "Pending", createLog: false };
  });

  // POUR-104: Raft Footing F-04 (Skyline, started 6d ago, 10d total -> 1 overdue yesterday)
  seedSchedule(INITIAL_CURING_SCHEDULES[3], INITIAL_CURING_POURS[3], ({ date, shift }) => {
    if (date === addDaysStr(TODAY, -1) && shift === "Evening") {
      return { status: "Overdue", createLog: false };
    }
    if (date < TODAY) {
      return {
        status: "Completed",
        createLog: true,
        durationHours: 3,
        moistureCondition: "Surface Wet / Ponded",
        remarks: "Raft footing ponding level checked.",
      };
    }
    if (date === TODAY && shift === "Morning") {
      return {
        status: "Completed",
        createLog: true,
        durationHours: 3,
        moistureCondition: "Surface Wet / Ponded",
        remarks: "Morning ponding check complete.",
      };
    }
    return { status: "Pending", createLog: false };
  });

  // POUR-105: Completed Plinth Beam PB-14 (Emerald)
  seedSchedule(INITIAL_CURING_SCHEDULES[4], INITIAL_CURING_POURS[4], () => ({
    status: "Completed",
    createLog: true,
    durationHours: 2,
    moistureCondition: "Covered with Wet Hessian",
    remarks: "Completed on schedule.",
  }));

  return {
    tasks,
    logs: logs.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
  };
}

const seeded = buildInitialTasksAndLogs();

export const INITIAL_CURING_TASKS = seeded.tasks;
export const INITIAL_CURING_ACTIVITY_LOGS = seeded.logs;

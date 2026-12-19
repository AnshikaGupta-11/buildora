import React, { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { KeyRound, LogIn, ShieldAlert } from "lucide-react";
import { BuildWiseProvider, useBuildWise } from "./context/BuildWiseContext";
import { DEMO_AUTH_ACCOUNT } from "./utils/authHelpers";
import AppLayout from "./components/layout/AppLayout";
import BuildoraLogo from "./components/layout/BuildoraLogo";
import DashboardPage from "./pages/DashboardPage";
import SurveyManagementPage from "./pages/SurveyManagementPage";
import MaterialManagementPage from "./pages/MaterialManagementPage";
import WorkerManagementPage from "./pages/WorkerManagementPage";
import CuringAssistantPage from "./pages/CuringAssistantPage";
import ProgressTrackerPage from "./pages/ProgressTrackerPage";
import ModulePlaceholderPage from "./pages/ModulePlaceholderPage";

function LoginGate() {
  const { user, loginDemo } = useBuildWise();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = loginDemo(email, password);
    if (!res?.ok) {
      return setError(res?.error || "Invalid credentials.");
    }
    setError("");
  };

  const demoEmail =
    user?.email && user.email.toLowerCase() !== "anshika.gupta@buildwise.in"
      ? user.email
      : DEMO_AUTH_ACCOUNT.email;

  const handleFillDemo = () => {
    setEmail(demoEmail);
    setPassword(DEMO_AUTH_ACCOUNT.password);
    setError("");
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="bw-glass-card w-full max-w-md rounded-[28px] p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BuildoraLogo className="h-12 w-auto" />
            <div>
              <h1 className="font-display text-xl leading-tight font-extrabold tracking-tight text-[#102A50]">
                BUILD<span className="text-[#174A9C]">ORA</span>
              </h1>
              <p className="mt-0.5 text-xs font-medium tracking-wide text-slate-500">
                Plan &bull; Build &bull; Grow
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10.5px] font-extrabold text-amber-800">
            DEMO ACCESS ONLY
          </span>
        </div>
        <h2 className="font-display text-lg font-bold text-slate-800">Sign in to Site Workspace</h2>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Integrated Construction Site Management Platform (Educational Demo Authentication)
        </p>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-3">
          <div>
            <label htmlFor="bw-login-email" className="block text-xs font-bold text-slate-600">
              Email
            </label>
            <input
              id="bw-login-email"
              type="email"
              required
              autoComplete="username"
              placeholder={DEMO_AUTH_ACCOUNT.email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label htmlFor="bw-login-password" className="block text-xs font-bold text-slate-600">
              Password
            </label>
            <input
              id="bw-login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter demo password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b3b6f] py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#234b8e]"
          >
            <LogIn className="h-4 w-4" />
            Enter BUILDORA Dashboard
          </button>
          <button
            type="button"
            onClick={handleFillDemo}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-[#1b3b6f] transition hover:bg-blue-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Fill Demo Credentials
          </button>
        </form>

        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/80 px-3 py-2.5 text-[11px] font-medium text-slate-600">
          <div>
            Demo Account: <strong>{demoEmail}</strong> &bull; Password:{" "}
            <strong>{DEMO_AUTH_ACCOUNT.password}</strong>
          </div>
          <div className="mt-1.5 flex items-start gap-1.5 text-[10px] text-slate-500">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              Prototype Notice: Client-side demo authentication validated against fixed demo
              credentials only and stored in browser localStorage. Not intended as production
              security without a backend server.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { isAuthenticated } = useBuildWise();

  if (!isAuthenticated) {
    return <LoginGate />;
  }

  return (
    <AppLayout>
      {({ onOpenModal, onViewProject }) => (
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                onOpenModal={onOpenModal}
                onViewProject={onViewProject}
              />
            }
          />
          <Route path="/survey" element={<SurveyManagementPage />} />
          <Route path="/materials" element={<MaterialManagementPage />} />
          <Route path="/workers" element={<WorkerManagementPage />} />
          <Route path="/curing" element={<CuringAssistantPage />} />
          <Route path="/progress" element={<ProgressTrackerPage />} />
          <Route
            path="/reports"
            element={<ModulePlaceholderPage moduleId="reports" onOpenModal={onOpenModal} />}
          />
          <Route
            path="/settings"
            element={<ModulePlaceholderPage moduleId="settings" onOpenModal={onOpenModal} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </AppLayout>
  );
}

export default function App() {
  return (
    <BuildWiseProvider>
      <AppRoutes />
    </BuildWiseProvider>
  );
}

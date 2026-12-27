import { useState } from "react";
import DashboardLayout from "../Dashboard/Dashboard_Layout";
import ActivityTab from "./ActivityTab";
import AiSettingsTab from "./AiSettingsTab";
import OverviewTab from "./OverviewTab";
import RolesTab from "./RolesTab";
import UsersTab from "./UsersTab";

const FLOWER_URL = import.meta.env.VITE_FLOWER_URL || "http://localhost:5555";

export default function AdminDashboard() {
  const [tab, setTab] = useState("Overview");
  // Set by "View activity" in the users table.
  const [activityUser, setActivityUser] = useState<{ id: string; email: string } | null>(null);

  const tabs: Record<string, React.ReactNode> = {
    Overview: <OverviewTab />,
    Users: <UsersTab onViewActivity={(user) => { setActivityUser(user); setTab("Activity"); }} />,
    Activity: <ActivityTab key={activityUser?.id ?? "all"} user={activityUser} onClear={() => setActivityUser(null)} />,
    "Job roles": <RolesTab />,
    "AI key": <AiSettingsTab />,
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Admin panel</h1>
        <a href={FLOWER_URL} target="_blank" rel="noreferrer" className="text-sm font-semibold text-teal-700 underline">
          Background jobs (Flower)
        </a>
      </div>
      <div className="flex gap-1 overflow-x-auto mb-6 border-b border-gray-300">
        {Object.keys(tabs).map((name) => (
          <button key={name} onClick={() => setTab(name)} aria-current={tab === name}
            className={`px-4 py-2 whitespace-nowrap text-sm font-semibold border-b-2 -mb-px ${tab === name ? "border-teal-600 text-teal-700" : "border-transparent text-gray-600 hover:text-gray-900"}`}>
            {name}
          </button>
        ))}
      </div>
      {tabs[tab]}
    </DashboardLayout>
  );
}

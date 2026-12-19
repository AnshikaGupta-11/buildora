import React from "react";
import HeroSection from "../components/dashboard/HeroSection";
import ModuleDock from "../components/dashboard/ModuleDock";
import OperationalCardsRow from "../components/dashboard/OperationalCardsRow";
import EnterpriseAnalytics from "../components/dashboard/EnterpriseAnalytics";

export default function DashboardPage({ onOpenModal, onViewProject }) {
  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="flex flex-col">
      {/* Above-the-fold reference layout */}
      <HeroSection onOpenModal={onOpenModal} />
      <ModuleDock />
      <OperationalCardsRow
        onOpenModal={onOpenModal}
        onScrollToSection={scrollToSection}
      />

      {/* Full Enterprise Construction Telemetry below the fold */}
      <EnterpriseAnalytics
        onOpenModal={onOpenModal}
        onViewProject={onViewProject}
      />
    </div>
  );
}

import { CheckCircle, Clock } from "lucide-react";
import { InfoCard } from "./_components/info-card";

export default function DashboardPage() {
  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard Preview</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <InfoCard icon={Clock} label="In Progress" numberOfItems={3} />
        <InfoCard
          label="Completed"
          variant="success"
          icon={CheckCircle}
          numberOfItems={5}
        />
      </div>
      <div className="p-6 bg-white rounded-xl shadow-sm border mt-6">
        <h3 className="font-semibold text-lg text-slate-700 mb-2">
          My Courses
        </h3>
        <p className="text-sm text-slate-500">
          Tampilan desain antarmuka LMS berhasil dimuat untuk keperluan sekolah.
        </p>
      </div>
    </div>
  );
}

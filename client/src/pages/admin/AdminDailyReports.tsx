import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BarChart3, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n";

export default function AdminDailyReports() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const { data, isLoading } = trpc.reports.list.useQuery({ page, pageSize: 30, startDate: startDate || undefined, endDate: endDate || undefined });
  const totalPages = Math.ceil((data?.total ?? 0) / 30);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <BarChart3 className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
        <div>
          <h1 className="text-xl font-display font-bold text-white">{t.reports.title}</h1>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.reports.subtitle}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm w-40" />
        <span className="text-[oklch(0.5_0.02_260)] text-sm">→</span>
        <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm w-40" />
        <Button size="sm" onClick={() => setPage(1)} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">{t.common.filter}</Button>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {[t.common.date, t.dashboard.totalUsers, t.reports.newUsers, t.common.active, t.reports.totalOrders, t.common.pending, t.reports.totalVolume, t.common.profit].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({ length: 7 }).map((_, i) => (
                <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                  {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-12" /></td>)}
                </tr>
              )) : data?.data.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.reports.noReports}</td></tr>
              ) : data?.data.map(report => (
                <tr key={report.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.65_0.22_25)] font-medium">{report.reportDate}</td>
                  <td className="px-4 py-3 text-white text-xs">{report.totalUsers?.toLocaleString()}</td>
                  <td className="px-4 py-3 text-green-400 text-xs">+{report.newUsers}</td>
                  <td className="px-4 py-3 text-blue-400 text-xs">{report.activeUsers}</td>
                  <td className="px-4 py-3 text-white text-xs">{report.totalOrders?.toLocaleString()}</td>
                  <td className="px-4 py-3 text-green-400 text-xs">+{report.newOrders}</td>
                  <td className="px-4 py-3 text-white text-xs">${parseFloat(report.totalAmount || "0").toLocaleString()}</td>
                  <td className="px-4 py-3 text-[oklch(0.65_0.22_25)] text-xs">${parseFloat(report.totalRewards || "0").toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[oklch(0.22_0.035_260)]">
            <span className="text-xs text-[oklch(0.5_0.02_260)]">{t.common.page} {page} {t.common.of} {totalPages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="h-7 px-2 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]"><ChevronLeft className="w-3 h-3" /></Button>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="h-7 px-2 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]"><ChevronRight className="w-3 h-3" /></Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

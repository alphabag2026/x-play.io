import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClipboardList, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n";

export default function AdminAuditLogs() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [actionInput, setActionInput] = useState("");
  const [action, setAction] = useState("");
  const { data, isLoading } = trpc.auditLogs.list.useQuery({ page, pageSize: 20, action: action || undefined });
  const totalPages = Math.ceil((data?.total ?? 0) / 20);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <ClipboardList className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
        <div>
          <h1 className="text-xl font-display font-bold text-white">{t.auditLogs.title}</h1>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.auditLogs.subtitle}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[oklch(0.45_0.02_260)]" />
          <Input value={actionInput} onChange={e => setActionInput(e.target.value)} onKeyDown={e => e.key === "Enter" && (setAction(actionInput), setPage(1))} placeholder={t.auditLogs.searchPlaceholder} className="pl-9 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm w-48" />
        </div>
        <Button size="sm" onClick={() => { setAction(actionInput); setPage(1); }} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">{t.common.search}</Button>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {["#", t.auditLogs.adminUser, t.auditLogs.action, t.common.type, t.auditLogs.details, t.auditLogs.ipAddress, t.common.time].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                  {Array.from({ length: 7 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-16" /></td>)}
                </tr>
              )) : data?.data.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.auditLogs.noLogs}</td></tr>
              ) : data?.data.map(log => (
                <tr key={log.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                  <td className="px-4 py-3 text-[oklch(0.45_0.02_260)] text-xs">#{log.id}</td>
                  <td className="px-4 py-3 text-white text-xs">{log.adminName || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.65_0.22_25)]">{log.action}</td>
                  <td className="px-4 py-3 text-xs text-[oklch(0.6_0.02_260)]">{log.targetType ? `${log.targetType}#${log.targetId}` : "—"}</td>
                  <td className="px-4 py-3 text-xs text-[oklch(0.6_0.02_260)] max-w-xs truncate">{log.description || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.5_0.02_260)]">{log.ipAddress || "—"}</td>
                  <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">{new Date(log.createdAt).toLocaleString()}</td>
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

"use client";

import { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useBulkDeleteCandidates,
  useBulkRejectCandidates,
  useCandidates,
  useDeleteCandidate,
} from "@/hooks/queries/use-candidates";
import { toast } from "sonner";
import { useJobs } from "@/hooks/queries/use-jobs";
import type { Candidate } from "@/types";
import { CandidateFilters } from "./candidate-filters";
import {
  readStoredFilters,
  subscribeStoredFilters,
  writeStoredFilters,
} from "../_lib/candidate-filter-storage";
import {
  EMPTY_FILTERS,
  hasFilterParams,
  parseFilterState,
  resolveFilterState,
  toFilterParams,
  type CandidateFilterState,
} from "../_lib/candidate-filter-state";
import { useRole } from "@/hooks/use-role";
import { CandidatesTable } from "./candidates-table";
import { CandidateEditDialog } from "./candidate-edit-dialog";
import { CandidateDeleteDialog } from "./candidate-delete-dialog";

const PAGE_LIMIT = 15;

export default function CandidatesPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Filters are kept in the URL and in the browser. Search is local
  const stored = useSyncExternalStore(subscribeStoredFilters, readStoredFilters, () => null);
  // Don't fetch until saved filters are loaded
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const filters = useMemo(
    () => resolveFilterState(new URLSearchParams(searchParams.toString()), stored),
    [searchParams, stored],
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const { isInterviewer } = useRole();

  // Save filters from a shared link too
  useEffect(() => {
    const url = new URLSearchParams(searchParams.toString());
    if (hasFilterParams(url)) writeStoredFilters(toFilterParams(parseFilterState(url)).toString());
  }, [searchParams]);

  const setFilters = useCallback(
    (next: CandidateFilterState) => {
      const query = toFilterParams(next).toString();
      writeStoredFilters(query);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      setPage(1);
    },
    [router, pathname],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 150);
    return () => clearTimeout(t);
  }, [search]);

  const selectedJobId = filters.jobId;
  const selectedStatus = filters.status;
  // Ignore score filters for interviewers
  const scoreFilter = isInterviewer ? undefined : filters.minScore;
  const onlyFullyScored = isInterviewer ? false : filters.fullyScored;
  const hasScoreFilters =
    scoreFilter !== undefined ||
    onlyFullyScored ||
    filters.flag !== "any" ||
    filters.mark !== "any" ||
    filters.status === "not_rejected" ||
    filters.minExperience !== undefined ||
    !!filters.dateFrom ||
    !!filters.dateTo ||
    !!filters.province ||
    filters.municipalities.length > 0 ||
    !!filters.bairro;

  // ── Data ───────────────────────────────────────────────────
  const { data: candidatesData, isLoading } = useCandidates(selectedJobId, {
    search: debouncedSearch || undefined,
    status: selectedStatus === "all" ? undefined : selectedStatus,
    mark: filters.mark === "any" ? undefined : filters.mark,
    sort: filters.sort === "score" ? "score" : undefined,
    minScore: scoreFilter,
    flag: filters.flag === "any" ? undefined : filters.flag,
    fullyScored: onlyFullyScored || undefined,
    minExperience: filters.minExperience,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
    province: filters.province,
    municipalities: filters.municipalities,
    bairro: filters.bairro,
    page,
    limit: PAGE_LIMIT,
  }, { enabled: hydrated });
  const { data: jobsData } = useJobs();

  const candidates = candidatesData?.data ?? [];
  const pagination = candidatesData?.pagination;
  const jobs = jobsData?.data ?? [];

  // ── Delete ─────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<Candidate | null>(null);
  const deleteMutation = useDeleteCandidate();
  const bulkDeleteMutation = useBulkDeleteCandidates();

  const handleDeleteSelected = useCallback(
    async (ids: number[]) => {
      if (ids.length === 0) return false;
      try {
        // The server takes at most 200 at a time.
        let count = 0;
        for (let start = 0; start < ids.length; start += 200) {
          const { data } = await bulkDeleteMutation.mutateAsync({
            candidateIds: ids.slice(start, start + 200),
          });
          count += data.count;
        }
        toast.success(`${count} ${count === 1 ? "candidato eliminado" : "candidatos eliminados"}`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Não foi possível eliminar os candidatos");
        return false;
      }
    },
    [bulkDeleteMutation],
  );

  const bulkRejectMutation = useBulkRejectCandidates();
  const handleRejectSelected = useCallback(
    async (ids: number[], reason: string) => {
      try {
        const { data } = await bulkRejectMutation.mutateAsync({ candidateIds: ids, reason });
        if (data.failed.length > 0) {
          toast.error(`Rejeitados ${data.rejected.length}, mas não foi possível rejeitar ${data.failed.length}`);
          // Keep only the failed ones selected
          return data.failed.map((f) => f.id);
        }
        toast.success(`${data.rejected.length} ${data.rejected.length === 1 ? "candidato rejeitado" : "candidatos rejeitados"}`);
      } catch {
        toast.error("Não foi possível rejeitar os candidatos");
        return false;
      }
    },
    [bulkRejectMutation],
  );

  const handleDeleteAllMatchingCandidates = useCallback(async () => {
    const total = pagination?.total ?? 0;
    // Only within one job
    if (total === 0 || selectedJobId === undefined) return false;
    try {
      const { data } = await bulkDeleteMutation.mutateAsync({
        jobId: selectedJobId,
        search: debouncedSearch || undefined,
        status: selectedStatus === "rejected" ? "rejected" : undefined,
        // Server deletes nothing if the count changed
        expectedCount: total,
      });
      toast.success(`${data.count} ${data.count === 1 ? "candidato eliminado" : "candidatos eliminados"}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível eliminar os candidatos");
      return false;
    }
  }, [
    bulkDeleteMutation,
    debouncedSearch,
    pagination?.total,
    selectedJobId,
    selectedStatus,
  ]);

  const selectionScopeKey = useMemo(
    () =>
      `${selectedJobId ?? "all"}|${selectedStatus}|${debouncedSearch}|${filters.sort}|${scoreFilter ?? ""}|${filters.flag}|${filters.mark}|${onlyFullyScored}|${filters.minExperience ?? ""}|${filters.dateFrom ?? ""}|${filters.dateTo ?? ""}|${filters.province ?? ""}|${filters.municipalities.join(",")}|${filters.bairro ?? ""}`,
    [debouncedSearch, selectedJobId, selectedStatus, filters.sort, scoreFilter, filters.flag, filters.mark, onlyFullyScored, filters.minExperience, filters.dateFrom, filters.dateTo, filters.province, filters.municipalities, filters.bairro],
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success("Candidato eliminado");
        setDeleteTarget(null);
      },
      onError: (error) => toast.error(error.message || "Não foi possível eliminar o candidato"),
    });
  }, [deleteTarget, deleteMutation]);

  // ── Edit ───────────────────────────────────────────────────
  const [editTarget, setEditTarget] = useState<Candidate | null>(null);

  const handleRowClick = useCallback(
    (candidate: Candidate) => {
      // Pass filters so Back returns to the same list
      const backParams = new URLSearchParams(searchParams.toString());
      if (debouncedSearch) backParams.set("q", debouncedSearch);
      const back = backParams.toString();
      router.push(`/candidates/${candidate.id}?from=candidates${back ? `&back=${encodeURIComponent(back)}` : ""}`);
    },
    [router, searchParams, debouncedSearch],
  );

  const handleClearFilters = useCallback(() => {
    setSearch("");
    setFilters(EMPTY_FILTERS);
  }, [setFilters]);

  return (
    // min-h-0 so the inner area can scroll
    <div className="flex flex-1 flex-col min-h-0 bg-white dark:bg-neutral-950">
      {/* Fixed header — never scrolls away */}
      <div className="flex-shrink-0 px-6 pt-4 pb-3 flex items-center justify-between">
        <h1 className="text-2xl font-medium text-slate-900 dark:text-neutral-100 leading-none">
          Gerir Candidatos
        </h1>
      </div>

      {/* Fixed filters bar — never scrolls away */}
      <div className="flex-shrink-0">
        <CandidateFilters
          search={search}
          onSearchChange={handleSearchChange}
          jobs={jobs}
          value={filters}
          onChange={setFilters}
          hideScoreFilters={isInterviewer}
          onClear={handleClearFilters}
        />
      </div>

      {/* Scrollable table area */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <CandidatesTable
          key={selectionScopeKey}
          candidates={candidates}
          isLoading={isLoading || !hydrated}
          onRowClick={handleRowClick}
          onEdit={setEditTarget}
          onDelete={setDeleteTarget}
          pagination={pagination}
          onPageChange={setPage}
          onDeleteSelected={handleDeleteSelected}
          // Delete all only works with one job and simple filters
          onDeleteAllMatching={
            hasScoreFilters || selectedJobId === undefined
              ? undefined
              : handleDeleteAllMatchingCandidates
          }
          isDeletingSelected={
            deleteMutation.isPending || bulkDeleteMutation.isPending
          }
          onRejectSelected={handleRejectSelected}
          isRejectingSelected={bulkRejectMutation.isPending}
        />
      </div>

      <CandidateEditDialog candidate={editTarget} onClose={() => setEditTarget(null)} />

      <CandidateDeleteDialog
        candidate={deleteTarget}
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}

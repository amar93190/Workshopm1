"use client";

import * as React from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export type LeadRow = {
  id: string;
  created_at: string;
  company_name: string;
  contact_name: string;
  email: string;
  status: string;
  total_ttc?: number | null;
  currency?: string | null;
};

const columns: ColumnDef<LeadRow>[] = [
  {
    accessorKey: "created_at",
    header: "Date",
    cell: ({ row }) =>
      new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" }).format(
        new Date(row.original.created_at),
      ),
  },
  {
    accessorKey: "company_name",
    header: "Societe",
  },
  {
    accessorKey: "contact_name",
    header: "Contact",
  },
  {
    accessorKey: "email",
    header: "Email",
  },
  {
    accessorKey: "status",
    header: "Statut",
    cell: ({ row }) => <Badge variant="secondary">{row.original.status}</Badge>,
  },
  {
    accessorKey: "total_ttc",
    header: "Total TTC",
    cell: ({ row }) =>
      row.original.total_ttc
        ? new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: row.original.currency ?? "EUR",
          }).format(row.original.total_ttc)
        : "-",
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => <Link href={`/admin/leads/${row.original.id}`}>Voir</Link>,
  },
];

export const LeadsTable = ({ data }: { data: LeadRow[] }) => {
  const [globalFilter, setGlobalFilter] = React.useState("");

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: (row, _columnId, filterValue) => {
      const query = String(filterValue).toLowerCase();
      return [
        row.original.company_name,
        row.original.contact_name,
        row.original.email,
        row.original.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Input
          placeholder="Filtrer par nom, email ou statut"
          value={globalFilter ?? ""}
          onChange={(event) => setGlobalFilter(event.target.value)}
          className="max-w-sm"
        />
      </div>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center text-muted-foreground">
                Aucun lead
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
};

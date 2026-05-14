import type { DashboardStats, Invoice } from "@/types";

export type DateFilter = {
  dateFrom?: string;
  dateTo?: string;
};

function getInvoiceDate(invoice: Invoice) {
  return invoice.issue_date || invoice.created_at || "";
}

export function isInvoiceInDateRange(invoice: Invoice, filters: DateFilter) {
  const invoiceDate = getInvoiceDate(invoice);

  if (!invoiceDate) return false;

  const date = invoiceDate.slice(0, 10);

  if (filters.dateFrom && date < filters.dateFrom) {
    return false;
  }

  if (filters.dateTo && date > filters.dateTo) {
    return false;
  }

  return true;
}

export function filterInvoicesByDate(
  invoices: Invoice[],
  filters: DateFilter = {}
) {
  if (!filters.dateFrom && !filters.dateTo) {
    return invoices;
  }

  return invoices.filter((invoice) => isInvoiceInDateRange(invoice, filters));
}

export function calculateDashboardStats(
  invoices: Invoice[],
  filters: DateFilter = {}
): DashboardStats {
  const filteredInvoices = filterInvoicesByDate(invoices, filters);

  const paidInvoices = filteredInvoices.filter(
    (invoice) => invoice.status === "paid"
  );

  const sentInvoices = filteredInvoices.filter(
    (invoice) => invoice.status === "sent"
  );

  const draftInvoices = filteredInvoices.filter(
    (invoice) => invoice.status === "draft"
  );

  const cancelledInvoices = filteredInvoices.filter(
    (invoice) => invoice.status === "cancelled"
  );

  const unpaidInvoices = filteredInvoices.filter(
    (invoice) => invoice.status !== "paid" && invoice.status !== "cancelled"
  );

  const totalRevenue = paidInvoices.reduce(
    (sum, invoice) => sum + Number(invoice.total || 0),
    0
  );

  const totalUnpaid = unpaidInvoices.reduce(
    (sum, invoice) => sum + Number(invoice.total || 0),
    0
  );

  return {
    totalClients: 0,
    totalProducts: 0,
    totalInvoices: filteredInvoices.length,
    paidInvoices: paidInvoices.length,
    unpaidInvoices: unpaidInvoices.length,
    cancelledInvoices: cancelledInvoices.length,
    totalRevenue,
    totalUnpaid,
    draftInvoices: draftInvoices.length,
    sentInvoices: sentInvoices.length,
  };
}

export function calculateFullDashboardStats(params: {
  clientsCount: number;
  productsCount: number;
  invoices: Invoice[];
  dateFrom?: string;
  dateTo?: string;
}): DashboardStats {
  const baseStats = calculateDashboardStats(params.invoices, {
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  });

  return {
    ...baseStats,
    totalClients: params.clientsCount,
    totalProducts: params.productsCount,
  };
}

export function getMonthlyRevenue(
  invoices: Invoice[],
  filters: DateFilter = {}
) {
  const months: Record<string, number> = {};
  const filteredInvoices = filterInvoicesByDate(invoices, filters);

  filteredInvoices
    .filter((invoice) => invoice.status === "paid")
    .forEach((invoice) => {
      const date = getInvoiceDate(invoice);
      const month = date.slice(0, 7);

      if (!month) return;

      months[month] = (months[month] || 0) + Number(invoice.total || 0);
    });

  return Object.entries(months)
    .map(([month, total]) => ({
      month,
      total,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

export function getInvoicesByStatus(
  invoices: Invoice[],
  filters: DateFilter = {}
) {
  const filteredInvoices = filterInvoicesByDate(invoices, filters);

  return [
    {
      status: "Brouillon",
      count: filteredInvoices.filter((invoice) => invoice.status === "draft")
        .length,
    },
    {
      status: "Envoyée",
      count: filteredInvoices.filter((invoice) => invoice.status === "sent")
        .length,
    },
    {
      status: "Payée",
      count: filteredInvoices.filter((invoice) => invoice.status === "paid")
        .length,
    },
    {
      status: "Annulée",
      count: filteredInvoices.filter(
        (invoice) => invoice.status === "cancelled"
      ).length,
    },
  ];
}
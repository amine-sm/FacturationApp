export type ApiResponse<T = object> = {
  success: boolean;
  message?: string;
} & T;

export type Admin = {
  id: number;
  name: string;
  email: string;
};

export type Client = {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  nif?: string;
  nis?: string;
  rc?: string;
  ai?: string;
  created_at?: string;
};

export type ClientPayload = {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  nif?: string;
  nis?: string;
  rc?: string;
  ai?: string;
};

export type Product = {
  id: number;
  name: string;
  description?: string;
  price: number;
  tva: number;
  created_at?: string;
};

export type ProductPayload = {
  name: string;
  description?: string;
  price: number;
  tva: number;
};

export type InvoiceStatus = "draft" | "sent" | "paid" | "cancelled";

export type InvoiceItem = {
  id?: number;
  invoice_id?: number;
  product_id?: number | null;
  description: string;
  quantity: number;
  unit_price: number;
  tva: number;
  total?: number;
};

export type Invoice = {
  id: number;
  invoice_number: string;
  client_id: number;

  client_name?: string;
  client_email?: string;
  client_phone?: string;
  client_address?: string;
  client_nif?: string;
  client_nis?: string;
  client_rc?: string;
  client_ai?: string;

  status: InvoiceStatus;
  subtotal: number;
  tva_total: number;
  discount: number;
  total: number;
  issue_date: string;
  due_date?: string;
  notes?: string;
  created_at?: string;

  items?: InvoiceItem[];
  payments?: Payment[];
  paid_amount?: number;
  remaining_amount?: number;
};

export type InvoicePayload = {
  client_id: number;
  status?: InvoiceStatus;
  discount?: number;
  issue_date?: string;
  due_date?: string;
  notes?: string;
  items: InvoiceItem[];
};

export type Payment = {
  id: number;
  invoice_id: number;
  amount: number;
  method?: string;
  payment_date?: string;
  note?: string;
  created_at?: string;
};

export type PaymentPayload = {
  invoice_id: number;
  amount: number;
  method?: string;
  payment_date?: string;
  note?: string;
};

export type DashboardStats = {
  totalClients: number;
  totalProducts: number;
  totalInvoices: number;
  paidInvoices: number;
  unpaidInvoices: number;
  cancelledInvoices: number;
  totalRevenue: number;
  totalUnpaid: number;
  draftInvoices: number;
  sentInvoices: number;
};
export type CompanySettings = {
  id: number;

  company_name: string;
  slogan: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  website: string;

  rc: string;
  nif: string;
  nis: string;
  ai: string;

  bank_name: string;
  rib: string;
  iban: string;
  bic: string;

  payment_mode: string;
  footer_text: string;
  logo_url: string;

  invoice_prefix: string;
  invoice_color: string;
  invoice_accent_color: string;

  created_at?: string;
  updated_at?: string;
  site_primary_color: string;
site_accent_color: string;
site_background_color: string;
};

export type CompanySettingsPayload = Omit<
  CompanySettings,
  "id" | "created_at" | "updated_at"
>;
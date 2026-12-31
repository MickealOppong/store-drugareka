
export type TServiceInvoiceDto = {
  id: number;
  invoiceNumber: string;

  issueDate: string;
  serviceDate: string;

  sellerName: string;
  sellerAddress: string;
  sellerNip?: string;

  customerName: string;
  customerAddress: string;
  customerNip?: string;

  description: string;

  netAmount: number;
  vatRate: number;
  vatAmount: number;
  grossAmount: number;
  currency: string;

  status?: string;
  accountingStatus?: string;
  orderNumber: string
}

export type TInvoicePageResponse = {
  invoiceList: TServiceInvoiceDto[];
  totalPages: number;
  totalElements: number;
  pageSize: number;
  accumulatedItems: number;
}

export type LaunchProduct = {
  name: string;
  country?: string;
  region?: string;
  category?: string;
  price?: number;
  vintage?: string;
  productNumber?: string;
};

export type ImportError = {
  rowNumber: number;
  field: string;
  message: string;
};

export type ImportPreviewResult = {
  validProducts: LaunchProduct[];
  errors: ImportError[];
};
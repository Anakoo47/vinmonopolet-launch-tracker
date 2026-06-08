import fs from "fs";
import * as XLSX from "xlsx";
import {
  ImportError,
  ImportPreviewResult,
  LaunchProduct,
} from "../types/launchProduct";
import {
  cleanOptionalString,
  cleanRequiredString,
  getCell,
  hasValue,
  parsePrice,
  parseVintage,
} from "../utils/excel.helpers";

export function getExcelOverview(filePath: string) {
  const fileExists = fs.existsSync(filePath);

  if (!fileExists) {
    return {
      fileExists: false,
      message: "Excel file was not found.",
      filePath,
    };
  }

  const fileStats = fs.statSync(filePath);
  const workbook = XLSX.readFile(filePath);

  const sheetNames = workbook.SheetNames;
  const firstSheetName = sheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];

  const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  return {
    fileExists: true,
    filePath,
    fileSizeBytes: fileStats.size,
    sheetNames,
    firstSheetName,
    sheetRange: worksheet["!ref"] || null,
    rowCount: rows.length,
    firstRows: rows.slice(0, 10),
    message:
      rows.length === 0
        ? "The file was found, but the first sheet appears to be empty."
        : "Excel file was read successfully.",
  };
}

export function readLaunchExcel(filePath: string): ImportPreviewResult {
  const workbook = XLSX.readFile(filePath);

  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: "",
  });

  const validProducts: LaunchProduct[] = [];
  const errors: ImportError[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2;

    const name = cleanRequiredString(
      getCell(row, ["Product name", "Produktnavn", "Varenavn", "Name", "Navn"])
    );

    const rawPrice = getCell(row, ["Price", "Pris"]);
    const price = parsePrice(rawPrice);

    if (name.length === 0) {
      errors.push({
        rowNumber,
        field: "name",
        message: "Product name is required.",
      });

      return;
    }

    if (hasValue(rawPrice) && price === undefined) {
      errors.push({
        rowNumber,
        field: "price",
        message: "Price must be a valid positive number.",
      });

      return;
    }

    validProducts.push({
      name,
      country: cleanOptionalString(getCell(row, ["Country", "Land"])),
      region: cleanOptionalString(
        getCell(row, ["Region", "District", "Distrikt", "Område"])
      ),
      category: cleanOptionalString(
        getCell(row, ["Category", "Varetype", "Type"])
      ),
      price,
      vintage: parseVintage(getCell(row, ["Vintage", "Årgang"])),
      productNumber: cleanOptionalString(
        getCell(row, ["Product number", "Varenummer", "Product ID"])
      ),
    });
  });

  return {
    validProducts,
    errors,
  };
}
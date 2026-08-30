import { prisma } from "../lib/prisma";
import { readLaunchExcel } from "./excel.service";

type ImportLaunchParams = {
  title: string;
  filePath: string;
  source: string;
};

export async function importLaunchFromExcel({
  title,
  filePath,
  source,
}: ImportLaunchParams) {
  const existingLaunch = await prisma.launch.findFirst({
    where: {
      title: {
        equals: title,
        mode: "insensitive",
      },
    },
  });

  if (existingLaunch) {
    return {
      success: false as const,
      statusCode: 409,
      body: {
        message: "A launch with this title already exists.",
        launchId: existingLaunch.id,
      },
    };
  }

  const result = readLaunchExcel(filePath);

  if (result.errors.length > 0) {
    return {
      success: false as const,
      statusCode: 400,
      body: {
        message: "Import failed. Please fix the Excel errors before saving.",
        errorCount: result.errors.length,
        errors: result.errors,
      },
    };
  }

  const launch = await prisma.launch.create({
    data: {
      title,
      source,
      products: {
        create: result.validProducts.map((product) => ({
          name: product.name,
          country: product.country,
          region: product.region,
          category: product.category,
          price: product.price,
          vintage: product.vintage,
          productNumber: product.productNumber,
        })),
      },
    },
    include: {
      products: true,
    },
  });

  return {
    success: true as const,
    statusCode: 201,
    body: {
      message: "Launch imported successfully.",
      launchId: launch.id,
      productCount: launch.products.length,
      launch,
    },
  };
}
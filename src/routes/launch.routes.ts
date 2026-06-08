import { Router } from "express";
import { prisma } from "../lib/prisma";
import path from "path";
import { getExcelOverview, readLaunchExcel } from "../services/excel.service";

const router = Router();

router.get("/launches/debug-excel", (req, res) => {
  const filePath = path.join(process.cwd(), "data", "launch.xlsx");

  const overview = getExcelOverview(filePath);

  res.json(overview);
});

router.get("/launches/import-preview", (req, res) => {
  const filePath = path.join(process.cwd(), "data", "launch.xlsx");

  const result = readLaunchExcel(filePath);

  res.json({
    validCount: result.validProducts.length,
    errorCount: result.errors.length,
    validProducts: result.validProducts,
    errors: result.errors,
  });
});

export default router;

router.post("/launches/import", async (req, res) => {
  try {
    const filePath = path.join(process.cwd(), "data", "launch.xlsx");

    const result = readLaunchExcel(filePath);

    if (result.errors.length > 0) {
      res.status(400).json({
        message: "Import failed. Please fix the Excel errors before saving.",
        errorCount: result.errors.length,
        errors: result.errors,
      });

      return;
    }

    const launch = await prisma.launch.create({
      data: {
        title: "Test Launch",
        source: "data/launch.xlsx",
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

    res.status(201).json({
      message: "Launch imported successfully.",
      launchId: launch.id,
      productCount: launch.products.length,
      launch,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong while importing the launch.",
    });
  }
});

router.get("/launches", async (req, res) => {
  try {
    const launches = await prisma.launch.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        products: true,
      },
    });

    res.json({
      count: launches.length,
      launches,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong while fetching launches.",
    });
  }
});

router.get("/launches/:id", async (req, res) => {
  try {
    const launchId = Number(req.params.id);

    if (!Number.isInteger(launchId)) {
      res.status(400).json({
        message: "Launch ID must be a number.",
      });

      return;
    }

    const launch = await prisma.launch.findUnique({
      where: {
        id: launchId,
      },
      include: {
        products: true,
      },
    });

    if (!launch) {
      res.status(404).json({
        message: "Launch not found.",
      });

      return;
    }

    res.json(launch);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong while fetching the launch.",
    });
  }
});
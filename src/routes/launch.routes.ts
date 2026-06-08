import { Router } from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { getExcelOverview, readLaunchExcel } from "../services/excel.service";
import { prisma } from "../lib/prisma";

const router = Router();

const upload = multer({
  dest: "uploads/",
});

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

router.post("/launches/import", async (req, res) => {
  try {
    const body = (req.body ?? {}) as {
      title?: unknown;
    };

    const title =
      typeof body.title === "string" && body.title.trim().length > 0
        ? body.title.trim()
        : "";

    if (title.length === 0) {
      res.status(400).json({
        message: "Launch title is required.",
        example: {
          title: "June 2026 Test Launch",
        },
      });

      return;
    }

    const existingLaunch = await prisma.launch.findFirst({
      where: {
        title: {
          equals: title,
          mode: "insensitive",
        },
      },
    });

    if (existingLaunch) {
      res.status(409).json({
        message: "A launch with this title already exists.",
        launchId: existingLaunch.id,
      });

      return;
    }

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
        title,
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

router.post(
  "/launches/import-upload",
  upload.single("file"),
  async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        title?: unknown;
      };

      const title =
        typeof body.title === "string" && body.title.trim().length > 0
          ? body.title.trim()
          : "";

      if (title.length === 0) {
        res.status(400).json({
          message: "Launch title is required.",
          example: {
            title: "Uploaded June 2026 Test Launch",
          },
        });

        return;
      }

      if (!req.file) {
        res.status(400).json({
          message:
            "Excel file is required. Upload a file using the field name 'file'.",
        });

        return;
      }

      const existingLaunch = await prisma.launch.findFirst({
        where: {
          title: {
            equals: title,
            mode: "insensitive",
          },
        },
      });

      if (existingLaunch) {
        res.status(409).json({
          message: "A launch with this title already exists.",
          launchId: existingLaunch.id,
        });

        return;
      }

        const uploadedFilePath = req.file.path;
        const result = readLaunchExcel(uploadedFilePath);

        fs.unlink(uploadedFilePath, (error) => {
             if (error) {
         console.error("Failed to delete uploaded file:", error);
        }
    });
      const launch = await prisma.launch.create({
        data: {
          title,
          source: req.file.originalname,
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
        message: "Launch imported successfully from uploaded file.",
        launchId: launch.id,
        productCount: launch.products.length,
        launch,
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        message: "Something went wrong while importing the uploaded launch.",
      });
    }
  }
);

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

export default router;
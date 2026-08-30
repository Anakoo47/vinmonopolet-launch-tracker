import { NextFunction, Request, Response, Router } from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
import { getExcelOverview, readLaunchExcel } from "../services/excel.service";
import { importLaunchFromExcel } from "../services/launch.service";
import { prisma } from "../lib/prisma";

const router = Router();

const uploadsFolder = "uploads";

fs.mkdirSync(uploadsFolder, {
  recursive: true,
});

const upload = multer({
  dest: uploadsFolder,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (req, file, callback) => {
    const allowedExtensions = [".xlsx", ".xls"];
    const fileExtension = path.extname(file.originalname).toLowerCase();

    if (!allowedExtensions.includes(fileExtension)) {
      callback(new Error("Only Excel files are allowed."));
      return;
    }

    callback(null, true);
  },
});

function handleExcelUpload(req: Request, res: Response, next: NextFunction) {
  upload.single("file")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      res.status(400).json({
        message: "File upload failed.",
        error: error.message,
      });

      return;
    }

    if (error) {
      res.status(400).json({
        message: error.message,
      });

      return;
    }

    next();
  });
}

function deleteUploadedFile(filePath?: string) {
  if (!filePath) {
    return;
  }

  fs.unlink(filePath, (error) => {
    if (error) {
      console.error("Failed to delete uploaded file:", error);
    }
  });
}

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

    const filePath = path.join(process.cwd(), "data", "launch.xlsx");

    const result = await importLaunchFromExcel({
      title,
      filePath,
      source: "data/launch.xlsx",
    });

    res.status(result.statusCode).json(result.body);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong while importing the launch.",
    });
  }
});

router.post("/launches/import-upload", handleExcelUpload, async (req, res) => {
  try {
    const uploadedFilePath = req.file?.path;

    const body = (req.body ?? {}) as {
      title?: unknown;
    };

    const title =
      typeof body.title === "string" && body.title.trim().length > 0
        ? body.title.trim()
        : "";

    if (title.length === 0) {
      deleteUploadedFile(uploadedFilePath);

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

    const result = await importLaunchFromExcel({
      title,
      filePath: req.file.path,
      source: req.file.originalname,
    });

    deleteUploadedFile(uploadedFilePath);

    res.status(result.statusCode).json(result.body);
  } catch (error) {
    deleteUploadedFile(req.file?.path);

    console.error(error);

    res.status(500).json({
      message: "Something went wrong while importing the uploaded launch.",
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

export default router;
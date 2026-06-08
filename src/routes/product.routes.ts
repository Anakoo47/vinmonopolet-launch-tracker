import { Router } from "express";
import { prisma } from "../lib/prisma";

const router = Router();

router.get("/products", async (req, res) => {
  try {
    const { country, region, category, maxPrice, minPrice, search } = req.query;

    const where: any = {};

    if (typeof country === "string" && country.trim().length > 0) {
      where.country = {
        equals: country.trim(),
        mode: "insensitive",
      };
    }

    if (typeof region === "string" && region.trim().length > 0) {
      where.region = {
        equals: region.trim(),
        mode: "insensitive",
      };
    }

    if (typeof category === "string" && category.trim().length > 0) {
      where.category = {
        equals: category.trim(),
        mode: "insensitive",
      };
    }

    if (typeof search === "string" && search.trim().length > 0) {
      where.name = {
        contains: search.trim(),
        mode: "insensitive",
      };
    }

    if (typeof minPrice === "string" || typeof maxPrice === "string") {
      where.price = {};

      if (typeof minPrice === "string" && minPrice.trim().length > 0) {
        const parsedMinPrice = Number(minPrice);

        if (!Number.isFinite(parsedMinPrice)) {
          res.status(400).json({
            message: "minPrice must be a valid number.",
          });

          return;
        }

        where.price.gte = parsedMinPrice;
      }

      if (typeof maxPrice === "string" && maxPrice.trim().length > 0) {
        const parsedMaxPrice = Number(maxPrice);

        if (!Number.isFinite(parsedMaxPrice)) {
          res.status(400).json({
            message: "maxPrice must be a valid number.",
          });

          return;
        }

        where.price.lte = parsedMaxPrice;
      }
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: {
        name: "asc",
      },
      include: {
        launch: {
          select: {
            id: true,
            title: true,
            createdAt: true,
          },
        },
      },
    });

    res.json({
      count: products.length,
      products,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong while fetching products.",
    });
  }
});

export default router;
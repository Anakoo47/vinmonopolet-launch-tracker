import { Router } from "express";
import { prisma } from "../lib/prisma";

const router = Router();

router.get("/products", async (req, res) => {
  try {
    const {
      country,
      region,
      category,
      maxPrice,
      minPrice,
      search,
      page,
      limit,
      sortBy,
      sortOrder,
    } = req.query;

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

    const parsedPage = typeof page === "string" ? Number(page) : 1;
    const parsedLimit = typeof limit === "string" ? Number(limit) : 10;

    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      res.status(400).json({
        message: "page must be a positive whole number.",
      });

      return;
    }

    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      res.status(400).json({
        message: "limit must be a whole number between 1 and 100.",
      });

      return;
    }

    const allowedSortFields = [
      "name",
      "price",
      "country",
      "region",
      "createdAt",
    ];

    const selectedSortBy =
      typeof sortBy === "string" && allowedSortFields.includes(sortBy)
        ? sortBy
        : "name";

    const selectedSortOrder =
      sortOrder === "desc" || sortOrder === "asc" ? sortOrder : "asc";

    const skip = (parsedPage - 1) * parsedLimit;

    const [products, totalCount] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: parsedLimit,
        orderBy: {
          [selectedSortBy]: selectedSortOrder,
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
      }),
      prisma.product.count({
        where,
      }),
    ]);

    const totalPages = Math.ceil(totalCount / parsedLimit);

    res.json({
      count: products.length,
      totalCount,
      totalPages,
      currentPage: parsedPage,
      limit: parsedLimit,
      sortBy: selectedSortBy,
      sortOrder: selectedSortOrder,
      products,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong while fetching products.",
    });
  }
});

router.get("/products/:id", async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId)) {
      res.status(400).json({
        message: "Product ID must be a number.",
      });

      return;
    }

    const product = await prisma.product.findUnique({
      where: {
        id: productId,
      },
      include: {
        launch: {
          select: {
            id: true,
            title: true,
            source: true,
            createdAt: true,
          },
        },
      },
    });

    if (!product) {
      res.status(404).json({
        message: "Product not found.",
      });

      return;
    }

    res.json(product);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Something went wrong while fetching the product.",
    });
  }
});

export default router;
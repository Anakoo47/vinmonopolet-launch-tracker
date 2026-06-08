import express from "express";
import cors from "cors";
import launchRoutes from "./routes/launch.routes";
import productRoutes from "./routes/product.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", launchRoutes);
app.use("/api", productRoutes);

export default app;
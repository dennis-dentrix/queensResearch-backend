const express = require("express");

const orderRouter = require("./routes/orderRoutes");
const userRouter = require("./routes/userRoutes");
const app = express();

app.use(express.json());

app.use("/api/v1/order", orderRouter);
app.use("/api/v1/user", userRouter);

module.exports = app;

const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const authController = require("../controllers/authController");
const upload = require("../utils/upload");

router
  .route("/newOrder")
  .post(
    authController.protect,
    authController.restrictTo("admin"),
    upload.array("files"),
    orderController.createOrder
  );

router
  .route("/allOrders")
  .get(authController.protect, orderController.getOrders);

router
  .route("/getOrder/:id")
  .get(authController.protect, orderController.getOrder);

router
  .route("/:id")
  .patch(
    authController.protect,
    upload.array("files"),
    orderController.updateOrder
  )
  .delete(
    authController.protect,
    authController.restrictTo("admin"),
    orderController.deleteOrder
  );

module.exports = router;
